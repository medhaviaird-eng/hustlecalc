# Authentication Module Bug Report — MED-241

## Critical Security Bugs

### BUG-001: localStorage-based Pro status is trivially bypassed
**Severity:** Critical
**Files:** `src/components/ProPaywall.tsx`, `src/components/PremiumGate.tsx`

**Issue:** Pro status is stored in localStorage as a plain string (`'true'`/`'false'`). Any user can open DevTools console and execute:
```javascript
localStorage.setItem('hustlecalc_pro', 'true')
localStorage.setItem('grindstack_pro_access', 'true')
```
to bypass all paywalls. The "Enable demo mode" button in `PremiumGate.tsx:93-105` makes this explicit.

**No server-side verification exists.** Content gated by these components is never validated against Stripe on the server.

**Reproduction:**
1. Visit any Pro calculator (e.g., `/tools/uk/visa-salary-calculator`)
2. Open DevTools → Console
3. Type: `localStorage.setItem('hustlecalc_pro', 'true')`
4. Refresh — full access granted, no payment made

**Fix:** Implement server-side session validation via signed cookies or JWT after successful Stripe checkout.

---

### BUG-002: Content visible before paywall check (race condition)
**Severity:** High
**Files:** `src/components/PremiumGate.tsx:28-31`

**Issue:** While `isPro === null` (loading state), the component renders a blur overlay. However, the children content is still rendered in the DOM:
```tsx
<div className="filter blur-sm pointer-events-none select-none opacity-50">
  {children}
```
The blurred content is still visible and the HTML structure is in the DOM. A user can disable CSS to see full content.

**Reproduction:** Inspect element, remove filter classes, see full content.

**Fix:** Return null until auth state is confirmed, or use Suspense with proper fallback.

---

### BUG-003: Checkout flow broken — client expects JSON, server redirects
**Severity:** High
**Files:** `src/components/ProPaywall.tsx:21-25`, `src/app/api/stripe/checkout/route.ts:59-66`

**Issue:** The `ProPaywall` client code expects a JSON response:
```typescript
const res = await fetch(`/api/stripe/checkout?email=${encodeURIComponent(email)}`)
const data = await res.json()
if (data.url) { window.location.href = data.url }
```

But the checkout endpoint does:
```typescript
return NextResponse.redirect(session.url)  // Browser navigates, no JSON returned
```

**Result:** After clicking "Continue to Payment", `res.json()` fails or gets a redirect HTML, `data.url` is undefined, and user sees "Something went wrong".

**Additionally:** The email query parameter is never read by the route handler — customer email is never pre-filled on Stripe.

**Reproduction:**
1. Click "Get Pro for £5/month" on any Pro calculator
2. Enter email, click "Continue to Payment"
3. See error alert instead of Stripe checkout

**Fix:** Either return `{url: session.url}` as JSON and redirect client-side, or remove the email collection UI entirely.

---

## High-Severity Bugs

### BUG-004: Webhook TODOs — subscriptions never persisted
**Severity:** High
**Files:** `src/app/api/stripe/webhook/route.ts:45-46, 67`

**Issue:** Webhook handlers have TODO comments:
```typescript
// TODO: Create/update user in database, send welcome email
// TODO: Revoke Pro access in database
```

No database integration exists. Subscriptions are only tracked via localStorage in the browser.

**Result:** Pro access is lost on cache clear, browser change, or device switch. Users must re-verify via the `/api/stripe/verify` endpoint each time.

**Fix:** Implement database persistence for subscription state.

---

### BUG-005: In-memory rate limiter ineffective in serverless
**Severity:** Medium
**Files:** `src/lib/rateLimit.ts`

**Issue:** Rate limiter uses an in-memory `Map`. In serverless (Vercel) or multi-instance deployments, each request may hit a different instance with a fresh map.

**Result:** Rate limits are trivially bypassed by retrying on different instances, or by making requests that happen to route to different instances.

**Fix:** Use Redis or a distributed rate limiting solution.

---

### BUG-006: Rate limit key uses spoofable headers
**Severity:** Low
**Files:** `src/lib/rateLimit.ts:56-62`

**Issue:** `getRateLimitKey` checks headers in this order:
1. `x-forwarded-for` (can be spoofed by client)
2. `x-real-ip`
3. fallback to `"unknown"`

`x-forwarded-for` can be set by the client, allowing users to bypass rate limits by spoofing different IPs.

**Fix:** Use a combination of trusted headers or implement IP-based blocking at the CDN/load balancer level.

---

### BUG-007: No customer email capture in checkout
**Severity:** Medium
**Files:** `src/app/api/stripe/checkout/route.ts:41-57`

**Issue:** The checkout session is created without collecting customer email:
```typescript
const session = await stripe.checkout.sessions.create({
  mode: 'subscription',
  payment_method_types: ['card'],
  line_items: [{ price: PRICE_ID, quantity: 1 }],
  // No customer_email field
  success_url: SUCCESS_URL,
  cancel_url: CANCEL_URL,
})
```

**Result:** Stripe checkout doesn't show customer's email, requiring them to enter it manually.

**Fix:** Add `customer_email: email` or use `customer_creation: 'always'` with email collection.

---

## Medium/Low Bugs

### BUG-008: Success page handles missing session_id with 5s redirect delay
**Severity:** Low
**Files:** `src/app/stripe/success/page.tsx:14-18, 52-55`

**Issue:** If no `session_id` in URL, status becomes 'error' and redirects to `/pricing` after 5 seconds. No error message shown immediately.

**Fix:** Show error state immediately instead of waiting 5 seconds.

---

### BUG-009: Stripe API version hardcoded and future-dated
**Severity:** Info
**Files:** `src/lib/stripe.ts:6-8`

**Issue:** API version `'2026-04-22.dahlia'` is in the future (current date is 2026-05-11). This may cause compatibility issues if the API version is retired.

**Fix:** Use the latest stable Stripe API version.

---

## Summary

| Bug ID | Severity | Category | File(s) |
|--------|----------|----------|---------|
| BUG-001 | Critical | Auth bypass | ProPaywall.tsx, PremiumGate.tsx |
| BUG-002 | High | Information disclosure | PremiumGate.tsx |
| BUG-003 | High | Broken flow | checkout/route.ts, ProPaywall.tsx |
| BUG-004 | High | Data loss | webhook/route.ts |
| BUG-005 | Medium | Rate limit bypass | rateLimit.ts |
| BUG-006 | Low | Rate limit bypass | rateLimit.ts |
| BUG-007 | Medium | UX | checkout/route.ts |
| BUG-008 | Low | UX | success/page.tsx |
| BUG-009 | Info | Maintenance | stripe.ts |

**Critical fixes needed:** BUG-001 (auth bypass) and BUG-003 (checkout broken) require immediate attention.