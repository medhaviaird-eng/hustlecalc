import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import Stripe from 'stripe'
import { securityHeaders } from '@/lib/cors'
import { log, logError } from '@/lib/logger'
import { getCorrelationId, buildLogContext } from '@/lib/correlation'

export async function POST(request: NextRequest) {
  const correlationId = getCorrelationId(request)
  const ctx = buildLogContext(request, { service: 'stripe', endpoint: 'webhook' })

  log("Stripe webhook received", { ...ctx, correlationId })

  if (!stripe) {
    logError("Stripe not configured", { ...ctx, correlationId })
    return NextResponse.json({ error: 'Stripe not configured' }, { status: 500, headers: securityHeaders() })
  }

  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature) {
    logError("Missing stripe-signature header", { ...ctx, correlationId })
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400, headers: securityHeaders() })
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  if (!webhookSecret) {
    logError("STRIPE_WEBHOOK_SECRET not configured", { ...ctx, correlationId })
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 500, headers: securityHeaders() })
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    logError('Webhook signature verification failed', { ...ctx, correlationId, error: err instanceof Error ? err.message : String(err) })
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400, headers: securityHeaders() })
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session
      log('Checkout completed', {
        ...ctx,
        correlationId,
        sessionId: session.id,
        customerId: session.customer,
        subscriptionId: session.subscription,
        amountTotal: session.amount_total,
      })
      // TODO: Create/update user in database, send welcome email
      break
    }

    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription
      log(`Subscription ${event.type.replace('customer.subscription.', '')}`, {
        ...ctx,
        correlationId,
        subscriptionId: subscription.id,
        customerId: subscription.customer,
        status: subscription.status,
      })
      break
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription
      log('Subscription cancelled', {
        ...ctx,
        correlationId,
        subscriptionId: subscription.id,
        customerId: subscription.customer,
      })
      // TODO: Revoke Pro access in database
      break
    }

    case 'invoice.payment_succeeded': {
      const invoice = event.data.object as Stripe.Invoice
      const subscriptionId = (invoice as unknown as { subscription?: string | null }).subscription
      log('Payment succeeded', {
        ...ctx,
        correlationId,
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
      logError('Payment failed', {
        ...ctx,
        correlationId,
        invoiceId: invoice.id,
        customerId: invoice.customer,
        subscriptionId,
      })
      // TODO: Notify customer about failed payment
      break
    }

    default:
      log(`Unhandled event: ${event.type}`, { ...ctx, correlationId })
  }

  return NextResponse.json({ received: true }, { headers: securityHeaders() })
}