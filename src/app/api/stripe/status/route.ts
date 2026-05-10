export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { checkRateLimit, getRateLimitKey } from '@/lib/rateLimit'
import { securityHeaders } from '@/lib/cors'

const CONFIG = { windowMs: 60_000, maxRequests: 30 }

const PRICE_ID = process.env.STRIPE_PRICE_ID

export async function GET(request: NextRequest) {
  const key = getRateLimitKey(request)
  const rl = checkRateLimit(key, CONFIG)
  if (!rl.allowed) {
    return NextResponse.json(
      { subscribed: false, error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil(rl.resetIn / 1000)), ...securityHeaders() } }
    )
  }

  try {
    const { searchParams } = new URL(request.url)
    const email = searchParams.get('email')

    if (!email) {
      return NextResponse.json({ subscribed: false, error: 'Email is required' }, { status: 400, headers: securityHeaders() })
    }

    if (!stripe) {
      return NextResponse.json({ subscribed: false, error: 'Stripe not configured' }, { status: 500, headers: securityHeaders() })
    }

    const customers = await stripe.customers.list({ email, limit: 1 })

    if (customers.data.length === 0) {
      return NextResponse.json({ subscribed: false }, { headers: securityHeaders() })
    }

    const customerId = customers.data[0].id

    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: 'active',
      ...(PRICE_ID ? { price: PRICE_ID } : {}),
      limit: 1,
    })

    const subscribed = subscriptions.data.length > 0

    return NextResponse.json({ subscribed }, { headers: securityHeaders() })
  } catch (error) {
    console.error('Stripe status check error:', error)
    return NextResponse.json({ subscribed: false, error: 'Failed to check status' }, { status: 500, headers: securityHeaders() })
  }
}
