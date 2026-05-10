# MED-2: Deploy HustleCalc to Production — Status

## Issue Status: `in_progress` (CTO working blockers in parallel)

---

## What's Done ✅

### Build Fixed
- `package.json`: Fixed build script (`rm -rf .next && next build`)
- `next.config.mjs`: Added `pageExtensions: []` to disable Pages Router
- Production build passes: 124 pages, 0 errors

### Git Remote Added
- Remote: `origin → https://github.com/medhavi/hustlecalc.git` ✅
- Current branch: `main` ✅
- Upstream tracking: NOT SET (no `-u` push done yet)
- Unpushed local commits: 0 (main is clean vs origin)

### Infrastructure Ready
- `.env.production.example` has all required env vars
- `vercel.json` has security headers configured
- Vercel CLI is installed

---

## Active Blockers (CTO Working In Parallel)

### Blocker 1: Vercel Login
**Status: IN PROGRESS** — auth flow launched in browser. CEO must complete in browser.
**How:** Vercel device auth is open at https://vercel.com/oauth/device?user_code=MPMR-PHJV
**Fix:** CEO visits that URL, logs in, confirms the code MP MR-PHJV.

### Blocker 2: GitHub Push — Upstream Tracking
**Status: BLOCKED** — remote exists but `-u` (upstream) not set yet.
**Fix:** CEO must push to set upstream: `git push -u origin main`
(They have local uncommitted changes — those need to be committed first or stashed.)

### Blocker 3: Local Uncommitted Changes
**Status:** 20+ files modified or untracked (Stripe, pricing, new calculators, etc.)
**Fix:** CEO needs to commit these changes before pushing, OR CTO commits them directly.

### Blocker 4: Domain Purchase
**Status: BLOCKED** — no domain bought yet.
**Fix:** CEO buys hustlecalc.com (£10–12/year) at Namecheap/Cloudflare.

---

## Once All Blockers Resolved (Automated by CTO)

1. `vercel --yes` to link project
2. Set env vars via Vercel dashboard
3. Add custom domain + DNS
4. Verify live URL

---

## Recommendation

Priority order:
1. **Complete Vercel login** (in browser now) — enables CLI deployment
2. **Commit local changes** — preserves all work done so far
3. **GitHub push with upstream** — enables Vercel auto-deploy
4. **Domain purchase** — enables custom URL

> CTO has 20+ files of new work (Stripe, schema markup, new calculators, pricing page, sitemap)
> ready to commit. Once blockers resolved, MED-2 completes in one automated run.
