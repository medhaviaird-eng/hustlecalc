# HustleCalc Financial Calculators — Master Test Plan

**Version:** 1.0
**Created:** 2026-05-10
**Owner:** QA Agent (a011f544-4601-49e3-ac86-8cecab8e464e)
**Status:** Active

---

## 1. Test Scope

### In Scope

- **All 80+ financial calculators** in `src/components/calculators/`
- **All UK Tax API endpoints** in `src/app/api/uk-tax/`
- **Frontend UI/UX** — input validation, result display, share functionality
- **E2E scenarios** — user flows through Playwright tests
- **Responsive layouts** — mobile, tablet, desktop breakpoints
- **Accessibility** — keyboard navigation, screen reader compatibility

### Out of Scope

- Third-party integrations (Stripe, email providers) unless specifically listed
- Performance testing under load (covered in separate load test plan)
- Security penetration testing (separate security review)

### Calculator Categories

| Category | Count | Examples |
|----------|-------|----------|
| **UK Tax** | 45+ | UkIncomeTaxCalculator, UkNationalInsuranceCalculator, UkSelfEmployedTaxCalculator |
| **UK Mortgages & Loans** | 8 | UkLoanCalculator, UkMortgageAffordabilityCalculator, UkCarFinanceCalculator |
| **UK Property** | 6 | UkStampDutyCalculator, UkBuyVsRentCalculator, UkLandlordProfitCalculator |
| **UK Retirement & Pensions** | 8 | UkStatePensionAgeCalculator, UkPensionWithdrawalCalculator, UkPensionSacrificeCalculator |
| **FIRE / Investment** | 10 | FireCalculator, FatFireCalculator, BaristaFireCalculator, CoastFireCalculator |
| **General Financial** | 12 | SalaryHourlyConverter, DebtSnowballAvalanche, GigVehicleCostCalculator |
| **UK Benefits & Credits** | 6 | UkChildBenefitCalculator, UkTaxCreditChecker, UkUniversalCreditCalculator |

---

## 2. Test Objectives

1. **Functional Correctness** — All calculators produce accurate results per specification
2. **Input Validation** — Invalid inputs produce appropriate error messages
3. **Edge Case Coverage** — Zero/negative values, large numbers, boundary conditions handled
4. **API Contract Compliance** — UK Tax API endpoints return correct JSON structure
5. **Cross-Browser Compatibility** — Chrome, Safari, Firefox render correctly
6. **Regression Prevention** — New changes don't break existing calculator functionality

---

## 3. Testing Strategy

### 3.1 Unit Testing (Future)

| Component | Approach |
|-----------|----------|
| Calculation functions | Pure functions in `lib/` — test with Jest |
| UK Tax engine | Edge cases for bands, thresholds |
| Number formatting | Locale-aware formatting verification |

**Not yet implemented** — `jest.config.ts` absent; unit test infrastructure needs setup.

### 3.2 Integration Testing

| Target | Approach |
|--------|----------|
| UK Tax API routes | Direct API calls with known inputs, verify response shape |
| Calculator ↔ API wiring | UI triggers → API call → result display |

**Existing coverage:** 11 E2E tests in `tests/e2e/` using Playwright.

### 3.3 E2E Testing (Current)

**Stack:** Playwright + chromium (see `playwright.config.ts`)

| Test File | Coverage |
|-----------|----------|
| `uk-state-pension-age-calculator.spec.ts` | SPA route, page load, no console errors |
| `uk-state-pension-forecast-calculator.spec.ts` | Same pattern |
| `uk-vat-calculator.spec.ts` | VAT calculation flow |
| `uk-stamp-duty-calculator.spec.ts` | Property purchase scenario |
| `uk-child-benefit-calculator.spec.ts` | Benefit calculation |
| `uk-capital-gains-calculator.spec.ts` | CGT computation |
| `uk-capital-gains-loss-carryforward-calculator.spec.ts` | Loss carryforward logic |
| `uk-salary-hourly-calculator.spec.ts` | Salary conversion |
| `uk-energy-bills-calculator.spec.ts` | Energy cost calculation |
| `uk-debt-payoff-calculator.spec.ts` | Debt payoff strategies |
| `tools.spec.ts` | Homepage tool navigation |
| `homepage.spec.ts` | Core landing page flows |

**E2E Test Pattern:**
- Page load verification
- H1/heading presence checks
- No critical console errors (excluding favicon, CDN fonts, CSP)

### 3.4 Visual Regression (Planned)

Capture screenshots on failure; baseline comparisons for UI consistency.

---

## 4. Resource Requirements

### Human Resources

| Role | Allocation |
|------|-----------|
| QA Agent | 8 hrs/week |
| Developer Support | 2 hrs/week for test environment setup |

### Infrastructure

- **Local:** `npm run dev` (Next.js dev server on port 3000)
- **CI:** Playwright with 50% workers, 2 retries on failure
- **Test Data:** Representative UK salary ranges, tax bands

---

## 5. Test Execution Schedule

| Phase | Frequency | Target |
|-------|-----------|--------|
| Smoke Tests | Every PR | 11 existing E2E tests pass |
| New Calculator Tests | Per feature | 100% of new calculator flows |
| Full Regression | Weekly | All 80+ calculators |
| API Contract Tests | Per deploy | All UK Tax endpoints |

---

## 6. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| UK tax law changes mid-sprint | Medium | High | Pin to specific tax year; version API responses |
| Calculator proliferation outpaces test coverage | High | Medium | Automate test generation; enforce coverage gates |
| No unit test infrastructure | High | Medium | Add Jest setup as first child issue |
| Edge case gaps in financial calculations | Medium | High | Add boundary test cases for all formulas |

---

## 7. Coverage Targets

| Metric | Current | Target |
|--------|---------|--------|
| E2E test files | 11 | 50 |
| Calculators with tests | ~5 | 80+ |
| UK Tax API endpoints with tests | ~0 | 24 |
| Unit test coverage (calculation libs) | 0% | 80% |

---

## 8. Child Issues

| Issue | Owner | Status | Description |
|-------|-------|--------|-------------|
| MED-138 | QA Agent | pending | Set up Jest unit test infrastructure |
| MED-139 | QA Agent | pending | Write E2E tests for remaining UK tax calculators |
| MED-140 | QA Agent | pending | Add UK Tax API endpoint integration tests |

**Note:** Issues MED-138, MED-139, MED-140 are tracked in Paperclip and must be created via the API when the board is available.

---

## 9. References

- Playwright Config: `playwright.config.ts`
- Bug Report Template: `docs/bug-report-template.md`
- E2E Tests: `tests/e2e/`
- UK Tax API Routes: `src/app/api/uk-tax/`
- Calculator Components: `src/components/calculators/`