# HustleCalc / GrindStack — Technical Requirements Document

> **Version:** 1.0 | **Status:** Active | **Last Updated:** 2026-05-12

---

## 1. Architecture Overview

### Stack
- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS + shadcn/ui components
- **Charts:** Recharts (lazy-loaded)
- **Deployment:** Standalone Node.js output (`DEPLOY=true`)
- **Runtime:** Node.js 20

### Directory Structure
```
src/
├── app/
│   ├── api/
│   │   ├── uk-tax/          # 15 UK tax API routes
│   │   │   └── [route]/route.ts
│   │   ├── stripe/          # Payment webhook + checkout
│   │   ├── waitlist/        # Email capture
│   │   └── calculations/     # General calculations
│   ├── embed/[slug]/         # Widget embed pages
│   └── page.tsx             # Homepage
├── components/
│   ├── calculators/         # 94 calculators (Uk* + general)
│   │   └── Uk*.tsx
│   ├── ui/                  # Shared UI (ResultCard, InputField, etc.)
│   └── CalculatorShell.tsx  # Layout wrapper
├── lib/
│   ├── uk-tax-engine.ts     # Client-side tax computation
│   ├── uk-tax-data.ts       # Tax rates, bands, constants
│   ├── api-schemas.ts       # Zod validation schemas
│   ├── api-validation.ts    # Validation helpers
│   ├── cors.ts              # CORS headers + security headers
│   ├── rateLimit.ts         # In-memory rate limiter
│   ├── cache.ts             # LRU TTL cache
│   ├── validation.ts        # Input validation utilities
│   └── embed.ts             # Embed slug resolution
└── middleware.ts             # CSP, security headers, embed domain validation
scripts/
├── build.js                 # Node build (standalone output)
└── build.sh                # Shell CI wrapper
```

---

## 2. Client-Side Computation Engine

### Source of Truth: `uk-tax-engine.ts`

All client-side UK tax computation runs through `uk-tax-engine.ts`. API routes delegate to the same engine functions where applicable.

**Key exported functions:**

| Function | Purpose |
|---|---|
| `computeFullUkTaxBreakdown(input)` | Complete tax breakdown: income tax, NI, student loan, net |
| `computeIncomeTax(taxableIncome, country)` | Income tax for any UK country |
| `computeEmployeeNI(grossAnnual)` | Employee Class 1 NIC |
| `getMarginalRate(income, country)` | Marginal tax rate for salary decisions |
| `getPersonalAllowance(taxableIncome)` | Personal allowance with 100k taper |
| `computeTaxBands(grossAnnual, country)` | Tax band breakdown with cumulative tax |
| `computeMarriageAllowance(lowerEarner, higherEarner, country)` | Marriage allowance transfer |
| `computeStudentLoanRepayment(grossAnnual, plan)` | Student loan repayment |

**Data file:** `uk-tax-data.ts` exports all constants — rates, bands, thresholds. One file to update per tax year.

### Tax Year
All calculations use **tax year 2026-27** (April 2026 to April 2027). Update `uk-tax-data.ts` when new tax year takes effect.

### Country Support
England, Scotland, Wales, Northern Ireland — all have separate tax band logic. Scotland has its own rates and thresholds.

---

## 3. API Routes (15 Active)

All routes live in `src/app/api/uk-tax/<name>/route.ts`.

### Route Inventory

