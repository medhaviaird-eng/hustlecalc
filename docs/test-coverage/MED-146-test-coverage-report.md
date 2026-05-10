# Test Coverage Analysis Report

**Report Date:** 2026-05-10
**Issue Reference:** MED-146
**Author:** QA Agent

---

## Executive Summary

The HustleCalc codebase contains **64,108 lines of code** across 288 TypeScript files. Current test coverage is heavily skewed toward E2E testing with significant gaps in unit and integration testing for critical business logic.

| Test Type | Coverage | Status |
|-----------|----------|--------|
| E2E (Playwright) | ~1,139 lines of test code | Moderate |
| Unit Tests | 0 files | **CRITICAL GAP** |
| Integration Tests | 0 files | **CRITICAL GAP** |
| API Tests | 0 files | **CRITICAL GAP** |
| Component Tests | 0 files | **CRITICAL GAP** |

---

## Current Test Inventory

### E2E Tests (15 files, 1,139 total lines)

| Test File | Lines | Coverage |
|-----------|-------|----------|
| `performance.spec.ts` | 459 | Homepage, tools pages, 6 calculators |
| `smoke.spec.ts` | 127 | General smoke tests |
| `homepage.spec.ts` | 43 | Homepage loading, navigation |
| `tools.spec.ts` | 30 | Tools page navigation |
| UK Calculator specs (8 files) | 384 | 8 UK calculators |

**UK Calculators Covered by E2E:**
- `uk-vat-calculator.spec.ts`
- `uk-stamp-duty-calculator.spec.ts`
- `uk-child-benefit-calculator.spec.ts`
- `uk-capital-gains-calculator.spec.ts`
- `uk-capital-gains-loss-carryforward-calculator.spec.ts`
- `uk-salary-hourly-calculator.spec.ts`
- `uk-state-pension-age-calculator.spec.ts`
- `uk-state-pension-forecast-calculator.spec.ts`
- `uk-debt-payoff-calculator.spec.ts`
- `uk-energy-bills-calculator.spec.ts`

---

## Coverage Gaps Analysis

### 1. Unit Test Coverage Gap (CRITICAL)

**Gap Level:** Critical

**Missing Test Coverage:**

#### A. `src/lib/validation.ts` (38 lines)
- `clampNumber()` — edge cases for NaN, Infinity, min/max ordering
- `parseNumber()` — string parsing, default value behavior
- `validateAge()` — boundary values (0, 120, negative)
- `validateCurrency()` — Infinity handling, negative values
- `validatePercentage()` — edge values (0, 100, >100)
- `validatePositiveNumber()` — zero, negative, overflow

#### B. `src/lib/numberFormat.ts` (91 lines)
- `formatCurrency()` — all decimal settings, negative values
- `formatNumber()` — decimal precision handling
- `formatCompact()` — large number handling
- `formatPercent()` — decimal precision
- `formatYears()` — fractional years, edge cases
- `parseFormattedNumber()` — currency symbols, commas, edge cases
- `formatInputCurrency()` — auto-formatting logic, decimal handling

#### C. `src/lib/investment-rules.ts` (182 lines)
- `classifyRiskProfile()` — all 7 classification paths
- `getSavingsRateSignal()` — all 4 signal levels
- `getPortfolioRecommendation()` — all 5 profiles
- `projectPortfolio()` — compounding logic, edge cases
- `comparePortfolioOptions()` — multi-scenario comparison
- `getMarketSignal()` — JSON data access
- `getAffiliateLink()` — URL validation, platform mapping
- `getAccountPriority()` — array return

#### D. `src/lib/schemas.ts` (135 lines)
- `escapeHtml()` — all HTML entity mappings
- `generateFAQSchema()` — XSS prevention, schema structure
- `generateSoftwareAppSchema()` — field mapping, defaults
- `generateBreadcrumbSchema()` — URL validation, XSS prevention
- `generateArticleSchema()` — date handling, defaults

#### E. `src/lib/sharing.ts` (163 lines)
- `encodeInputs()` — primitive type filtering, truncation
- `decodeInputs()` — key validation, number parsing, XSS prevention
- `buildShareUrl()` — protocol validation
- `copyToClipboard()` — fallback behavior
- `getShareText()` — formatting
- `saveElementAsImage()` — error handling, canvas API

#### F. `src/lib/analytics.ts` (31 lines)
- `trackEvent()` — window/plausible undefined handling
- `trackCalculator()`, `trackProConversion()`, etc.

#### G. `src/lib/rateLimit.ts` (63 lines)
- Token bucket algorithm correctness
- Window expiry handling
- Multi-instance coordination

