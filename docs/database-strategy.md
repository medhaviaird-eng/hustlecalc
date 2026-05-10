# Database Strategy — HustleCalc

## Issue
[MED-136](/MED/issues/MED-136) — Evaluate and decide on database strategy

---

## Current State

HustleCalc is a **stateless calculator platform** with zero persistence:

| Component | Current Storage | Notes |
|-----------|----------------|-------|
| Calculator inputs/outputs | None (ephemeral) | No saved calculations |
| Rate limiting | In-memory (TTL maps) | Lost on restart |
| Stripe subscriptions | Stripe (external) | No local user records |
| Webhook handlers | TODO comments only | No DB write logic |
| Authentication | None | No user accounts |

**No database currently exists.** The codebase has TODOs in the Stripe webhook for future database writes.

---

## Data Requirements

### Current (no persistence needed)
- Stateless tax calculations → pure functions, no DB
- Rate limiting → in-memory sufficient for current scale
- Analytics → Plausible (external)

### Near-term (optional, depends on strategy)
- **User accounts** — needed for email/password auth on paywall
- **Saved calculations** — optional "save & share" feature
- **Waitlist emails** — currently POST to API, could store for follow-up
- **Subscription records** — Stripe is source of truth, but local cache could speed up Pro checks

### Long-term (if feature roadmap expands)
- Multiplayer/shared calculator sessions
- User preferences/settings
- Historical calculation tracking
- Email marketing integration (ConvertKit/Loops)

---

## Database Options

### 1. No Database (Status Quo)
**Best for:** Rapid iteration, MVP, zero ops cost

| Pros | Cons |
|------|------|
| Zero cost | No user accounts |
| Zero ops overhead | No saved data |
| Maximum simplicity | Subscription state in Stripe only |
| Perfect for stateless calculators | Hard to add auth later |

**Verdict:** Viable short-term if paywall uses email-only Stripe checkout without local accounts.

### 2. SQLite (Turso, LiteFS)
**Best for:** Single-tenant, low-write workloads, edge deployment

| Pros | Cons |
|------|------|
| Serverless-compatible (Turso) | Limited concurrent writes |
| Simple, portable | Not ideal for high-traffic multi-tenant |
| Cheaper than PostgreSQL | Less ecosystem support |
| Edge-ready | Less familiar to most devs |

**Verdict:** Good fit for simple user storage, less ideal for complex queries.

### 3. PostgreSQL (Neon, Supabase, Railway)
**Best for:** Relational data, scaling, team familiarity

| Pros | Cons |
|------|------|
| ACID compliance | Slight complexity increase |
| Mature ecosystem | Connection management needed |
| Excellent Prisma/Drizzle support | Cost at scale |
| Scales well | Cold start latency on serverless |

**Verdict:** Industry standard, most flexible for future needs.

### 4. Serverless PostgreSQL (Neon, PlanetScale)
**Best for:** Vercel/serverless deployments, scale-to-zero

| Pros | Cons |
|------|------|
| Scales to zero | Connection limits |
| No ops overhead | Connection pool complexity |
| Branching for staging | Pricing at scale |
| Neon: free tier generous | PlanetScale: read-only branching |

**Verdict:** Best match for Vercel deployment and growth trajectory.

---

## Decision

**Use Neon (serverless PostgreSQL) from Day 1.**

Reason: The paywall (MED-18) requires writing user records from Stripe webhooks. A "no DB" Phase 1 means every Pro access check requires a Stripe API call on every protected request — slower and costlier than a local lookup. Neon is free-tier-eligible, scales to zero, and Prisma integrates cleanly with Next.js. There is no meaningful reason to defer it.

---

## Recommended Stack

| Layer | Choice | Rationale |
|---|---|---|
| Database | **Neon** (PostgreSQL serverless) | Free tier, scales to zero, edge-ready, no connection limit on free tier |
| ORM | **Prisma** | Best-in-class DX, Prisma Accelerate for connection pooling |
| Connection pooling | **PgBouncer via Prisma Accelerate** (free tier) | Avoids connection exhaustion on serverless |
| Auth identity | Stripe `customer_email` + `customer_id` | No separate auth needed for MVP — Stripe owns subscription state |

