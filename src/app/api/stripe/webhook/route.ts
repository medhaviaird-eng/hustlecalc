import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import Stripe from 'stripe'
import { securityHeaders } from '@/lib/cors'
import { log, logError } from '@/lib/logger'
import { getCorrelationId, buildLogContext } from '@/lib/correlation'

export async function POST(request: NextRequest) {
  const correlationId = getCorrelationId(request)
  const ctx = buildLogContext(request, { service: 'stripe', endpoint: 'webhook' })

  log("Stripe webhook received", ctx)

  if (!stripe) {
    logError("Stripe not configured", ctx)
    return NextResponse.json({ error: 'Stripe not configured' }, { status: 500, headers: securityHeaders() })
  }

  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature) {
    logError("Missing stripe-signature header", ctx)
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400, headers: securityHeaders() })
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  if (!webhookSecret) {
    logError("STRIPE_WEBHOOK_SECRET not configured", ctx)
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 500, headers: securityHeaders() })
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    logError('Webhook signature verification failed', { ...ctx, error: err instanceof Error ? err.message : String(err) })
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400, headers: securityHeaders() })
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session
      log('Checkout completed', {
        ...ctx,
        sessionId: session.id,
        customerId: typeof session.customer === 'string' ? session.customer : null,
        subscriptionId: typeof session.subscription === 'string' ? session.subscription : null,
        amountTotal: session.amount_total ?? null,
      })
      // TODO: Create/update user in database, send welcome email
      break
    }

    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription
      log(`Subscription ${event.type.replace('customer.subscription.', '')}`, {
        ...ctx,
        subscriptionId: subscription.id,
        customerId: typeof subscription.customer === 'string' ? subscription.customer : null,
        status: subscription.status,
      })
      break
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription
      log('Subscription cancelled', {
        ...ctx,
        subscriptionId: subscription.id,
        customerId: typeof subscription.customer === 'string' ? subscription.customer : null,
      })
      // TODO: Revoke Pro access in database
      break
    }

    case 'invoice.payment_succeeded': {
      const invoice = event.data.object as Stripe.Invoice
      const subscriptionId = (invoice as unknown as { subscription?: string | null }).subscription
      log('Payment succeeded', {
        ...ctx,
        invoiceId: invoice.id,
        customerId: typeof invoice.customer === 'string' ? invoice.customer : null,
        subscriptionId: subscriptionId ?? null,
        amount: invoice.amount_paid ?? null,
      })
      break
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice
      const subscriptionId = (invoice as unknown as { subscription?: string | null }).subscription
      logError('Payment failed', {
        ...ctx,
        invoiceId: invoice.id,
        customerId: typeof invoice.customer === 'string' ? invoice.customer : null,
        subscriptionId: subscriptionId ?? null,
      })
      // TODO: Notify customer about failed payment
      break
    }

    default:
      log(`Unhandled event: ${event.type}`, { ...ctx })
  }

  return NextResponse.json({ received: true }, { headers: securityHeaders() })
}