# MED-233: Code Architecture Review — Feature Pipeline
**Date:** 2026-05-11
**Reviewed by:** CTO

---

## Executive Summary

The HustleCalc codebase is well-structured for a calculator-heavy SaaS. Key strengths: clear separation between UI and business logic, reusable shell components, and established patterns for UK tax calculations. However, there are several architectural concerns that should be addressed before scaling the feature pipeline.

---

## Strengths

### 1. Clean Separation of Concerns
- **`/lib/uk-tax-engine.ts`** — Core calculation logic is separated from UI
- **`/lib/uk-tax-data.ts`** — Tax rates and constants centralized
- **API routes** (`/api/uk-tax/`) — Server-side calculations with CORS/security headers
- **Client components** — Only rendering logic lives in `src/components/calculators/`

### 2. Reusable Shell Pattern
`CalculatorShell` provides consistent two-column layout, animation delays, and Plausible analytics tracking. All UK calculators use it. This is a good pattern to continue.

### 3. Server-Side Validation & Rate Limiting
- Middleware enforces CSP headers, frame-ancestor restrictions
- `/lib/rateLimit.ts` protects API endpoints
- CORS configured per-route

### 4. JSON-LD Schema Markup (MED-74)
Calculator pages have structured data for SEO. Good foundation for rich results.

### 5. TypeScript Strict Mode
Consistent type definitions across calculators.

---

## Concerns & Recommendations

### 1. Pro Tier Persistence (High Priority)

**Current:** Pro status stored in `localStorage.getItem('hustlecalc_pro')`.

**Problem:** LocalStorage is not secure or persistent across devices. Users can bypass paywall by clearing storage.

**Recommendation:**
```typescript
// Future: server-side session or database
interface UserSubscription {
  userId: string;
  tier: 'free' | 'pro';
  stripeCustomerId: string;
  activeUntil: Date;
}
```

**Action:** Create backend table or use Stripe metadata + webhook to validate pro status server-side.

---

### 2. Calculator Components Too Large

**Current:** Single-file calculators (e.g., `UkIncomeTaxCalculator.tsx` — 305 lines) contain state management, API calls, and rendering.

**Recommendation:** Split into smaller units:
```
UkIncomeTaxCalculator/
  index.tsx           # Shell only
  hooks/
    useIncomeTaxCalculation.ts
  components/
    TaxInputs.tsx
    TaxResults.tsx
    TaxBandsChart.tsx
  types.ts
```

**Why:** Easier to test, review, and reuse. Current size makes parallel development difficult.

---

### 3. API Route Duplication

**Current:** Each calculator has its own API route (e.g., `income-tax/route.ts`, `national-insurance/route.ts`). Calculation logic often duplicated between client and server.

**Example:** `UkIncomeTaxCalculator.tsx` has `computeTax()` function (client) AND `/api/uk-tax/income-tax/route.ts` (server). Both compute the same thing.

**Recommendation:** Create unified calculation service:
```typescript
// src/lib/calculations/income-tax.ts
export async function calculateIncomeTax(params: TaxParams): Promise<TaxResult> {
  // Single implementation, used by both client (via API) and server
}
```

---

### 4. No Shared Types Package

**Current:** Types defined inline or in `global.d.ts`. Inconsistent across calculators.

**Recommendation:** Create typed schemas:
```typescript
// src/schemas/calculator.ts
export interface TaxCalculatorInput {
  grossAnnual: number;
  country: Country;
  pensionContribution?: number;
}
```

---

### 5. UK Tax Data Update Process

**Current:** `uk-tax-data.ts` is a large static file. Updates require code changes.

**Recommendation:** Consider external data source for tax rates (API or JSON file) to allow non-dev updates. Could use government APIs or annual data refresh process.

---

### 6. Missing Test Coverage

**Current:** No comprehensive test suite. Calculator logic exists without unit tests.

**Recommendation:** Add Jest tests for:
- `uk-tax-engine.ts` — core calculation functions
- API routes — request/response validation
- Utility functions in `/lib/utils.ts`

---

### 7. Embed/Widget Architecture

**Current:** `/widget/[slug]` and `/embed/[slug]` exist but may have overlap.

**Recommendation:** Consolidate to single embeddable pattern if possible, or document which is for what.

---

## Recommended Feature Pipeline Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    HustleCalc Architecture              │
├─────────────────────────────────────────────────────────┤
│  Pages Layer (Next.js App Router)                      │
│  ├── /tools/[category]/[slug] — Calculator pages        │
│  ├── /guides — Educational content                    │
│  └── /pricing — Pricing page with Stripe checkout      │
├─────────────────────────────────────────────────────────┤
│  Components Layer                                       │
│  ├── CalculatorShell (layout + analytics)             │
│  ├── CalculatorInput (validated inputs)                │
│  ├── ResultCard, Charts, ProPaywall                    │
│  └── Individual calculator components                  │
├─────────────────────────────────────────────────────────┤
│  Services Layer (NEW)                                  │
│  ├── calculations/ — Unified tax/financial calcs        │
│  ├── stripe/ — Checkout, webhooks, subscription mgmt   │
│  └── analytics/ — Plausible + custom events            │
├─────────────────────────────────────────────────────────┤
│  Data Layer (NEW)                                      │
│  ├── User subscriptions (Stripe metadata + webhook)   │
│  ├── Calculator history (user-scoped)                  │
│  └── Tax rate data (external source)                   │
├─────────────────────────────────────────────────────────┤
│  API Layer                                             │
│  ├── /api/uk-tax/* — Tax calculations                  │
│  ├── /api/stripe/* — Payment processing                │
│  └── /api/users/* — User/subscription management (NEW)  │
└─────────────────────────────────────────────────────────┘
```

---

## Immediate Actions (Before Feature Pipeline)

1. **High** — Implement server-side pro validation via Stripe webhooks
2. **High** — Split large calculator components into sub-directories
3. **Medium** — Add Jest unit tests for `uk-tax-engine.ts`
4. **Medium** — Create shared type schemas
5. **Low** — Document embed/widget distinction

---

## Files Reviewed

- `src/components/CalculatorShell.tsx`
- `src/components/ProPaywall.tsx`
- `src/lib/uk-tax-engine.ts`
- `src/lib/uk-tax-data.ts`
- `src/lib/stripe.ts`
- `src/lib/analytics.ts`
- `src/middleware.ts`
- `src/components/calculators/UkIncomeTaxCalculator.tsx`
- `src/app/api/uk-tax/` (all routes)
- `src/types/global.d.ts`