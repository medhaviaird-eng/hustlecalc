# HustleCalc / GrindStack — Implementation Plan

> **Version:** 1.0 | **Status:** Active | **Last Updated:** 2026-05-12

---

## Overview

**Goal:** Maintain and extend HustleCalc / GrindStack — a UK-focused financial calculator micro-SaaS.

**Architecture:** Next.js 14 (App Router) with TypeScript, Tailwind CSS, shadcn/ui. Client-side computation engine for instant results. API routes for complex calculations. Widget embed system for B2B partners.

**Current State:** MVP complete. 94 calculators, 15 active API routes, client-side tax engine, widget embeds, rate limiting, CORS, CSP security.

---

## 1. Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── uk-tax/[route]/route.ts   # 15 active routes
│   │   ├── stripe/                    # Future payment routes
│   │   └── waitlist/route.ts         # Email capture
│   ├── widget/[slug]/page.tsx        # Embeddable widgets
│   ├── embed/[slug]/page.tsx         # Alternative embed
│   └── page.tsx                      # Homepage
├── components/
│   ├── calculators/                  # 94 calculators (Uk* + general)
│   │   └── Uk[Name]Calculator.tsx
│   ├── ui/                           # Shared components
│   │   ├── ResultCard.tsx
│   │   ├── InputField.tsx
│   │   └── ...
│   └── CalculatorShell.tsx
├── lib/
│   ├── uk-tax-engine.ts              # Client-side tax computation
│   ├── uk-tax-data.ts                # Tax rates/bands/constants
│   ├── api-schemas.ts                # Zod validation schemas
│   ├── api-validation.ts
│   ├── cors.ts                       # CORS + security headers
│   ├── rateLimit.ts                  # In-memory rate limiter
│   ├── cache.ts                      # LRU TTL cache
│   └── embed.ts                      # Widget slug resolution
└── middleware.ts                     # CSP + embed validation
```

---

## 2. Active API Routes

All routes: `src/app/api/uk-tax/<name>/route.ts`

| # | Route | Purpose | Client Component |
|---|---|---|---|
| 1 | `capital-gains` | CGT on asset disposal | `UkCapitalGainsTaxCalculator` |
| 2 | `capital-gains-calculator` | CGT with annual exempt | `UkCapitalGainsCalculator` |
| 3 | `cgt-loss-carryforward` | CGT loss carryforward | `UkCapitalGainsLossCarryforwardCalculator` |
| 4 | `child-benefit` | Child benefit tax charge | `UkChildBenefitCalculator` |
| 5 | `crypto-cgt` | Crypto CGT | `UkCryptoTaxCalculator` |
| 6 | `dividend` | Dividend tax | `UkDividendTaxCalculator` |
| 7 | `inheritance` | IHT on estate | `UkInheritanceTaxCalculator` |
| 8 | `lifetime-isa` | LISA bonus/withdrawal | `UkLifetimeIsaDecisionCalculator` |
| 9 | `ni-credits` | NI credits gap | `UkNationalInsuranceCreditsCalculator` |
| 10 | `ni-gap` | NI contribution gap | `UkNationalInsuranceGapCalculator` |
| 11 | `rental-yield` | Property rental yield | `UkRentalYieldCalculator` |
| 12 | `savings` | Savings interest tax | `UkSavingsInterestTaxCalculator` |
| 13 | `stamp-duty` | SDLT/LBTT/WLT | `UkStampDutyCalculator` |
| 14 | `state-pension-age` | SPA by DOB | `UkStatePensionAgeCalculator` |
| 15 | `tax-credits` | Working & child tax credits | `UkTaxCreditChecker` |

---

## 3. Client-Side Tax Engine

**File:** `src/lib/uk-tax-engine.ts`

Source of truth for all UK tax computation. All client-side calculators use this directly.

### Key Functions

| Function | Purpose |
|---|---|
| `computeFullUkTaxBreakdown(input)` | Complete breakdown: income tax, NI, student loan, net |
| `computeIncomeTax(taxableIncome, country)` | Income tax for any UK country |
| `computeEmployeeNI(grossAnnual)` | Employee Class 1 NIC |
| `getMarginalRate(income, country)` | Marginal rate for salary decisions |
| `getPersonalAllowance(taxableIncome)` | Personal allowance with 100k taper |
| `computeTaxBands(grossAnnual, country)` | Tax band breakdown with cumulative tax |
| `computeMarriageAllowance(lowerEarner, higherEarner, country)` | Marriage allowance transfer |
| `computeStudentLoanRepayment(grossAnnual, plan)` | Student loan repayment |

### Tax Year

All calculations use **tax year 2026-27** (April 2026 – April 2027). Update `src/lib/uk-tax-data.ts` when new tax year takes effect.

### Country Support

England, Scotland, Wales, Northern Ireland — all have separate tax band logic. Scotland has its own rates and thresholds.

---

## 4. Implementation Tasks

### Task 1: Add New UK Calculator

**Files to create/modify:**
- `src/components/calculators/Uk[Name]Calculator.tsx`
- `src/app/api/uk-tax/[route]/route.ts` (if API needed)
- `src/lib/embed.ts` (add slug mapping)

**Steps:**
1. Create calculator component extending `CalculatorShell`
2. Add inputs with `InputField` components + Zod validation
3. Add `compute*` function calls to `uk-tax-engine.ts` if new logic needed
4. Add slug mapping to `embed.ts`
5. Add API route if calculation is complex (rate-limit ready)
6. Add CalculatorActions for meta tags + copy
7. Test locally at `/uk-[slug]`

**Validation:** Zod schema per input field, error messages inline.

---

### Task 2: Add New General (Non-UK) Calculator

**Files to create/modify:**
- `src/components/calculators/[Name]Calculator.tsx` (no "Uk" prefix)
- `src/lib/embed.ts` (add slug mapping)
- `src/app/[slug]/page.tsx` (create route page)

**Steps:**
1. Same as Task 1 but no API route (pure client-side)
2. No country selector (general finance)
3. Add to category listing on homepage

---

### Task 3: Update Tax Year (Annual)

**Files to modify:**
- `src/lib/uk-tax-data.ts`
- `docs/trd/TRD.md` (update tax year)

**Steps:**
1. Update all rates/bands/thresholds in `uk-tax-data.ts`
2. Update tax year constant
3. Run unit tests against known HMRC scenarios
4. Update TRD documentation
5. Commit with message: `chore: update tax year to YYYY-YY`

**Risk:** Medium. Tax calculations are critical. Test against Gov.uk tools.

---

### Task 4: Add Widget Embed for Partner

**Files to modify:**
- `src/app/widget/[slug]/page.tsx` (may already exist)

**Steps:**
1. Partner provides embedding domain
2. Add domain to `ALLOWED_EMBED_DOMAINS` env var
3. Partner adds `<iframe src="...?embed=partner.com">`
4. Verify CSP allows framing in browser dev tools

**Test:** Load widget in incognito from partner domain, verify no console errors.

---

### Task 5: Secure New API Route

**Files to modify:**
- `src/app/api/uk-tax/[new-route]/route.ts`
- `src/lib/api-schemas.ts` (add Zod schema)

**Steps:**
1. Add Zod input schema
2. Add rate limit check (100/min)
3. Add CORS headers
4. Add security headers
5. Return standard `{ headers, body }` response format
6. Add error handling (400, 429, 500)

**Validation:** Run 101 rapid requests, verify 429 on 101st.

---

### Task 6: Performance Optimization

**Areas to check:**
- Bundle size: `< 50kB` main chunk
- LCP: `< 1.5s`
- Client-side calc: `< 100ms` time to interactive

**Tools:**
```bash
# Build analysis
ANALYZE=true node scripts/build.js