| Route | Method | Purpose | Rate Limit | Cache |
|---|---|---|---|---|
| `capital-gains` | POST | CGT on asset disposal | 100/min | None |
| `capital-gains-calculator` | POST | CGT with annual exempt amount | 100/min | 5min LRU |
| `cgt-loss-carryforward` | POST | CGT loss carryforward projection | 100/min | None |
| `child-benefit` | POST | Child benefit tax charge | 100/min | None |
| `crypto-cgt` | POST | Crypto asset CGT | 100/min | None |
| `dividend` | POST | Dividend tax on distribution | 100/min | None |
| `inheritance` | POST | IHT on estate | 100/min | None |
| `lifetime-isa` | POST | LISA bonus/withdrawal calc | 100/min | None |
| `ni-credits` | POST | NI credits gap analysis | 100/min | None |
| `ni-gap` | POST | NI contribution gap + fill cost | 100/min | None |
| `rental-yield` | POST | Property rental yield | 100/min | None |
| `savings` | POST | Savings interest tax | 100/min | None |
| `stamp-duty` | POST | SDLT / LBTT / WLT | 100/min | None |
| `state-pension-age` | POST | SPA by date of birth | 100/min | None |
| `tax-credits` | POST | Working & child tax credits | 100/min | None |
| `uk-tax` | GET | Health check | N/A | 60s |
| `uk-tax` | POST | Full tax breakdown | 100/min | None |

### Deprecated Routes (Do Not Recreate)
`income-tax`, `marginal-rate`, `marriage-allowance`, `personal-allowance`, `bands`, `national-insurance`, `student-loan`, `compare`, `vat` — all deleted. Client-side equivalents exist.

### API Response Format
```json
{
  "headers": {
    "X-RateLimit-Remaining": "98",
    "X-RateLimit-Reset": "1715529600000"
  },
  "body": { /* route-specific payload */ }
}
```

### Error Responses
```json
{ "error": "Too many requests" }  // 429
{ "error": "Invalid JSON body" }   // 400
```

---

## 4. Security Architecture

### Content Security Policy
CSP is applied at two levels:

**Middleware** (`src/middleware.ts`):
- Applies to all routes except `/embed/` and `/_next/`
- `frame-ancestors 'none'` — prevents all framing
- `script-src 'self' 'unsafe-inline'` — required for Next.js
- `connect-src 'self'` — restricts API calls to same origin

**next.config.mjs** (`/embed/:slug*`):
- `frame-ancestors 'self'` — allows self-embedding
- Allows Plausible analytics CDN

### Embed Domain Allowlist
Widget embeds (`/widget/[slug]?embed=example.com`) validate against `ALLOWED_EMBED_DOMAINS` env var. Empty = any structurally safe domain allowed.

### Rate Limiting
In-memory rate limiter: 100 requests per 60-second window per IP/UA hash. Store is cleaned up every 5 minutes.

### Security Headers (API)
```http
X-Content-Type-Options: nosniff
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
```

### CORS
Origins must be explicitly listed in `CORS_ALLOWED_ORIGINS` env var (comma-separated). No wildcard, no fallback to `*`.

---

## 5. Rate Limiting Design

### Algorithm
Token bucket variant using in-memory `Map`:

```typescript
store.get(key) → { count, resetAt }
if expired or missing → reset bucket
if count >= maxRequests → reject with 429
```

### Key Derivation
1. `X-Forwarded-For` first IP (proxy-aware)
2. `X-Real-IP` fallback
3. `UA + Accept-Language` hash (no IP headers present)

### Cleanup
Background interval every 5 minutes deletes expired entries. Timer is `unref()`'d for serverless compatibility.

### Limits by Route
| Route | Window | Max Requests |
|---|---|---|
| All `/api/uk-tax/*` | 60s | 100 |

---

## 6. Caching Strategy

### In-Memory LRU Cache
Used by `capital-gains-calculator` route only:
- TTL: 5 minutes
- Max entries: 500
- Key: `${proceeds}:${cost}:${assetType}:${annualGainUsed}:${incomeTaxBand}`

### Cache Headers
GET health endpoints: `Cache-Control: public, max-age=3600`
All POST responses: `Cache-Control: no-store`

### Cache Warming
No cache warming strategy. First request after deploy/purge is cache miss.

---

## 7. Deployment Architecture

### Build
```bash
node scripts/build.js          # Standard build
DEPLOY=true node scripts/build.js  # Standalone at .next/standalone/
```

### Output
Standalone Node.js app with all dependencies bundled. No separate `node_modules` required at runtime.

