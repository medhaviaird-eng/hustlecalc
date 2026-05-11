# MED-229: Microservices Communication Pattern

## Current State

HustleCalc is a **monolithic Next.js 14 app** with ~30 API routes:

| Domain | Routes | Data |
|--------|--------|------|
| UK Tax | 20 | Static tax band data |
| Stripe | 4 | Payments, webhooks, status |
| Waitlist | 1 | Email collection |
| Calculations | 1 | All calculator logic |

**No microservices exist yet.** All logic runs in the Next.js server.

---

## When to Break Out

Microservices are warranted when:

1. A domain has **independent scaling needs** (e.g., Stripe webhook processing spikes)
2. A domain has **different deployment cadences** from the main app
3. A domain requires **different tech stacks**
4. **Team ownership** requires isolation

**For HustleCalc at current scale**: None of these triggers are active. A monolith is correct.

---

## Recommended Pattern: Strangler Fig + Event-Driven

When scale demands extraction, extract one service at a time via the Strangler Fig pattern:

```
┌─────────────────────────────────────────────────────────────┐
│                        API Gateway                           │
│                   (Next.js Route Handlers)                   │
└──────────────────┬──────────────────────┬───────────────────┘
                   │                      │
                   ▼                      ▼
        ┌─────────────────┐    ┌─────────────────────────┐
        │  Stripe Service │    │   UK Tax Service          │
        │  (extract next) │    │   (optional, low priority) │
        └────────┬────────┘    └───────────┬───────────────┘
                 │                         │
                 ▼                         ▼
        ┌─────────────────┐    ┌─────────────────────────┐
        │  Stripe API     │    │   Tax Data API           │
        │  (checkout,     │    │   (marginal-rate,        │
        │   webhook,       │    │    national-insurance,   │
        │   subscription)  │    │    stamp-duty, etc.)     │
        └─────────────────┘    └───────────────────────────┘
```

### Communication Pattern

| Service Pair | Pattern | Why |
|--------------|---------|-----|
| Gateway → Stripe | Sync REST | Request/response needed for checkout flow |
| Gateway → Tax | Sync REST | Tax calc is fast, no queue needed |
| Stripe → Webhook processing | Async (queue) | Decouple for reliability |
| Any → Analytics | Async (queue) | Fire-and-forget, non-blocking |

### Concrete Recommendation: Vercel Functions

For a Vercel-deployed Next.js app, the pragmatic microservices approach is **serverless functions with event queues**:

```typescript
// 1. Extract Stripe webhooks to separate handler
// src/app/api/stripe/webhook-async/route.ts
// → pushes to queue, returns 200 immediately
// → background worker processes async

// 2. Use Vercel's built-in cron for scheduled tasks
// src/app/api/analytics/aggregate/route.ts
// cron: every hour

// 3. For async email (waitlist), use a queue
// e.g., Inngest, Trigger.dev, or Vercel's edge functions
```

### Service Mesh: None Needed

At HustleCalc's current scale (~50 calculators, single team):
- No service mesh (Istio, Linkerd) — adds complexity without benefit
- No API gateway as separate service — Next.js API routes handle this
- Optional: Rate limiting via Vercel Edge Config

---

## Decision: Stay Monolithic

**Recommendation: Do not extract microservices yet.**

The current monolith is the right architecture. Rationale:
- Stripe integration works in-process
- UK tax data is static/fast — no async needed
- No scaling pressure (Vercel handles auto-scaling of serverless)
- Single team = single deployment unit is simpler

**Trigger to re-evaluate**: When webhook processing times out, or when calculator logic diverges significantly by region (US vs UK), extract then.

---

## Implementation (if extracted)

If later extraction is needed:

| Service | Tech | Trigger |
|---------|------|---------|
| Stripe Service | Next.js API route + Inngest queue | Webhook reliability issues |
| Tax Service | Separate Next.js app | Team split, different deploy cycles |
| Email Service | Resend + queue | Waitlist > 10k subscribers |

**Communication**: REST for sync calls, Inngest/Trigger.dev for async events.

---

## Verdict

**Close as Won't Implement (current scope)** — microservices pattern is not applicable until the app scales beyond a single team with independent deployment needs.

The current monolith is production-ready. Architecture docs are complete.