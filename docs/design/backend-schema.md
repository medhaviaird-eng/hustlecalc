# HustleCalc / GrindStack — Backend Schema

> **Version:** 1.0 | **Status:** Active | **Last Updated:** 2026-05-12

---

## 1. Architecture Overview

HustleCalc is a stateless API with no persistent database for user data. All calculator state is ephemeral (React state) or stored in browser localStorage.

```
┌─────────────────────────────────────────────────┐
│                  Next.js App                     │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────┐  │
│  │ Client-Side │  │  API Routes │  │ Middleware│  │
│  │  (Browser)  │  │  (Node.js)  │  │          │  │
│  └─────────────┘  └─────────────┘  └──────────┘  │
│         │                │                │      │
│  ┌─────────────────────────────────────────────┐ │
│  │          uk-tax-engine.ts (shared)          │ │
│  └─────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────┘
         │
         ▼ (optional, for complex calculations)
┌─────────────────┐
│   Rate Limiter  │  ← In-memory Map (resets on restart)
│   Cache (LRU)   │  ← In-memory (5min TTL, 500 entries)
│   Waitlist      │  ← In-memory Array (demo only)
└─────────────────┘
```

---

## 2. Data Stores

### 2.1 Rate Limiter Store

**Location:** In-memory `Map` in `src/lib/rateLimit.ts`

```typescript
type RateLimitStore = Map<string, {
  count: number;
  resetAt: number; // Unix timestamp ms
}>;
```

**Key derivation:**
- `X-Forwarded-For` first IP (proxy-aware)
- `X-Real-IP` fallback
- `UA + Accept-Language` hash (no IP headers)

**Limits:** 100 requests per 60-second window

**Cleanup:** Background interval every 5 minutes deletes expired entries

### 2.2 LRU Cache Store

**Location:** In-memory in `src/lib/cache.ts`

**Used by:** `capital-gains-calculator` route only

```typescript
type CacheStore = Map<string, {
  value: unknown;
  expiresAt: number; // Unix timestamp ms
}>;
```

**Constraints:**
- TTL: 5 minutes
- Max entries: 500
- Key: `${proceeds}:${cost}:${assetType}:${annualGainUsed}:${incomeTaxBand}`

### 2.3 Waitlist Store

**Location:** In-memory `Array` in API route

```typescript
type WaitlistEntry = {
  email: string;
  createdAt: number; // Unix timestamp ms
};
```

**Note:** Demo only. Production requires a database (e.g., Supabase, PlanetScale).

### 2.4 Stripe Store (Future)

**Status:** Stubbed, not implemented

Routes prepared:
- `POST /api/stripe/webhook` — Handle payment events
- `POST /api/stripe/checkout` — Create Pro checkout session

**Future schema:**
```typescript
type Subscription = {
  id: string;          // Stripe subscription ID
  customerId: string;   // Stripe customer ID
  tier: 'free' | 'pro';
  status: 'active' | 'canceled' | 'past_due';
  currentPeriodEnd: number;
};
```

---

## 3. API Schemas (Zod)

### 3.1 Shared Response Format

```typescript
// Success
{
  headers: {
    "X-RateLimit-Remaining": string;
    "X-RateLimit-Reset": string;
  };
  body: { /* route-specific */ };
}

// Error
{ "error": string }
```

### 3.2 Route-Specific Schemas

#### `capital-gains` — CGT on Asset Disposal
```typescript
// Request
{
  disposalProceeds: number;      // £
  acquisitionCost: number;       // £
  assetType: 'shares' | 'property' | 'other';
  disposalDate: string;          // ISO date
  annualExemptAmountUsed: number; // £ (0-12300)
  incomeTaxBand: 'basic' | 'higher' | 'additional';
}

// Response
{
  gain: number;
  losses: number;
  netGain: number;
  annualExemptAmount: number;
  taxableGain: number;
  cgtRate: number;
  cgtDue: number;
}
```

#### `capital-gains-calculator` — CGT with Annual Exempt
```typescript
// Request
{
  proceeds: number;
  cost: number;
  assetType: 'shares' | 'property' | 'other' | 'crypto';
  annualGainUsed: number;
  incomeTaxBand: 'basic' | 'higher' | 'additional';
  daysSinceAcquisition: number;
}

// Response
{
  grossGain: number;
  annualExemptAmount: number;
  taxableGain: number;
  cumulativeGain: number;
  cgtRate: number;
  cgtDue: number;
  effectiveRate: number;
}
```

