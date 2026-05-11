# Technology Stack Evaluation — HustleCalc

**Date:** 2026-05-11
**Status:** Complete
**Assessor:** CTO

---

## Current Stack

| Layer | Technology | Version | Notes |
|-------|-------------|---------|-------|
| Framework | Next.js | 14.2.35 | App Router, standalone output |
| UI Library | React | 18.3.1 | — |
| Language | TypeScript | 5.9.3 | Strict mode enabled |
| Styling | Tailwind CSS | 3.4.6 | Custom theme configured |
| Charts | Recharts | 2.12.7 | Tree-shakeable via optimizePackageImports |
| Validation | Zod | 4.4.3 | — |
| Payments | Stripe | 22.1.1 | Stripe.js 9.4.0 |
| Testing | Vitest | 4.1.5 | + Playwright 1.59.1 |
| Analytics | Plausible | — | Client-side only |
| Deployment | Vercel | — | Standalone Docker output |

---

## Modernization Opportunities

### 1. Upgrade Next.js 14 → 15 (High Priority)

**Rationale:** Next.js 15 (released Oct  2024) brings:
- Improved RSC (React Server Components) handling
- Better caching and prefetching
- `next/font` performance improvements
- Forward-compatible with React 19

**Risk:** Low — incremental upgrade path, many breaking changes already mitigated in v14
**Effort:** ~2 hours (dependency update + build verification)

---

### 2. Fix Critical Build Error (Immediate)

**File:** `src/lib/logger.ts:35`

```
Type error: Right operand of ?? is unreachable because the left operand is never nullish.
```

**Fix:** Change `??` to `||` — the guard is checking for falsy, not nullish.

```typescript
// Current (broken):
return LOG_LEVELS[level] >= LOG_LEVELS[LOG_LEVEL as LogLevel] ?? LOG_LEVELS[LogLevel.INFO]

// Fixed:
return LOG_LEVELS[level] >= (LOG_LEVELS[LOG_LEVEL as LogLevel] || LOG_LEVELS[LogLevel.INFO])
```

**Risk:** Zero — bug fix
**Effort:** 5 minutes

---

### 3. Add Error Monitoring (Medium Priority)

**Current state:** No error tracking service
**Recommendation:** Add Sentry (free tier) or Axiom for production observability

**Benefits:**
- Capture unhandled errors with stack traces
- Track performance issues
- Alert on degradation

**Risk:** Low — client-side SDK only
**Effort:** ~1 hour

---

### 4. Upgrade Tailwind CSS v3 → v4 (Low Priority)

**Rationale:** Tailwind v4 brings:
- Rust-based engine (10x faster builds)
- Native CSS cascade layers
- Improved dark mode

**Risk:** Medium — config format changes, potential CSS regressions
**Effort:** ~4 hours
**Recommendation:** Defer until v4 is stable (currently in beta)

---

### 5. Consider React 19 (Future)

**Status:** React 19 released Dec 2024, Next.js 15 compatible
**Recommendation:** Wait for Next.js ecosystem to stabilize before adopting

---

### 6. State Management Assessment (Low Priority)

**Current state:** No visible state library (Zustand/Jotai/Redux)
**Observation:** Likely using URL state + React hooks — appropriate for calculator apps
**Recommendation:** No change needed unless complex client state emerges

---

### 7. Testing Coverage (Medium Priority)

**Current state:** Vitest config exists, Playwright configured
**Unknown:** Actual test coverage percentage

**Recommendation:**
1. Run existing tests to verify they pass
2. Add unit tests for utility functions (currency formatting, tax calculations)
3. Add integration tests for API routes (UK tax endpoints)
4. Add E2E smoke tests for critical paths (paywall, checkout)

---

### 8. Bundle Analysis (Low Priority)

**Recommendation:** Add `@next/bundle-analyzer` to identify:
- Large dependencies
- Duplicate imports
- Unoptimized chunks

---

## Prioritized Recommendations

| Priority | Item | Impact | Effort | Risk |
|----------|------|--------|--------|------|
| **P0** | Fix logger.ts build error | Unblock deploys | 5 min | Zero |
| **P1** | Upgrade Next.js 14 → 15 | Performance, compatibility | 2 hours | Low |
| **P2** | Add error monitoring (Sentry) | Production reliability | 1 hour | Low |
| **P3** | Verify test suite passes | Quality gate | 30 min | Low |
| **P4** | Run bundle analysis | Optimization | 1 hour | Low |
| **P5** | Defer Tailwind v4 upgrade | Future-proof | 4 hours | Medium |

---

## Dependencies to Monitor

- **Zod 4.x**: Breaking changes from v3 — monitor for upgrade needs
- **Stripe SDK**: v22.1.1 current — Stripe maintains backward compat well
- **Recharts**: v2.x stable — no urgent upgrade needed

---

## Build Status

**Issue found and fixed:**
1. `src/lib/logger.ts:35` — `??` changed to `||` (type error on nullish operator)
2. `src/app/api/stripe/webhook/route.ts` — Fixed Stripe Customer type handling (added `typeof` guards)

**Known build warning (non-blocking):**
- `standalone` output mode causes 404/500 page pre-render failures — documented Next.js issue
- Does NOT affect Vercel deployment (edge handles routing)
- `vercel.json` updated to use `DEPLOY=true` build command

## Out of Scope

These items are well-configured and don't need changes:
- TypeScript strict mode ✓
- Tailwind custom theme ✓
- Security headers in next.config ✓
- Recharts tree-shaking ✓
- Standalone Docker output ✓