import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { validateBody } from '@/lib/api-validation'
import { StripeVerifySchema } from '@/lib/api-schemas'
import { checkRateLimit, getRateLimitKey } from '@/lib/rateLimit'
import { corsHeaders, handleCors, securityHeaders } from '@/lib/cors'

const CONFIG = { windowMs: 60_000, maxRequests: 50 }

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const preflight = handleCors(req)
  if (preflight) return preflight

  const key = getRateLimitKey(req)
  const rl = checkRateLimit(key, CONFIG)
  if (!rl.allowed) {
    return NextResponse.json(
      { verified: false, error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil(rl.resetIn / 1000)), ...corsHeaders(req), ...securityHeaders() } }
    )
  }

  const validated = await validateBody(req, StripeVerifySchema);
  if ("error" in validated) return validated.error;

  const { sessionId } = validated.data;

  if (!stripe) {
    return NextResponse.json({ verified: false, error: 'Stripe not configured' }, { status: 500, headers: { ...corsHeaders(req), ...securityHeaders() } })
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId)

    if (session.payment_status === 'paid' && session.status === 'complete') {
      return NextResponse.json({
        verified: true,
        customerId: session.customer,
        email: session.customer_details?.email,
      }, { headers: { ...corsHeaders(req), ...securityHeaders() } })
    }

    return NextResponse.json({ verified: false, reason: 'Payment not completed' }, { status: 403, headers: { ...corsHeaders(req), ...securityHeaders() } })
  } catch (error) {
    console.error('Session verification error:', error instanceof Error ? error.message : String(error))
    return NextResponse.json({ verified: false, error: 'Verification failed' }, { status: 500, headers: { ...corsHeaders(req), ...securityHeaders() } })
  }
}

// OPTIONS — CORS preflight
export async function OPTIONS(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;
  return new NextResponse(null, { status: 204, headers: { ...corsHeaders(req), ...securityHeaders() } });
}