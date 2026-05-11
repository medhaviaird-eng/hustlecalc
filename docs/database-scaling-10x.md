# Database Scaling Strategy — 10x Growth Plan

**Issue:** MED-231
**Author:** CTO
**Date:** 2026-05-11

---

## Context

HustleCalc currently has **zero database** — a stateless calculator platform. The existing strategy doc (MED-136) already chose **Neon (serverless PostgreSQL)** as the eventual database. This document focuses specifically on the scaling question: what architecture can handle 10x current load once we have real users and data.

**Current baseline:** effectively zero. The 10x target is a planning assumption — we need to design for growth before it arrives.

---

## Scaling Tiers

### Tier 1: MVP Launch (Neon Free Tier)

**What we're starting with:**
- Neon Free Tier: 0.5 GB RAM, 3 GB storage, branch per environment
- No connection limit on free tier (Neon specific)
- Prisma + Prisma Accelerate for connection pooling

**What's in the schema:**

```prisma
model User {
  id                   String             @id @default(cuid())
  email                String             @unique
  stripeCustomerId     String             @unique
  stripeSubscriptionId String?
  subscriptionStatus   SubscriptionStatus @default(free)
  proGrantedAt         DateTime?
  createdAt            DateTime           @default(now())
  updatedAt            DateTime           @updatedAt
}

model SavedCalculation {
  id         String   @id @default(cuid())
  userId     String
  user       User     @relation(fields: [userId], references: [id])
  slug       String
  inputs     Json
  results    Json?
  createdAt  DateTime @default(now())

  @@index([userId, createdAt])
}

enum SubscriptionStatus {
  free
  trialing
  active
  past_due
  canceled
}
```

**Expected capacity (Neon Free Tier):**
- ~50,000 reads/sec (neon serverless)
- ~10,000 writes/day (typical usage pattern)
- Storage: 3 GB (sufficient for ~100K users with saved calculations)

**Status: ✅ Ready to implement now**

---

### Tier 2: Neon Paid Tier (~$20/mo) — 10x from MVP

**Upgrade trigger:** When Neon console shows consistent connection pool saturation or storage > 70% of 3 GB.

**What changes:**

| Component | Before | After |
|-----------|--------|-------|
| Compute | Neon free tier (shared) | Neon paid (dedicated compute) |
| Storage | 3 GB | 10 GB |
| Connections | Shared pool | Guaranteed pool |
| Branching | 1 branch | Unlimited branches |

**Read replicas** (built into Neon's architecture):
- Neon automatically handles read replication at the compute layer
- Prisma Accelerate adds global read replicas at edge locations
- No manual sharding needed — PostgreSQL handles it transparently

**Expected capacity:**
- ~500,000 reads/sec
- ~100,000 writes/day
- Storage: 10 GB (~1M users with saved calculations)

**Status:** No code changes. Pure infrastructure upgrade.

---

### Tier 3: Sharding (10M+ users or 1M+ writes/day)

**Trigger:** When single Neon project approaches its limits or cost becomes prohibitive.

**Sharding options for PostgreSQL:**

| Option | Complexity | Cost | Best For |
|--------|-----------|------|----------|
| Neon branching + separate projects | Low | Per project | Multi-region, isolated workloads |
| PgBouncer + read replicas | Medium | Low | Read-heavy workloads |
| Citus extension (PostgreSQL) | High | Medium | True horizontal sharding |
| Prisma + tenant-based partitioning | Medium | Low | Multi-tenant SaaS |

**Recommended for HustleCalc:** **Neon branching + tenant-based partitioning first.**

Rationale:
- User records are naturally partitioned by `userId`
- Saved calculations can be partitioned by `userId` + `createdAt`
- Prisma handles cross-partition queries via a single connection string (abstracted)
- No need for custom sharding logic until > 10M users

**If we hit that ceiling:**
1. Migrate to **Citus** (distributed PostgreSQL) on Azure
2. Or split read-heavy queries to a dedicated read replica
3. Or move saved calculations to **Upstash Redis** (hot storage) + Neon (cold storage)

---

## 10x Load Simulation

**Assumptions:**
- 10,000 MAU → 100,000 MAU
- 5 saved calculations per user per month
- 100 calculation page views per user per month

**Storage projection:**

| Asset | Per User | At 100K Users |
|-------|----------|---------------|
| User record | 1 KB | 100 MB |
| Saved calculations | 5 KB/mo | 500 MB/mo |
| Historical data (1 yr) | 60 KB | 6 GB |
| **Total** | — | **~7 GB** |

**Query volume projection:**

| Query Type | Per User/Day | At 100K Users/Day |
|-----------|-------------|-------------------|
| Pro check (middleware) | 10 | 1M |
| Load saved calculations | 2 | 200K |
| Write new calculation | 5 | 500K |
| **Total** | **17** | **1.7M** |

Neon paid tier handles this comfortably (500K reads/sec, 100K writes/day actual vs 1.7M reads/day = ~20 reads/sec average, well within capacity).

---

## Migration Path

### Phase 1: Zero to Neon (Now)

1. Create Neon project (free tier)
2. Configure `DATABASE_URL` in Vercel env vars
3. `npm install prisma @prisma/client @prisma/accelerate`
4. Write `schema.prisma` (see above)
5. `npx prisma db push`
6. Create `src/lib/db.ts` singleton (edge-safe)
7. Wire Stripe webhook to upsert User on `checkout.session.completed`
8. Add Pro access middleware using DB lookup

**Validation:** Run `npm run build && npm run typecheck` — no changes to existing calculator code.

### Phase 2: Scale to Neon Paid (When Triggers Hit)

1. Upgrade Neon project to paid tier
2. Add Prisma Accelerate for edge caching
3. No code changes needed — Prisma connection string stays the same

### Phase 3: Distributed PostgreSQL (Future)

1. Add read replica via Prisma datasource replica
2. Migrate saved calculations to Redis hot storage if reads dominate
3. Consider Citus sharding only if single-node PostgreSQL exhausts

---

## Risk Mitigation

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Connection exhaustion (serverless) | High | Medium | Prisma Accelerate pooling |
| Neon cold start latency | Medium | Low | Prisma Accelerate edge caching |
| Storage exhaustion | Low | High | Monitor + alert at 70% threshold |
| Sharding complexity | Low | High | Don't shard until proven necessary |

---

## Verification

1. Load test with k6: simulate 100 concurrent users making Pro check requests
2. Run Neon dashboard monitoring for connection counts
3. Confirm Prisma Accelerate cache hit rate > 90% for Pro checks
4. Set up alerts: storage > 70%, error rate > 1%, p99 latency > 500ms

---

*Document updated: 2026-05-11*
*Author: CTO*