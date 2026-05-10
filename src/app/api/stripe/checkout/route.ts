import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import type Stripe from 'stripe'
import crypto from 'crypto'

const PRICE_ID = process.env.STRIPE_PRICE_ID
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
const CANCEL_URL = `${BASE_URL}/pricing`
const SUCCESS_URL = `${BASE_URL}/stripe/success?session_id={CHECKOUT_SESSION_ID}`

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const email = searchParams?.get('email') || null

    if (!stripe) {
      return NextResponse.json(
        { error: 'Stripe not configured' },
        { status: 500 }
      )
    }

    if (!PRICE_ID) {
      return NextResponse.json(
        { error: 'Stripe price not configured' },
        { status: 500 }
      )
    }

    // Create a temp user ID for this checkout (used for verification)
    const tempUserId = crypto.randomUUID()

    let params: Parameters<typeof stripe.checkout.sessions.create>[0] = {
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
      client_reference_id: tempUserId,
      subscription_data: {
        metadata: {
          source: 'grindstack_pro',
          temp_user_id: tempUserId,
        },
      },
    } as Parameters<typeof stripe.checkout.sessions.create>[0]

    // Create customer if email provided
    if (email) {
      params = { ...params, customer_email: email }
    }

    const session = await stripe.checkout.sessions.create(params)

    if (!session.url) {
      return NextResponse.json(
        { error: 'Failed to create checkout session' },
        { status: 500 }
      )
    }

    return NextResponse.redirect(session.url)
  } catch (error) {
    console.error('Stripe checkout error:', error)
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    )
  }
}