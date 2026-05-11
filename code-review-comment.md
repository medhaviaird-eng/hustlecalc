## Code Review: Auth Module Error Handling

### Scope
Stripe integration (checkout, verify, webhook), ProPaywall mechanism, middleware, rate limiting, CORS.

---

### Strengths

- **Webhook signature verification** — `webhook/route.ts:28` properly validates Stripe webhook signatures using `constructEvent`
- **Input validation** — verify/route checks for required `sessionId` before processing
- **Rate limiting** — All payment endpoints protected with configurable limits
- **Error sanitization** — Generic error messages returned to clients, no internal details leaked
- **Config validation** — Stripe initialization in `stripe.ts` gracefully handles missing env vars

---

### Critical Issues

🔴 **[SECURITY] ProPaywall client-side auth can be spoofed**
`ProPaywall.tsx:12-13` stores `hustlecalc_pro` in localStorage. A user can set this manually and bypass the paywall entirely:
```javascript
localStorage.setItem("hustlecalc_pro", "true")
```
**Impact:** Paywall is cosmetic-only. Any Pro calculator can be accessed by a determined user.
**Recommendation:**
1. Verify Pro status server-side on sensitive operations (API routes)
2. Consider adding a server-side session or JWT
3. For now, add server-side check in any Pro-only API route

🔴 **[SECURITY] Checkout session ID not validated**
`verify/route.ts:24-28` only checks `!sessionId` but doesn't validate format/length:
```typescript
const { sessionId } = await req.json()
if (!sessionId) { ... }
```
An invalid session ID will hit Stripe API and return 500.
**Recommendation:** Validate session ID format (should be `cs_...` prefix, ~127 chars)

🔴 **[BUG] Rate limiter key can be "unknown"**
`rateLimit.ts:56-63` returns `"unknown"` when no IP headers present:
```typescript
export function getRateLimitKey(req: Request): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("x-real-ip") ??
    "unknown"
  );
}
```
**Impact:** All requests without IP headers share a single rate limit bucket, causing unfair throttling.
**Recommendation:** Use a hash of request headers or reject requests without identifiable IP.

---

### Important Issues

🟡 **[RELIABILITY] In-memory rate limiter fails in multi-instance deployments**
`rateLimit.ts:5-6` comment acknowledges this, but it's still a risk.

🟡 **[UX] ProPaywall subscribe error handling is harsh**
`ProPaywall.tsx:28-31` uses browser alert on failure. Recommendation: inline error message.

🟡 **[RELIABILITY] No request body size limits**
All API routes accept unbounded JSON bodies. Large payloads could cause memory issues.

---

### Minor Issues

🟢 **[NIT] Webhook event handling is not idempotent** — Stripe can send duplicate events.

🟢 **[NIT] Checkout error logging exposes Stripe details** — `console.error` logs full error.

🟢 **[NIT] Success page logs verification failure** — acceptable for debugging but consider structured logger.

---

### Summary

| Category | Count |
|----------|-------|
| Critical (Security) | 2 |
| Important (Reliability/UX) | 3 |
| Minor (Nits) | 3 |

**Verdict:** Request changes — fix the critical security issues before merging.

**Priority fixes:**
1. Add server-side Pro verification in any Pro-only API route
2. Validate Stripe session ID format
3. Handle "unknown" rate limit key edge case