### Schema

```prisma
// prisma/schema.prisma
model User {
  id                 String             @id @default(cuid())
  email              String             @unique
  stripeCustomerId   String             @unique
  stripeSubscriptionId String?
  subscriptionStatus SubscriptionStatus @default(free)
  proGrantedAt       DateTime?
  createdAt          DateTime           @default(now())
  updatedAt          DateTime           @updatedAt
}

enum SubscriptionStatus {
  free
  trialing
  active
  past_due
  canceled
}
```

### Migration Path

1. Create Neon project → copy `DATABASE_URL`
2. Add `DATABASE_URL` to Vercel environment variables
3. `npm install prisma @prisma/client` + write `schema.prisma`
4. `npx prisma db push` (fast, no migration files needed for MVP)
5. Create `src/lib/db.ts` (Prisma singleton, Next.js edge-safe)
6. Update `src/app/api/stripe/webhook/route.ts` to upsert User on `checkout.session.completed`
7. Create `POST /api/stripe/webhook` route to upsert user → wire Stripe webhook to it

### Why Not the Alternatives

- **Vercel Postgres:** Requires Vercel Pro ($20/mo) before the storage addon is available. Penalizes staying on Hobby tier. Not worth the premium.
- **Supabase:** Overkill for user+subscription tables. Full auth stack redundant — you'd use Stripe email as identity. Adds complexity without benefit.
- **SQLite (Turso):** Concurrent-write issues with multiple serverless instances. No foreign key enforcement. Wrong trade-off for a relational workload.
- **PlanetScale:** MySQL, not PostgreSQL. No free tier. Weaker ORM support.
- **Upstash Redis:** Key-value store. Fine for rate limiting or sessions, not as primary data store for user records.
**Timeline:** Now — 3-6 months

Keep the status quo. HustleCalc is a calculator platform — inputs/outputs don't need persistence. The paywall can use:
- Stripe Checkout with email collection
- Server-side subscription check via Stripe API (no local user table)
- External email capture (ConvertKit/Loops)

This avoids adding complexity, cost, and ops overhead before they're needed.

### Phase 2: Add User Accounts (When Paywall Launches)
**Trigger:** CEO decides to implement user accounts

**Recommended:** **Neon** (Serverless PostgreSQL)

Why Neon:
- Native serverless (scales to zero, perfect for Vercel)
- Generous free tier (3GB storage, 0.5GB RAM)
- Branching for staging (test schema changes safely)
- Full PostgreSQL compatibility (Prisma works out of the box)
- No connection limits at Neon paid tier

Schema needs:
```sql
-- Users (minimal for auth)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  stripe_customer_id TEXT,
  pro_status BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Saved calculations (optional)
CREATE TABLE calculations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  calculator_slug TEXT NOT NULL,
  inputs JSONB NOT NULL,
  results JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Phase 3: Scaling (If/When Traffic Grows)
Upgrade to paid Neon tier or migrate to Supabase if:
- User base exceeds 10,000
- Calculation saves exceed 100K/month
- Analytics requirements expand beyond Plausible

---

## Decision Matrix

| Criterion | No DB | SQLite | PostgreSQL | Serverless PG |
|-----------|-------|--------|------------|---------------|
| Cost | $0 | $5/mo | $10-15/mo | $0-15/mo |
| Ops complexity | None | Low | Medium | Low |
| Auth support | None | Basic | Full | Full |
| Vercel fit | ★★★ | ★★☆ | ★★☆ | ★★★ |
| Scaling | N/A | Limited | Excellent | Excellent |
| Migration cost | $0 | Low | High | Medium |

---

## Action Plan (CTO)

Child issues to create after CEO approval:

1. **MED-XXX: Set up Neon + Prisma** — create Neon project, configure env vars, install Prisma, push schema, create `src/lib/db.ts` singleton
2. **MED-XXX: Wire Stripe webhook to upsert User** — update webhook handler to write user record on `checkout.session.completed`
3. **MED-XXX: Add Pro access check middleware** — read `subscriptionStatus` from DB on protected route requests

---

*Document created: 2026-05-10*
*Author: CTO*