#### `child-benefit` — Child Benefit Tax Charge
```typescript
// Request
{
  childBenefitAmount: number;   // £ per week
  numChildren: number;
  adjustedNetIncome: number;    // £
  partnerIncome?: number;      // £
}

// Response
{
  childBenefitAnnual: number;
  incomeThreshold: number;
  taperAmount: number;
  taxCharge: number;
  netChildBenefit: number;
  effectiveRate: number;
}
```

#### `crypto-cgt` — Crypto Asset CGT
```typescript
// Request
{
  proceeds: number;
  cost: number;
  daysHeld: number;
  incomeTaxBand: 'basic' | 'higher' | 'additional';
}

// Response
{
  gain: number;
  exemptionUsed: number;
  taxableGain: number;
  cgtRate: number;        // 10% or 20% (or 18%/28% for property)
  cgtDue: number;
  lifetimeExemptionUsed: number;
}
```

#### `dividend` — Dividend Tax
```typescript
// Request
{
  dividendAmount: number;
  salary: number;
  personalAllowance: number;
  scotland: boolean;
}

// Response
{
  dividendIncome: number;
  tax-freeDividendAllowance: number;
  taxableDividends: number;
  ordinaryRate: number;
  upperRate: number;
  additionalRate: number;
  totalDividendTax: number;
  effectiveRate: number;
}
```

#### `inheritance` — IHT on Estate
```typescript
// Request
{
  estateValue: number;
  spouseTransfer: number;       // £ (transferred to surviving spouse)
  annualGifts: number;          // £
  giftExemptions: number;        // £
  nilRateBand: number;          // £ (default 325000)
  residenceNilRateBand?: number; // £ (default 175000)
}

// Response
{
  grossEstate: number;
  totalDeductions: number;
  netEstate: number;
  nilRateBand: number;
  taxableEstate: number;
  ihtDue: number;
  effectiveRate: number;
}
```

#### `lifetime-isa` — LISA Bonus/Withdrawal
```typescript
// Request
{
  contribution: number;
  age: number;
  withdrawalType: 'first_home' | 'retirement' | 'other';
  totalLISAValue: number;
}

// Response
{
  bonusEarned: number;
  withdrawalCharge: number;
  netProceeds: number;
  bonusLost: number;
}
```

#### `ni-credits` — NI Credits Gap Analysis
```typescript
// Request
{
  currentYearContributions: number;
  targetCredits: number;        // 52 for full year
  yearsToRetirement: number;
  class: '3' | '2' | '4';
}

// Response
{
  creditsGained: number;
  creditsNeeded: number;
  shortfallYears: number;
  voluntaryContributionsRequired: number;
  totalCost: number;
}
```

#### `ni-gap` — NI Contribution Gap
```typescript
// Request
{
  grossAnnual: number;
  currentYear Contributions: number;
  employedClass: '1' | '2' | '4';
  taxYear: string;  // e.g. '2026-27'
}

// Response
{
  currentNI: number;
  targetNI: number;
  shortfall: number;
  fillCost: number;
  fillMethod: 'voluntary' | 'increase_earnings' | 'none';
}
```

#### `rental-yield` — Property Rental Yield
```typescript
// Request
{
  propertyValue: number;
  monthlyRent: number;
  annualExpenses: number;
  mortgageBalance?: number;
}

// Response
{
  grossYield: number;
  netYield: number;
  annualIncome: number;
  annualExpenses: number;
  netAnnualIncome: number;
  roiWithMortgage?: number;
}
```

#### `savings` — Savings Interest Tax
```typescript
// Request
{
  savingsBalance: number;
  interestRate: number;        // e.g. 4.5
  personalAllowance: number;
  incomeTaxBand: 'basic' | 'higher' | 'additional';
}

// Response
{
  grossInterest: number;
  personalSavingsAllowance: number;
  taxableInterest: number;
  taxRate: number;
  taxDue: number;
  netInterest: number;
  effectiveRate: number;
}
```