### Environment Variables (Production)
```env
CORS_ALLOWED_ORIGINS=grindstack.io,hustlecalc.com   # comma-separated
ALLOWED_EMBED_DOMAINS=partner-site.com,widget-site.io  # comma-separated
DEPLOY=true
```

### Hosting
Tested with:
- Local standalone: `node .next/standalone/.next/server/app.js`
- Vercel: standard Next.js deployment (no standalone needed)
- Railway/Render: standalone Docker-compatible

---

## 8. Data Model

### User Input (Calculator)
No persistent storage of calculator inputs. State is ephemeral (React state).

### Saved Scenarios (LocalStorage)
Some calculators persist user scenarios to `localStorage`:
- `hustlecalc-selfemployed-scenarios` — Self-Employed calculator
- `uk_bonus_scenarios` — Bonus calculator
- Pattern: key per calculator, JSON array of scenario objects

### Waitlist
```
email: string
created_at: timestamp
```
Stored in-memory (Array) — for demo purposes only. Production needs a database.

### Stripe (Future)
Webhook + checkout routes stubbed for Pro tier. No database integration yet.

---

## 9. Widget Embed System

### Embed URL
`https://hustlecalc.com/widget/[slug]?embed=partner-domain.com`

### Embed Flow
1. Partner adds `<iframe src="...?embed=partner.com">` to their page
2. Widget page loads calculator component
3. CSP `frame-ancestors` allows framing from embed domain
4. Middleware validates embed domain is structurally safe and in allowlist

### Embed Domain Validation
- No IPs, no bare hostnames
- Must have at least one dot with valid TLD-like suffix
- ASCII-only (IDN homograph attack prevention)
- Must match `ALLOWED_EMBED_DOMAINS` if env var is set

---

## 10. Calculator Metadata

### Slug Resolution
`src/lib/embed.ts` exports `getCalculatorBySlug(slug)` which maps URL slugs to calculator metadata (name, description, category).

### Calculator Categories
- **UK Taxation** — Income tax, NI, CGT, inheritance, stamp duty
- **UK Self-Employment** — Sole trader, limited company, expenses
- **UK Benefits** — Child benefit, tax credits, marriage allowance, NI credits
- **UK Property** — Stamp duty, rental yield, buy vs rent
- **FIRE** — FIRE, Coast FIRE, Barista FIRE, Fat FIRE
- **General Finance** — Compound interest, loans, mortgages, net worth

### Calculator Actions
Every calculator wraps with `<CalculatorActions>` which:
1. Sets page `<title>` and meta description
2. Logs calculation event (for analytics)
3. Copies results summary to clipboard on action

---

## 11. Monitoring & Observability

### Correlation ID
Every request is tagged with `X-Correlation-ID` header (UUID v4). Incoming ID is preserved; new ID generated if absent.

### Health Endpoints
- `GET /api/uk-tax` → `{ status: "ok", service: "uk-tax-api", taxYear: "2026-27" }`
- All route-level `GET` handlers return health with cache headers

### Error Logging
Console.log-based. Production should route to Datadog/LogRocket.

---

## 12. Testing Strategy

### Unit Tests
Tax computation functions tested against known HMRC rate scenarios.
- `uk-tax-engine.ts` — high coverage
- `uk-tax-data.ts` — constant validation

### Integration Tests
API routes tested with Playwright:
- Happy path for each calculator
- Rate limit triggers at N+1 request
- CORS rejects non-allowlisted origins

### Manual QA
- Each calculator verified against Gov.uk equivalent tool
- Mobile responsiveness tested at 375px, 768px, 1440px

---

## 13. Performance Targets

| Metric | Target |
|---|---|
| LCP (calculator page) | < 1.5s |
| FID | < 50ms |
| CLS | < 0.1 |
| Time to interactive (client-side calc) | < 100ms |
| Time to interactive (API-backed calc) | < 300ms |
| Bundle size (main chunk) | < 50kB |
| Standalone image size | < 150MB |
