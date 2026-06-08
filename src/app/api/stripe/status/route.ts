export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { stripe } from '@/lib/stripe'
import { checkRateLimit, getRateLimitKey } from '@/lib/rateLimit'
import { corsHeaders, handleCors, securityHeaders } from '@/lib/cors'
import { validateQuery } from '@/lib/api-validation'

const CONFIG = { windowMs: 60_000, maxRequests: 30 }

const PRICE_ID = process.env.STRIPE_PRICE_ID

const EmailQuerySchema = z.object({
  email: z.string().email(),
})

export async function GET(req: NextRequest) {
  const preflight = handleCors(req)
  if (preflight) return preflight

  const key = getRateLimitKey(req)
  const rl = checkRateLimit(key, CONFIG)
  if (!rl.allowed) {
    return NextResponse.json(
      { subscribed: false, error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil(rl.resetIn / 1000)), ...corsHeaders(req), ...securityHeaders() } }
    )
  }

  const validated = validateQuery(req, EmailQuerySchema)
  if ('error' in validated) return validated.error
  const { email } = validated.data

  try {
    if (!stripe) {
      return NextResponse.json({ subscribed: false, error: 'Stripe not configured' }, { status: 500, headers: { ...corsHeaders(req), ...securityHeaders() } })
    }

    const customers = await stripe.customers.list({ email, limit: 1 })

    if (customers.data.length === 0) {
      return NextResponse.json({ subscribed: false }, { headers: { ...corsHeaders(req), ...securityHeaders() } })
    }

    const customerId = customers.data[0].id

    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: 'active',
      ...(PRICE_ID ? { price: PRICE_ID } : {}),
      limit: 1,
    })

    const subscribed = subscriptions.data.length > 0

    return NextResponse.json({ subscribed }, { headers: { 'X-RateLimit-Remaining': String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } })
  } catch (error) {
    console.error('Stripe status check error:', error instanceof Error ? error.message : String(error))
    return NextResponse.json({ subscribed: false, error: 'Failed to check status' }, { status: 500, headers: { ...corsHeaders(req), ...securityHeaders() } })
  }
}

// OPTIONS — CORS preflight
export async function OPTIONS(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;
  return new NextResponse(null, { status: 204, headers: { ...corsHeaders(req), ...securityHeaders() } });
}