#### H. `src/lib/cors.ts` (61 lines)
- CORS header generation
- Preflight request handling

---

### 2. API Route Coverage Gap (CRITICAL)

**Gap Level:** Critical

**API Routes (31 total):**

| Endpoint | Purpose | Test Status |
|----------|---------|-------------|
| `/api/uk-tax/income-tax` | Income tax calculation | None |
| `/api/uk-tax/national-insurance` | NI calculation | None |
| `/api/uk-tax/capital-gains` | CGT calculation | None |
| `/api/uk-tax/vat` | VAT calculation | None |
| `/api/uk-tax/stamp-duty` | Stamp duty | None |
| `/api/uk-tax/bands` | Tax band info | None |
| `/api/uk-tax/personal-allowance` | PA calculation | None |
| `/api/uk-tax/marriage-allowance` | Marriage allowance | None |
| `/api/uk-tax/student-loan` | Student loan | None |
| `/api/uk-tax/marginal-rate` | Marginal rate | None |
| `/api/uk-tax/savings` | Savings tax | None |
| `/api/uk-tax/lifetime-isa` | LISA | None |
| `/api/uk-tax/ni-gap` | NI gap | None |
| `/api/uk-tax/dividend` | Dividend tax | None |
| `/api/uk-tax/inheritance` | Inheritance tax | None |
| `/api/uk-tax/crypto-cgt` | Crypto CGT | None |
| `/api/uk-tax/capital-gains-calculator` | CGT calc | None |
| `/api/waitlist` | Waitlist signup | None |
| Root `/api/uk-tax` | Batch endpoint | None |

**Missing Coverage:**
- Happy path validation for each endpoint
- Rate limiting behavior
- CORS preflight handling
- Error responses (400, 429, 500)
- Input validation edge cases
- Country parameter variations (England, Scotland, Wales, NI)

---

### 3. Tax Engine Coverage Gap (HIGH)

**Gap Level:** High

**File:** `src/lib/uk-tax-engine.ts` (380 lines)

This is the most complex business logic file with zero unit test coverage.

| Function | Lines | Test Status |
|----------|-------|-------------|
| `getPersonalAllowance()` | 6 | **None** |
| `computeIncomeTax()` | 26 | **None** |
| `computeScottishTax()` | 35 | **None** |
| `computeEmployeeNI()` | 7 | **None** |
| `computeEmployerNI()` | 2 | **None** |
| `computeStudentLoanRepayment()` | 5 | **None** |
| `computeFullUkTaxBreakdown()` | 45 | **None** |
| `formatGBP()`, `formatGBP2()` | 16 | **None** |
| `getMarginalRate()` | 18 | **None** |
| `getIncomeTaxBands()` | 49 | **None** |
| `getNIBands()` | 11 | **None** |
| `getTaperedPensionAllowance()` | 7 | **None** |
| `computeMarriageAllowance()` | 53 | **None** |

**Critical Tax Scenarios Not Tested:**
- Personal allowance taper (income > £100k)
- Scottish vs England tax band differences
- NI primary/secondary thresholds
- Student loan plan variations
- Marriage allowance eligibility (England vs Scotland thresholds differ)
- Pension taper for high earners
- Non-finite input handling (NaN, Infinity, negative)

---

### 4. UI Component Coverage Gap (HIGH)

**Gap Level:** High

**Missing Component Tests:**
- Form input validation components
- Result display components
- Currency/percentage input formatting
- Interactive calculator components
- State management (React hooks)
- Client-side calculation accuracy

---

### 5. E2E Coverage Gap (MEDIUM)

**E2E Test Status:** 12 of 88 calculators have E2E coverage (14%)

| Category | Total Calculators | Covered |
|----------|-------------------|---------|
| UK Calculators | 70 | 9 (13%) |
| US/General Calculators | 31 | 3 (10%) |

**E2E Tests Cover:**
- Page loading
- No console errors
- Basic navigation
- Performance benchmarks

**E2E Tests Do NOT Cover:**
- Calculator input validation
- Result accuracy verification
- Edge case calculations
- Error states
- Accessibility (beyond basic)

---

## Coverage Metrics Summary

| Metric | Value | Target | Gap |
|--------|-------|--------|-----|
| Unit test files | 0 | 20 | -20 |
| Lines of unit tests | 0 | 2,000 | -2,000 |
| Lib files tested | 0/12 | 12 | -12 |
| API routes tested | 0/31 | 31 | -31 |
| E2E calculator coverage | 12/88 | 50 | -38 |
| Tax engine coverage | 0% | 90% | -90% |

---

## Recommendations

### Priority 1: Critical (Immediate Action)

#### 1. Add Unit Tests for `uk-tax-engine.ts`