# Lighthouse CI (future)
npx lighthouse https://hustlecalc.com --output=json
```

---

## 5. Deprecated / Deleted Routes

Do NOT recreate these (deleted, client-side equivalents exist):

| Deleted Route | Use Instead |
|---|---|
| `income-tax` | `computeIncomeTax()` from `uk-tax-engine.ts` |
| `marginal-rate` | `getMarginalRate()` from `uk-tax-engine.ts` |
| `marriage-allowance` | `computeMarriageAllowance()` from `uk-tax-engine.ts` |
| `personal-allowance` | `getPersonalAllowance()` from `uk-tax-engine.ts` |
| `bands` | `computeTaxBands()` from `uk-tax-engine.ts` |
| `national-insurance` | `computeEmployeeNI()` from `uk-tax-engine.ts` |
| `student-loan` | `calculateRepayment()` in `UkStudentLoanCalculator.tsx` |
| `compare`, `vat` | Unused |

---

## 6. Testing Strategy

### 6.1 Unit Tests (per tax year update)

```bash
# Test tax engine against HMRC scenarios
jest src/lib/uk-tax-engine.test.ts
```

**Coverage targets:**
- `computeFullUkTaxBreakdown` — all countries, all income levels
- `computeIncomeTax` — England, Scotland, Wales, NI
- `getMarginalRate` — boundary cases (100k taper)
- `getPersonalAllowance` — 100k+ taper cases

### 6.2 Integration Tests

```bash
# API route tests
npx playwright test tests/api/
```

**Test cases:**
- Happy path for each calculator
- Rate limit triggers at request 101
- CORS rejects non-allowlisted origins
- Invalid input returns 400

### 6.3 Manual QA

- Each calculator vs Gov.uk equivalent
- Mobile at 375px, 768px, 1440px
- Embed widget on HTTP and HTTPS partner sites

---

## 7. Deployment

### 7.1 Build Commands

```bash
# Standard build
node scripts/build.js

# Standalone output (production)
DEPLOY=true node scripts/build.js
# Output: .next/standalone/
```

### 7.2 Environment Variables (Production)

```env
CORS_ALLOWED_ORIGINS=grindstack.io,hustlecalc.com
ALLOWED_EMBED_DOMAINS=partner-site.com,widget-site.io
DEPLOY=true
```

### 7.3 Hosting Targets

| Platform | Method |
|---|---|
| Local standalone | `node .next/standalone/.next/server/app.js` |
| Vercel | Standard Next.js deployment |
| Railway/Render | Standalone Docker |

---

## 8. Future Phases

### Phase 2 — B2B / Embedding (In Progress)
- [x] Widget embed via `/widget/[slug]`
- [x] Embed domain allowlisting
- [x] `ALLOWED_EMBED_DOMAINS` configuration
- [x] `CORS_ALLOWED_ORIGINS` for partner API calls
- [ ] Partner dashboard
- [ ] White-labelling

### Phase 3 — Auth / Personalization (Future)
- [ ] User accounts (save scenarios)
- [ ] Historical calculations
- [ ] Personal tax dashboard
- [ ] Auto-updates when tax bands change

### Phase 4 — Distribution (Future)
- [ ] SEO-optimised calculator pages
- [ ] Organic search traffic
- [ ] Content marketing (tax guides)
- [ ] Referral program

---

## 9. Open Questions

| # | Question | Status |
|---|---|---|
| 1 | Tax year update process — who approves? Automated PR? | Open |
| 2 | Scotland devolution — band change SLA? | Open |
| 3 | B2B API — appetite for `/api/calculate` with API key? | Open |
| 4 | Monetization timing — when introduce Pro tier? | Open |
