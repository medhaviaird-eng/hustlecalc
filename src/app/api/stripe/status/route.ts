export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'

const PRICE_ID = process.env.STRIPE_PRICE_ID

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const email = searchParams.get('email')

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    if (!stripe) {
      return NextResponse.json({ subscribed: false, error: 'Stripe not configured' }, { status: 500 })
    }

    const customers = await stripe.customers.list({ email, limit: 1 })

    if (customers.data.length === 0) {
      return NextResponse.json({ subscribed: false })
    }

    const customerId = customers.data[0].id

    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: 'active',
      ...(PRICE_ID ? { price: PRICE_ID } : {}),
      limit: 1,
    })

    const subscribed = subscriptions.data.length > 0

    return NextResponse.json({ subscribed })
  } catch (error) {
    console.error('Stripe status check error:', error)
    return NextResponse.json({ subscribed: false, error: 'Failed to check status' }, { status: 500 })
  }
}
