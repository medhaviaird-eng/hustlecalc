# HustleCalc / GrindStack

UK-focused financial calculator micro-SaaS. Next.js 14 with App Router.

## Project Structure

```
src/
  app/api/uk-tax/     # 15 active UK tax API routes
  components/
    calculators/      # 66 calculators (Uk* = UK-specific)
    ui/              # Shared UI components
  lib/
    uk-tax-engine.ts # Client-side tax computation (source of truth)
    uk-tax-data.ts   # Tax rates, bands, constants
    api-schemas.ts   # Zod schemas for API validation
    api-validation.ts
    cors.ts          # CORS headers + security headers
    rateLimit.ts     # In-memory rate limiter
    cache.ts         # In-memory TTL cache with LRU eviction
middleware.ts        # CSP, security headers, embed domain validation (PROJECT ROOT!)
scripts/
  build.js          # Node build script (standalone output)
  build.sh          # Shell wrapper for CI
```

## Key Rules

- **Middleware Location**: Next.js 14 requires `middleware.ts` at PROJECT ROOT, not `src/middleware.ts`
- **All UK tax rates/constants**: Define in `uk-tax-data.ts` — components and API routes import from there. Never hardcode financial constants in calculators or routes.
- **Never fetch from `/api/uk-tax/*` AND compute client-side simultaneously** — pick one. Use the client-side engine (`uk-tax-engine.ts`) where it covers the calculation.
- **`computeFullUkTaxBreakdown()`** — main client-side tax function; handles income tax, NI, student loan for all UK countries.
- **`computeTaxBands()`** — tax band breakdown with cumulative tax; used by `TaxBandsChart`.
- **`getMarginalRate()`** — marginal rate for salary sacrifice, bonus calculations.
- **`TaxBandEntry`** — shared interface exported from `uk-tax-engine.ts`; do not redefine locally.
- **Syncing badges** — only on calculators using genuinely complex API routes (CGT, inheritance, NI projections, etc.). Pure client-side calculators have no badge.
- **Rate limiting** — 100 req/min per IP/UA on all routes. Requires `TRUSTED_PROXY=true` when behind a reverse proxy to prevent IP spoofing.
- **Embed domains** — must be allowlisted in `ALLOWED_EMBED_DOMAINS` env var (comma-separated).

## API Routes (15 active)

All routes live in `src/app/api/uk-tax/<name>/route.ts`.

| Route | Purpose | Client |
|---|---|---|
| capital-gains | CGT on asset disposal | UkCapitalGainsTaxCalculator |
| capital-gains-calculator | CGT with annual exempt amount | UkCapitalGainsCalculator |
| cgt-loss-carryforward | CGT loss carryforward projection | UkCapitalGainsLossCarryforwardCalculator |
| child-benefit | Child benefit tax charge | UkChildBenefitCalculator |
| crypto-cgt | Crypto asset CGT | UkCryptoTaxCalculator |
| dividend | Dividend tax on distribution | UkDividendTaxCalculator |
| inheritance | IHT on estate | UkInheritanceTaxCalculator |
| lifetime-isa | LISA bonus/withdrawal calc | UkLifetimeIsaDecisionCalculator |
| ni-credits | NI credits gap analysis | UkNationalInsuranceCreditsCalculator |
| ni-gap | NI contribution gap + fill cost | UkNationalInsuranceGapCalculator |
| rental-yield | Property rental yield | UkRentalYieldCalculator |
| savings | Savings interest tax | UkSavingsInterestTaxCalculator |
| stamp-duty | SDLT / LBTT / WLT | UkStampDutyCalculator |
| state-pension-age | SPA by DOB | UkStatePensionAgeCalculator |
| tax-credits | Working & child tax credits | UkTaxCreditChecker |

## Deprecated/Orphaned Routes (DO NOT USE)

These routes have been deleted — do not recreate them:
- `income-tax` — use `computeIncomeTax()` from `uk-tax-engine.ts`
- `marginal-rate` — use `getMarginalRate()` from `uk-tax-engine.ts`
- `marriage-allowance` — use `computeMarriageAllowance()` from `uk-tax-engine.ts`
- `personal-allowance` — use `getPersonalAllowance()` from `uk-tax-engine.ts`
- `bands` — use `computeTaxBands()` from `uk-tax-engine.ts`
- `national-insurance` — use `computeEmployeeNI()` from `uk-tax-engine.ts`
- `student-loan` — use `calculateRepayment()` in `UkStudentLoanCalculator.tsx` (client-side)
- `compare`, `vat` — unused

## Environment Variables

```env
CORS_ALLOWED_ORIGINS=       # Comma-separated allowed origins for partner sites (required for cross-origin API access)
ALLOWED_EMBED_DOMAINS=     # Comma-separated domains allowed to embed widgets
TRUSTED_PROXY=true         # Set when behind a reverse proxy to prevent IP spoofing of rate limit keys
DEPLOY=true                # Set for standalone output
```

## Build

```bash
node scripts/build.js          # Standard build
DEPLOY=true node scripts/build.js  # Standalone output at .next/standalone/
```
