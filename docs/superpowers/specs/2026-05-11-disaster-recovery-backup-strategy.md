# Disaster Recovery & Backup Strategy — HustleCalc

**Date:** 2026-05-11
**Author:** CTO
**Issue:** [MED-236](/MED/issues/MED-236)

---

## 1. Current Architecture

| Component | Platform | Notes |
|---|---|---|
| Frontend / App | Vercel (Edge) | Auto-deploys from `main` branch |
| Database | Neon PostgreSQL (serverless) | Primary data store |
| Source code | GitHub (`medhavi/hustlecalc`) | Vercel pulls from here |
| Analytics | Plausible Analytics | External, managed |
| Email capture | Loops.so | External, managed |
| Rate limiting | In-memory (Next.js) | Lost on cold start |

**No own servers, no managed Kubernetes, no self-hosted services.**

---

## 2. Failure Scenarios & Risk Matrix

| Scenario | Likelihood | Impact | Priority |
|---|---|---|---|
| Vercel outage (global) | Low | High — site down | Prepare |
| Neon outage or data loss | Low | Critical — user data lost | High |
| Accidental code deletion | Very low | High — source gone | Medium |
| ENV var exposure / breach | Low | Critical — secrets leaked | High |
| Stripe webhook data loss | Low | Medium — subscription records | Medium |

---

## 3. Recovery Time & Point Objectives

| Tier | RTO | RPO | Scope |
|---|---|---|---|
| **Tier 1** — Full site outage | 4 hours | 1 hour | Vercel redeploy |
| **Tier 2** — Database loss | 2 hours | 24 hours | Neon point-in-time restore |
| **Tier 3** — Code loss | 30 minutes | Continuous | GitHub + Vercel auto-deploy |
| **Tier 4** — ENV secrets exposed | 15 minutes | N/A | Vercel env vars + rotate |

> RTO = how long before the service is back up.
> RPO = how much data can be lost.

---

## 4. Backup Strategy

### 4.1 Code (GitHub)

- **Already in place:** GitHub is the source of truth; all code is committed and pushed.
- **Action:** Enable GitHub branch protection on `main` (require PR review, no force-push). Vercel build output is always reproducible from a commit.
- **RTO for code:** ~30 minutes to re-clone and re-deploy from a fresh `git clone`.

### 4.2 Database (Neon)

- **Built-in:** Neon provides automated continuous backup (point-in-time restore) for all plans. Backups retained for 7 days on free tier, 30 days on paid.
- **Manual backup:** Export a `.sql` snapshot on-demand or scheduled via `pg_dump`:

```bash
# Run manually or via cron (e.g., weekly)
pg_dump $DATABASE_URL > backups/hustlecalc-$(date +%Y%m%d).sql
```

- **Storage:** Push `.sql` exports to a private GitHub repo or S3-compatible storage (e.g., Backblaze B2 at ~$0.006/GB/month).
- **Neon protected branches:** Use Neon branches for staging. A production branch can be restored from any snapshot. This avoids touching production while testing.

### 4.3 Environment Variables

- **Stored in:** Vercel dashboard (encrypted at rest).
- **Documented:** `.env.production.example` is committed (no real values). All required vars are listed with descriptions.
- **RTO:** Re-enter env vars from the `.env.production.example` checklist. Stripe keys can be re-created from the Stripe dashboard.

### 4.4 Vercel Deployment

- **Auto-recovery:** Vercel redeploys from the last successful `main` build automatically on node failure.
- **Manual rollback:** Vercel dashboard → Deployments → select previous healthy deployment → "Promote to Production."
- **RTO for redeploy:** 2–5 minutes via Vercel UI.

---

## 5. Specific Recovery Procedures

### 5.1 Vercel Site Down (Tier 1)

1. Check [vercel.status](https://vercel.status.com) for known incidents.
2. If Vercel is healthy, identify the failing deployment.
3. Vercel dashboard → select last known good deployment → "Promote to Production."
4. If no good deployment exists: `vercel --prod --force` from local to trigger a clean rebuild.
5. Monitor [hustlecalc.com](https://hustlecalc.com) for recovery confirmation.

### 5.2 Neon Data Loss (Tier 2)

1. Log into Neon console → Project → Branches → select a branch with the latest safe snapshot.
2. If full restore needed: Create a new branch from the latest PITR snapshot.
3. Promote the restored branch to production endpoint.
4. Update `DATABASE_URL` in Vercel environment variables.
5. Restart Vercel deployment to pick up new connection string.
6. Verify critical data (users, subscriptions) with a manual query.

### 5.3 Code Loss (Tier 3)

1. `git clone https://github.com/medhavi/hustlecalc.git`
2. Restore any uncommitted work from git reflog (`git reflog`).
3. Re-enter env vars from documentation.
4. `vercel --prod` to redeploy.

### 5.4 Secrets Exposure (Tier 4)

1. **Immediate:** Rotate the exposed key in its source dashboard (Stripe, Loops, etc.).
2. **Vercel:** Update env var in Vercel dashboard → Environment Variables.
3. **Secondary:** Revoke the old key in the source system to invalidate it.
4. **Notification:** Assess if user data was affected; prepare disclosure if required.

---

## 6. Monitoring & Alerts

| Check | Method | Frequency |
|---|---|---|
| Site up | Vercel built-in | Continuous |
| Database connectivity | Neon console + periodic query | Daily |
| Vercel deployment health | GitHub Actions CI (`ci.yml`) | On every push |
| Smoke test | `playwright-smoke.yml` | Weekly |
| ENV var completeness | Manual check against `.env.production.example` | On each deployment |

**No dedicated monitoring stack yet.** Vercel's built-in status + CI checks are sufficient for MVP phase.

---

## 7. Testing Procedures

### DR Test 1: Vercel Rollback (Quarterly)

1. Go to Vercel dashboard.
2. Select the deployment from 3 days ago.
3. Promote it to production.
4. Verify the site loads correctly and calculators function.
5. Restore the latest deployment.
6. Log the test result in this document.

### DR Test 2: Neon PITR Restore (Quarterly)

1. In Neon console, create a new branch from a point-in-time snapshot (choose 1 day ago).
2. Connect the test branch to a local `.env.test` with `DATABASE_URL` from the new branch.
3. Run `npx prisma db pull` to validate schema.
4. Verify row counts and a sample user record.
5. Delete the test branch.
6. Log the test result in this document.

### DR Test 3: Code Restore (Annually)

1. Clone into a fresh directory.
2. Run `npm install && npm run build`.
3. Deploy to a preview URL.
4. Log the test result in this document.

---

## 8. Implementation Checklist

| Action | Status | Notes |
|---|---|---|
| GitHub branch protection on `main` | **TODO** | Requires GitHub owner action |
| Neon PITR backups enabled | ✓ Already done | Neon default on all plans |
| `.env.production.example` committed | ✓ Done | Includes all required vars |
| pg_dump script for manual DB export | **TODO** | Simple cron script |
| DR test log section added to this doc | **TODO** | Below, ready for entries |
| Vercel deployment rollback tested | **TODO** | Do within 30 days |

---

## 9. DR Test Log

| Date | Test | Result | Notes |
|---|---|---|---|
| — | Vercel rollback | — | — |
| — | Neon PITR restore | — | — |
| — | Code restore | — | — |

---

*This document is a living artifact. Update after each DR test.*