import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import Stripe from 'stripe'
import { securityHeaders } from '@/lib/cors'

export async function POST(request: NextRequest) {
  if (!stripe) {
    return NextResponse.json({ error: 'Stripe not configured' }, { status: 500, headers: securityHeaders() })
  }

  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400, headers: securityHeaders() })
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  if (!webhookSecret) {
    console.error('STRIPE_WEBHOOK_SECRET not configured')
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 500, headers: securityHeaders() })
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    console.error('Webhook signature verification failed:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400, headers: securityHeaders() })
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session
      console.log('[Stripe Webhook] Checkout completed:', {
        sessionId: session.id,
        customerId: session.customer,
        customerEmail: session.customer_details?.email,
        subscriptionId: session.subscription,
        amountTotal: session.amount_total,
        metadata: session.metadata,
      })
      // TODO: Create/update user in database, send welcome email
      break
    }

    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription
      console.log(`[Stripe Webhook] ${event.type}:`, {
        subscriptionId: subscription.id,
        customerId: subscription.customer,
        status: subscription.status,
        metadata: subscription.metadata,
      })
      break
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription
      console.log('[Stripe Webhook] Subscription cancelled:', {
        subscriptionId: subscription.id,
        customerId: subscription.customer,
      })
      // TODO: Revoke Pro access in database
      break
    }

    case 'invoice.payment_succeeded': {
      const invoice = event.data.object as Stripe.Invoice
      // Use type assertion for properties that may not be in all TS types
      const subscriptionId = (invoice as unknown as { subscription?: string | null }).subscription
      console.log('[Stripe Webhook] Payment succeeded:', {
        invoiceId: invoice.id,
        customerId: invoice.customer,
        subscriptionId,
        amount: invoice.amount_paid,
      })
      break
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice
      const subscriptionId = (invoice as unknown as { subscription?: string | null }).subscription
      console.log('[Stripe Webhook] Payment failed:', {
        invoiceId: invoice.id,
        customerId: invoice.customer,
        subscriptionId,
      })
      // TODO: Notify customer about failed payment
      break
    }

    default:
      console.log(`[Stripe Webhook] Unhandled event: ${event.type}`)
  }

  return NextResponse.json({ received: true }, { headers: securityHeaders() })
}