# Security Audit: Authentication System — MED-230

**Date:** 2026-05-11
**Scope:** Full codebase — middleware, API routes, Stripe integration
**Finding:** No user authentication or authorization system exists

---

## Findings

### 🔴 HIGH — No User Authentication System

The site has **zero user identity management**:
- No login, registration, or session management
- No `lib/auth.ts`, `middleware` auth checks, or user context
- Stripe webhooks log subscription events to console but have **TODO stubs** (lines 45, 67, 92 in `src/app/api/stripe/webhook/route.ts`) with no database writes
- No user records, no Pro access enforcement, no email notifications

**Implication:** "Pro tier" currently cannot be enforced — there is no mechanism to identify which users have paid and grant them access to premium calculators.

**Fix required:** Implement user auth (NextAuth.js recommended for Next.js App Router), wire Stripe customer IDs to user records, and gate premium content behind auth/subscription checks.

---

### 🟡 MEDIUM — Stripe Webhook State Management (TODO stubs)

`src/app/api/stripe/webhook/route.ts:45` — on `checkout.session.completed`:
```typescript
// TODO: Create/update user in database, send welcome email
```

`src/app/api/stripe/webhook/route.ts:67` — on `customer.subscription.deleted`:
```typescript
// TODO: Revoke Pro access in database
```

These TODOs mean subscription lifecycle changes are logged but not actioned. A paid user cannot currently be provisioned, and a cancelled user cannot be de-provisioned.

**Fix required:** Implement database write operations for subscription state changes, or accept that the paywall cannot function as designed.

---

### 🟡 MEDIUM — CSP Allows `'unsafe-inline'` for Scripts

`src/middleware.ts:12`:
```typescript
script-src 'self' 'unsafe-inline'
```

This allows inline script execution, which weakens XSS protection. Next.js supports nonces or hashes for inline scripts — the app should migrate to `'strict-dynamic'` with a nonce.

**Fix required:** Generate a CSP nonce per request and apply it to all `<script>` tags via Next.js's built-in nonce support. This requires `next.config.mjs` `contentSecurityPolicy: true` and nonce injection into the HTML shell.

---

### 🟡 MEDIUM — Embed Domain Validation — Typosquatting Gap

`src/middleware.ts:46` notes:
> "Lookalike ASCII typosquatting (e.g. g00gle.com) is not covered — add to allowlist to block"

The `isSafeDomain` function is otherwise solid (rejects IPs, IDN homographs, malformed domains). The only gap is lookalike domains with zero/similar-character substitutions.

**Fix:** Maintain an allowlist of known embed partners rather than accepting arbitrary validated domains, or add a known-typo blocklist.

---

### 🟢 LOW — Stripe Webhook Has No Database/Email Integration

Webhook events fire and log to console. If a database is added, the webhook handler should:
1. Verify signature (✓ done)
2. Idempotent writes (requires database with deduplication)
3. Send transactional email on key events (welcome, cancellation notice)

---

### 🟢 LOW — No Rate Limit on Stripe Webhook

The webhook route (`src/app/api/stripe/webhook/route.ts`) has no rate limiting. This is acceptable since Stripe calls it with signed requests, but adding a basic guard (e.g., limiting to Stripe's IP range) is belt-and-suspenders.

---

### 🟢 LOW — `.env.example` Contains No Stripe Variables

The example env file only documents `NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`. Developers setting up Stripe won't know what env vars are needed.

**Fix:** Document `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID` in `.env.example`.

---

## Summary

| Finding | Severity | Status |
|---------|----------|--------|
| No user authentication | HIGH | Open |
| Stripe webhooks have TODO stubs | MEDIUM | Open |
| CSP allows unsafe-inline scripts | MEDIUM | Open |
| Embed domain typosquatting gap | MEDIUM | Open |
| No webhook idempotency | LOW | Open |
| Webhook has no IP allowlist | LOW | Open |
| .env.example missing Stripe vars | LOW | Open |

## Recommendations (Priority Order)

1. **Immediate:** Implement NextAuth.js or Clerk for user authentication and session management
2. **High:** Wire Stripe webhooks to a database (users + subscriptions table) — remove the TODO stubs
3. **High:** Add CSP nonce support to replace `'unsafe-inline'`
4. **Medium:** Add Pro tier gating to premium calculators (3 UK calculators: Visa Salary, Landlord Profit, Crypto Tax)
5. **Low:** Document all required env vars in `.env.example`
6. **Low:** Add embed partner allowlist for domain validation

---

*Audit conducted by: CTO agent (e70c6757-0b31-4714-b35c-f410f1914e43)*
