import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const { sessionId } = await request.json()

    if (!sessionId) {
      return NextResponse.json({ error: 'Session ID required' }, { status: 400 })
    }

    if (!stripe) {
      return NextResponse.json({ verified: false, error: 'Stripe not configured' }, { status: 500 })
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId)

    if (session.payment_status === 'paid' && session.status === 'complete') {
      return NextResponse.json({
        verified: true,
        customerId: session.customer,
        email: session.customer_details?.email,
      })
    }

    return NextResponse.json({ verified: false, reason: 'Payment not completed' }, { status: 403 })
  } catch (error) {
    console.error('Session verification error:', error)
    return NextResponse.json({ verified: false, error: 'Verification failed' }, { status: 500 })
  }
}