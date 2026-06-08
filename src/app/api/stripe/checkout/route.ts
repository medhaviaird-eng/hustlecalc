export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { checkRateLimit, getRateLimitKey } from '@/lib/rateLimit'
import { corsHeaders, handleCors, securityHeaders } from '@/lib/cors'

const CONFIG = { windowMs: 60_000, maxRequests: 20 }

const PRICE_ID = process.env.STRIPE_PRICE_ID
const CANCEL_URL = process.env.NEXT_PUBLIC_BASE_URL
  ? `${process.env.NEXT_PUBLIC_BASE_URL}/pricing`
  : 'http://localhost:3000/pricing'
const SUCCESS_URL = process.env.NEXT_PUBLIC_BASE_URL
  ? `${process.env.NEXT_PUBLIC_BASE_URL}/stripe/success`
  : 'http://localhost:3000/stripe/success'

export async function GET(request: NextRequest) {
  const preflight = handleCors(request);
  if (preflight) return preflight;

  const key = getRateLimitKey(request)
  const rl = checkRateLimit(key, CONFIG)
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil(rl.resetIn / 1000)), ...corsHeaders(request), ...securityHeaders() } }
    )
  }

  try {
    if (!stripe) {
      return NextResponse.json(
        { error: 'Stripe not configured' },
        { status: 500, headers: { ...corsHeaders(request), ...securityHeaders() } }
      )
    }

    if (!PRICE_ID) {
      return NextResponse.json(
        { error: 'Stripe price not configured' },
        { status: 500, headers: { ...corsHeaders(request), ...securityHeaders() } }
      )
    }

    const rawUserId = new URL(request.url).searchParams.get('userId') ?? 'anonymous'
    // Sanitize: only allow alphanumeric, hyphens, underscores; max 64 chars
    const userId = rawUserId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: PRICE_ID,
          quantity: 1,
        },
      ],
      success_url: SUCCESS_URL,
      cancel_url: CANCEL_URL,
      subscription_data: {
        metadata: {
          source: 'grindstack_pro',
          userId,
        },
      },
    })

    if (!session.url) {
      return NextResponse.json(
        { error: 'Failed to create checkout session' },
        { status: 500, headers: { ...corsHeaders(request), ...securityHeaders() } }
      )
    }

    return NextResponse.json(
      { url: session.url },
      { status: 200, headers: { 'X-RateLimit-Remaining': String(rl.remaining), ...corsHeaders(request), ...securityHeaders() } }
    )
  } catch (error) {
    // Log error details server-side only — do not expose to client
    console.error('Stripe checkout error:', error instanceof Error ? error.message : String(error))
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500, headers: { ...corsHeaders(request), ...securityHeaders() } }
    )
  }
}

// OPTIONS — CORS preflight
export async function OPTIONS(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;
  return new NextResponse(null, { status: 204, headers: { ...corsHeaders(req), ...securityHeaders() } });
}