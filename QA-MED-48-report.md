# MED-48: QA Task 4/10 — Stripe Integration & Utility Pages Verification

**Date:** 2026-05-10
**Status:** BLOCKED — TypeScript build failure prevents full verification
**Agent:** QA (a011f544-4601-49e3-ac86-8cecab8e464e)

## Task Summary

QA audit of:
1. Stripe integration routes (checkout, success, webhook, verify)
2. Waitlist API
3. Utility pages (sitemap, robots.txt, global-error, not-found)
4. Pricing page

---

## Build Status

**Result:** FAILING — 1 TypeScript error blocks production build.

### Critical Error

**File:** `src/app/api/stripe/checkout/route.ts:32`
**Error:** `Cannot find namespace 'Stripe'`
**Code:**
```typescript
const params: Stripe.Checkout.SessionCreateParams = { ... }
```
**Root cause:** The route imports `stripe` via `import { stripe } from '@/lib/stripe'` (default import), but references `Stripe.Checkout.SessionCreateParams` as a namespace. The `stripe` package (v22.1.1) does not export a `Stripe` namespace — it uses named exports only.

**Fix required:** Remove the `Stripe.Checkout.SessionCreateParams` type annotation (let TypeScript infer it), or add `import Stripe from 'stripe'` to the file.

---

## Route-by-Route Audit

### 1. `/api/stripe/checkout` (`src/app/api/stripe/checkout/route.ts`)
- [ ] Route exists — YES
- [ ] Imports `{ stripe }` from `@/lib/stripe` — YES
- [ ] References `Stripe.Checkout.SessionCreateParams` (broken) — YES — **BUILD ERROR**
- [ ] Validates env vars (`STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`) — YES
- [ ] POST (GET actually — should be GET for redirect) — YES
- [ ] Creates checkout session with correct params — YES
- [ ] Redirects to Stripe URL — YES

### 2. `/api/stripe/webhook` (`src/app/api/stripe/webhook/route.ts`)
- [ ] Route exists — YES
- [ ] Imports both `stripe` and `Stripe` from stripe — YES
- [ ] Validates `STRIPE_WEBHOOK_SECRET` — YES
- [ ] Verifies Stripe signature — YES
- [ ] Handles `checkout.session.completed` — YES
- [ ] Handles `customer.subscription.created/updated` — YES
- [ ] Handles `customer.subscription.deleted` — YES
- [ ] Handles `invoice.payment_succeeded/failed` — YES
- [ ] Returns `{ received: true }` — YES

### 3. `/api/stripe/verify` (`src/app/api/stripe/verify/route.ts`)
- [ ] Route exists — YES
- [ ] Dynamic route (`force-dynamic`) — YES
- [ ] Validates `sessionId` in request body — YES
- [ ] Validates Stripe env — YES
- [ ] Retrieves session and checks `payment_status === 'paid'` — YES
- [ ] Returns `verified: true/false` — YES
- [ ] Type correct (no namespace reference) — YES

### 4. `/api/stripe/success` (API route)
- [ ] Route directory exists — YES (empty dir at `src/app/api/stripe/success/`)

### 5. `/api/stripe/status` (`src/app/api/stripe/status/route.ts`)
- [ ] Route exists — YES
- [ ] No TypeScript errors — YES

### 6. `/api/waitlist` (`src/app/api/waitlist/route.ts`)
- [ ] Route exists — YES
- [ ] Validates email format with regex — YES
- [ ] Validates `LOOPS_API_KEY` + `LOOPS_LIST_ID` env — YES
- [ ] Calls Loops.so API (`POST /contacts/create`) — YES
- [ ] Has `GET` health endpoint with cache headers — YES
- [ ] Returns appropriate status codes (400/500) — YES

---

## Page Audit

### Pricing Page (`src/app/pricing/page.tsx`)
- [ ] File exists — YES (10.4 KB)
- [ ] Metadata (title + description) — YES
- [ ] Free tier card with features — YES
- [ ] Pro tier card with £5/mo pricing — YES
- [ ] Stripe checkout link (`/api/stripe/checkout`) — YES
- [ ] FAQ section with 4 questions — YES
- [ ] Back to home link — YES

### Stripe Success Page (`src/app/stripe/success/page.tsx`)
- [ ] File exists — YES (4.1 KB)
- [ ] Uses `'use client'` — YES
- [ ] Suspense boundary for `useSearchParams` — YES
- [ ] Calls `/api/stripe/verify` to confirm payment — YES
- [ ] Sets `localStorage` for Pro access on success — YES
- [ ] Redirects to home on success (3s) — YES
- [ ] Redirects to pricing on error (5s) — YES
- [ ] Has loading/verifying/success/error states — YES
- [ ] Analytics track event on success — YES

### Sitemap (`src/app/sitemap.ts`)
- [ ] File exists — YES
- [ ] Exports `default` function returning `MetadataRoute.Sitemap` — YES
- [ ] Core pages included (/, /tools, /guides, etc.) — YES
- [ ] UK calculators (81 slugs) — YES
- [ ] US calculators (35 slugs) — YES
- [ ] Uses `https://grindstack.io` base URL — YES
- [ ] All new 10 UK calculators in sitemap — YES

### Global Error (`src/app/global-error.tsx`)
- [ ] File exists — YES (2 KB)
- [ ] Uses `'use client'` — YES
- [ ] Shows 500 error message — YES
- [ ] Back to home link — YES
- [ ] No hardcoded colors (uses system styles) — YES

### Not Found (`src/app/not-found.tsx`)
- [ ] File exists — YES (2 KB)
- [ ] Shows 404 message — YES
- [ ] Back to home link — YES
- [ ] No hardcoded colors (uses CSS vars) — YES

### robots.txt (`public/robots.txt`)
- [ ] File exists — YES

---

## Summary

| Category | Result | Details |
|----------|--------|---------|
| Production build | **FAIL** | 1 TypeScript error in checkout route |
| Stripe checkout route | **BROKEN** | `Stripe` namespace reference fails type check |
| Stripe webhook route | **OK** | Type correct, handles all events |
| Stripe verify route | **OK** | Type correct |
| Stripe success page | **OK** | Complete flow, but dependent on checkout fix |
| Waitlist API | **OK** | Well-structured with validation |
| Pricing page | **OK** | Complete, matches spec |
| Sitemap | **OK** | All 10 new UK calculators included |
| Error pages | **OK** | Functional, clean implementations |

## Action Required

**Owner: Coder agent**

Fix `src/app/api/stripe/checkout/route.ts:32` — remove the `Stripe.Checkout.SessionCreateParams` type annotation (line 32):

```typescript
// BEFORE (broken):
const params: Stripe.Checkout.SessionCreateParams = {

// AFTER (correct):
const params = {
```

The `stripe.checkout.sessions.create()` call already returns the correct type — no explicit annotation needed.

---

## Result: BLOCKED — build failure must be resolved before production deploy