#### `stamp-duty` — SDLT / LBTT / WLT
```typescript
// Request
{
  propertyValue: number;
  buyerType: 'first_time' | 'second_home' | 'additional';
  country: 'england' | 'scotland' | 'wales' | 'ni';
  propertyType: 'residential' | 'commercial';
}

// Response
{
  stampDuty: number;
  effectiveRate: number;
  thresholdBreached: number;
  bandBreakdown: Array<{
    band: string;
    rate: number;
    amount: number;
  }>;
}
```

#### `state-pension-age` — SPA by Date of Birth
```typescript
// Request
{
  dateOfBirth: string;  // ISO date
  gender: 'male' | 'female';
}

// Response
{
  statePensionAge: number;       // years
  statePensionDate: string;      // ISO date
  pensionCreditAge: number;
  fullStatePension: number;      // £ per week
}
```

#### `tax-credits` — Working & Child Tax Credits
```typescript
// Request
{
  workingTaxCredit: number;
  childTaxCredit: number;
  householdIncome: number;
  ageOfYoungestChild?: number;
  disabilityElement?: boolean;
}

// Response
{
  totalCredits: number;
  incomeReduction: number;
  netTaxCredits: number;
  weeksToReceive: number;
  tapers: Array<{
    threshold: number;
    reduction: number;
  }>;
}
```

#### `uk-tax` — Full Tax Breakdown
```typescript
// Request
{
  grossAnnual: number;
  country: 'england' | 'scotland' | 'wales' | 'ni';
  studentLoanPlan: 'plan1' | 'plan2' | 'plan4' | 'none';
  pensionContributions: number;
  salarySacrifice: number;
}

// Response
{
  grossAnnual: number;
  taxableIncome: number;
  incomeTax: number;
  nationalInsurance: number;
  studentLoanRepayment: number;
  pensionContributions: number;
  salarySacrifice: number;
  netAnnual: number;
  netMonthly: number;
  netWeekly: number;
  effectiveRate: number;
  marginalRate: number;
  bands: TaxBandEntry[];
}
```

---

## 4. Middleware Data Flow

### 4.1 Request Lifecycle

```
Incoming Request
    │
    ├── Extract headers (X-Forwarded-For, X-Real-IP, UA, Accept-Language)
    │
    ├── Rate limit check
    │   ├── Pass → continue
    │   └── Fail → 429 { error: "Too many requests" }
    │
    ├── CORS validation (API routes only)
    │   ├── Pass → continue
    │   └── Fail → 403 { error: "Origin not allowed" }
    │
    ├── CSP check (non-embed routes)
    │   └── frame-ancestors 'none'
    │
    └── Route handler
```

### 4.2 Embed Validation Flow

```
Widget/Embed Request (/embed/[slug] or /widget/[slug])
    │
    ├── Extract `embed` query param
    │
    ├── Validate domain structure
    │   ├── No IP addresses
    │   ├── No bare hostnames (must have TLD)
    │   ├── ASCII-only (no IDN homographs)
    │   └── Pass → continue
    │   └── Fail → redirect to /
    │
    ├── Check ALLOWED_EMBED_DOMAINS
    │   ├── Empty env var → allow any safe domain
    │   ├── Domain in list → allow
    │   └── Domain not in list → redirect to /
    │
    └── Set CSP frame-ancestors for response
        └── Continue to page
```

---

## 5. Environment Variables

| Variable | Type | Purpose | Example |
|---|---|---|---|
| `CORS_ALLOWED_ORIGINS` | string | Comma-separated allowed origins | `grindstack.io,hustlecalc.com` |
| `ALLOWED_EMBED_DOMAINS` | string | Comma-separated embed allowlist | `partner.com,widget.io` |
| `DEPLOY` | boolean | Enable standalone build output | `true` |

**Security note:** No secrets required for MVP. Stripe webhooks future.

---

## 6. Future Database Schema (PostgreSQL)

For future Pro tier with persistent accounts:

```sql
-- Users (future)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT, -- NULL for OAuth-only
  tier TEXT DEFAULT 'free', -- 'free' | 'pro'
  stripe_customer_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Scenarios (future)
CREATE TABLE scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  calculator_slug TEXT NOT NULL,
  name TEXT NOT NULL,
  inputs JSONB NOT NULL,
  outputs JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Waitlist (future — replace in-memory)
CREATE TABLE waitlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Hosting recommendation:** Supabase (PostgreSQL + Auth) or PlanetScale (MySQL-compatible serverless).
