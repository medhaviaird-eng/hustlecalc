export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { checkRateLimit, getRateLimitKey } from '@/lib/rateLimit'
import { corsHeaders, securityHeaders } from '@/lib/cors'

const CONFIG = { windowMs: 60_000, maxRequests: 20 }

const PRICE_ID = process.env.STRIPE_PRICE_ID
const CANCEL_URL = process.env.NEXT_PUBLIC_BASE_URL
  ? `${process.env.NEXT_PUBLIC_BASE_URL}/pricing`
  : 'http://localhost:3000/pricing'
const SUCCESS_URL = process.env.NEXT_PUBLIC_BASE_URL
  ? `${process.env.NEXT_PUBLIC_BASE_URL}/stripe/success`
  : 'http://localhost:3000/stripe/success'

export async function GET(request: NextRequest) {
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
        { status: 500, headers: securityHeaders() }
      )
    }

    if (!PRICE_ID) {
      return NextResponse.json(
        { error: 'Stripe price not configured' },
        { status: 500, headers: securityHeaders() }
      )
    }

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
          userId: new URL(request.url).searchParams.get('userId') ?? 'anonymous',
        },
      },
    })

    if (!session.url) {
      return NextResponse.json(
        { error: 'Failed to create checkout session' },
        { status: 500, headers: securityHeaders() }
      )
    }

    return NextResponse.json(
      { url: session.url },
      { status: 200, headers: { ...corsHeaders(request), ...securityHeaders() } }
    )
  } catch (error) {
    console.error('Stripe checkout error:', error)
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500, headers: securityHeaders() }
    )
  }
}