This is the highest-value test to add due to complex tax logic and potential for incorrect calculations affecting all UK calculators.

**Test file:** `src/lib/uk-tax-engine.test.ts`

**Coverage needed:**
- `computeIncomeTax()` — English rates, band boundaries
- `computeScottishTax()` — 5-band Scottish system
- `getPersonalAllowance()` — taper logic
- `computeEmployeeNI()` — threshold handling
- `computeFullUkTaxBreakdown()` — end-to-end calculation
- `computeMarriageAllowance()` — country-specific thresholds
- Edge cases: NaN, Infinity, negative values, zero income

**Priority:** HIGHEST — incorrect tax calculations have financial implications

#### 2. Add Unit Tests for `validation.ts`

Critical input validation logic with no test coverage.

**Test file:** `src/lib/validation.test.ts`

**Coverage needed:**
- `clampNumber()` — all edge cases
- `validateCurrency()` — Infinity handling (mentioned in code comments as intentional)
- `validateAge()` — boundary values

#### 3. Add Unit Tests for `numberFormat.ts`

Currency/number formatting has complex logic with no tests.

**Test file:** `src/lib/numberFormat.test.ts`

---

### Priority 2: High

#### 4. Add API Integration Tests

**Test file:** `tests/api/uk-tax.spec.ts`

**Coverage:**
- GET/POST for each endpoint
- Rate limiting behavior
- CORS headers
- Input validation errors
- Country parameter variations

#### 5. Add E2E Tests for Remaining UK Calculators

Focus on calculators with complex calculations:
- Income tax calculator
- Stamp duty calculator (variable rates)
- National insurance calculator

---

### Priority 3: Medium

#### 6. Add E2E Calculator Accuracy Tests

Current E2E tests only verify page loading. Add tests that:
- Input known values
- Verify calculated outputs match expected results
- Test boundary conditions

#### 7. Add Schema Generation Tests

`src/lib/schemas.ts` — XSS prevention logic critical for security.

---

### Priority 4: Low (Future)

- Component tests for UI components
- Accessibility tests (axe-core integration)
- Visual regression tests
- Bundle size monitoring

---

## Testing Strategy

### Recommended Test Pyramid

```
       ┌─────────────┐
       │   E2E (20)  │  ← Critical user flows, calculator accuracy
      ├─────────────┤
     │  Integration │  ← API routes, component integration
    │    (50)       │
   ├───────────────┤
  │   Unit (100)   │  ← All lib functions, calculation logic
  │                │
 └────────────────┘
```

### Suggested Test Files to Create

1. `src/lib/uk-tax-engine.test.ts` (HIGH)
2. `src/lib/validation.test.ts` (HIGH)
3. `src/lib/numberFormat.test.ts` (HIGH)
4. `src/lib/investment-rules.test.ts` (MEDIUM)
5. `src/lib/sharing.test.ts` (MEDIUM)
6. `src/lib/schemas.test.ts` (MEDIUM)
7. `tests/api/uk-tax.spec.ts` (MEDIUM)
8. `src/lib/rateLimit.test.ts` (LOW)
9. E2E accuracy tests for 10 calculators

---

## Implementation Effort

| Task | Effort | Value | Priority |
|------|--------|-------|----------|
| uk-tax-engine tests | 8 hours | Critical | P1 |
| validation tests | 3 hours | Critical | P1 |
| numberFormat tests | 3 hours | High | P1 |
| API integration tests | 6 hours | High | P2 |
| investment-rules tests | 4 hours | Medium | P2 |
| E2E accuracy tests | 8 hours | Medium | P2 |
| sharing tests | 2 hours | Medium | P3 |
| schemas tests | 2 hours | Medium | P3 |

**Total Estimated:** ~36 hours

---

## Appendix: Files Requiring Unit Tests

| File | Lines | Complexity | Test Priority |
|------|-------|------------|---------------|
| uk-tax-engine.ts | 380 | High | P1 |
| uk-tax-data.ts | 295 | Medium | N/A (data) |
| validation.ts | 38 | Low | P1 |
| numberFormat.ts | 91 | Medium | P1 |
| investment-rules.ts | 182 | Medium | P2 |
| schemas.ts | 135 | Low | P3 |
| sharing.ts | 163 | Medium | P2 |
| rateLimit.ts | 63 | Medium | P4 |
| cors.ts | 61 | Low | P4 |
| analytics.ts | 31 | Low | P4 |
| embed.ts | 234 | Medium | P4 |
| stripe.ts | 9 | Low | P4 |
| utils.ts | 6 | Low | P4 |
| calcHistory.ts | 58 | Low | P4 |