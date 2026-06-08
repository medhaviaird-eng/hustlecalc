# GrindStack — Financial Calculator Platform

A UK-focused financial calculator micro-SaaS for freelancers, side-hustlers, and FIRE pursuers. Not just a number — a plan.

Built with Next.js 14 (App Router), TypeScript, and Tailwind CSS. Server-side tax engine with 663 passing integration tests.

---

## What It Does

66 financial calculators across 7 categories:

| Category | Examples |
|---|---|
| **UK Tools** | Income tax, National Insurance, Student loan, CGT, Inheritance tax, Stamp duty, State pension, Rental yield |
| **FIRE & Retirement** | FIRE calculator, Safe withdrawal, Coast FIRE, Barista FIRE, 401k matching |
| **Income & Freelance** | Day rate, Quarterly tax, Net-to-gross, Salary sacrifice optimizer |
| **Debt & Loans** | Debt snowball/avalanche, Loan prepayment, HELOC, PSLF |
| **Investments & Risk** | Compound growth, Portfolio rebalancer, Risk tolerance quiz |
| **Special Tools** | Energy bills, Airbnb/short-let, Childcare vouchers, Premium bonds |
| **Pro** | Full tax breakdown, Side hustle break-even, SaaS pricing |

Every UK calculator uses **dynamic constants** from `uk-tax-data.ts` — tax year 2026-27 (April 2026 Budget updates included). No hardcoded rates.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy env and fill in your values
cp .env.example .env.local

# 3. Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (or next available port if 3000 is busy).

---

## Project Structure

```
src/
├── app/
│   ├── api/uk-tax/          # 15 UK tax API routes (server-side computation)
│   │   ├── capital-gains/
│   │   ├── child-benefit/
│   │   ├── cgt-loss-carryforward/
│   │   ├── crypto-cgt/
│   │   ├── dividend/
│   │   ├── inheritance/
│   │   ├── lifetime-isa/
│   │   ├── ni-credits/
│   │   ├── ni-gap/
│   │   ├── rental-yield/
│   │   ├── savings/
│   │   ├── stamp-duty/
│   │   ├── state-pension-age/
│   │   └── tax-credits/
│   └── page.tsx             # Homepage
├── components/
│   ├── calculators/         # 66 calculator components (Uk* = UK-specific)
│   ├── charts/              # Recharts-based chart components
│   └── ui/                  # Shared UI (ResultCard, InputField, SliderInput…)
├── lib/
│   ├── uk-tax-data.ts       # Tax rates, bands, constants — THE SINGLE SOURCE OF TRUTH
│   ├── uk-tax-engine.ts     # Client-side tax computation
│   ├── api-schemas.ts       # Zod validation schemas
│   ├── api-validation.ts    # Shared validation middleware
│   ├── cors.ts              # CORS + security headers
│   ├── rateLimit.ts         # In-memory rate limiter (LRU, 100 req/min)
│   └── cache.ts             # In-memory TTL cache (LRU eviction)
├── middleware.ts            # CSP nonce, security headers, embed domain validation
└── app/globals.css          # CSS custom properties (light + dark theme)
```

---

## Architecture

### Client vs Server

- **Client-side only**: FIRE calculators, debt planners, investment tools — pure TypeScript computation
- **Client + API route**: UK tax calculators — client computes for instant feedback, API route validates and confirms
- **API route only** (no client component): Stamp duty, state pension age, NI gap — POST-only endpoints

> **Never fetch from `/api/uk-tax/*` AND compute client-side simultaneously.** Pick one.

### The Tax Data System

`uk-tax-data.ts` is the single source of truth for all UK financial constants:

```typescript
// England income tax bands
UK_INCOME_TAX_BANDS.basicRate.threshold  // £12,570
UK_INCOME_TAX_BANDS.basicRate.rate       // 0.20
UK_INCOME_TAX_BANDS.higherRate.rate      // 0.40
UK_INCOME_TAX_BANDS.additionalRate.rate  // 0.45

// Scotland 6-band system
SCOTTISH_TAX_BANDS.starter.rate           // 0.19
SCOTTISH_TAX_BANDS.basic.rate            // 0.20
// ...etc

// National Insurance
NI_RATES.primary.threshold               // £12,500
NI_RATES.primary.rate                    // 0.08
// ...etc

// Student loans
STUDENT_LOAN_REPAYMENT_RATE              // 0.09
STUDENT_LOAN_THRESHOLDS.plan1.threshold // £25,000
// ...etc
```

All 66 calculator components import from `uk-tax-data.ts`. No hardcoded financial values.

### Security

- **CSP**: Nonce-based Content Security Policy via Next.js middleware — no `unsafe-inline`
- **Rate limiting**: 100 req/min per IP (LRU eviction at 100k entries)
- **Input validation**: Zod schemas with `.finite()` on all numeric fields
- **Security headers**: HSTS preload, X-Content-Type-Options, Referrer-Policy, COOP, COEP, CORP, Permissions-Policy
- **Embed isolation**: `frame-ancestors 'none'` when no valid `ALLOWED_EMBED_DOMAINS` domain present
- **Defense in depth**: Zod validation at API layer + NaN/Infinity guards in engine + component-level guards

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Yes | Public URL of the app |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | No | Plausible analytics domain |
| `LOOPS_API_KEY` | No | Loops.so for waitlist |
| `STRIPE_SECRET_KEY` | No | Stripe Pro subscriptions |
| `STRIPE_WEBHOOK_SECRET` | No | Stripe webhook verification |
| `STRIPE_PRICE_ID` | No | Pro tier price ID |
| `CORS_ALLOWED_ORIGINS` | No | Comma-separated partner origins |
| `ALLOWED_EMBED_DOMAINS` | No | Domains allowed to embed widgets |
| `TRUSTED_PROXY` | No | Set `true` behind reverse proxy only |

---

## Scripts

```bash
npm run dev          # Start dev server (port 3000, or next available)
npm run build        # Production build
npm run start        # Start production server
npm run lint         # ESLint
npm run typecheck    # TypeScript type check
node scripts/build.js          # Standalone build (outputs to .next/standalone/)
```

---

## Testing

```bash
npm test             # Run all tests
```

663 integration tests covering all 15 UK tax API endpoints — validates Zod schemas, tax calculations, error handling, and response shapes.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS + CSS custom properties |
| Charts | Recharts |
| Validation | Zod |
| Testing | Playwright |
| Hosting | Vercel |

---

## Deployment

```bash
# Standard build
npm run build

# Standalone build (for self-hosted)
DEPLOY=true npm run build
# Output: .next/standalone/
```

Recommended: Vercel — zero config, automatic ISR, edge network.

### Staging

Staging mirrors production for pre-deployment testing:

1. Create a staging environment in Vercel dashboard
2. Copy `.env.staging.example` → `.env.staging.local` and fill values
3. Set environment variables in Vercel dashboard → Project → Environment Variables → staging
4. Deploy with `vercel --environment=staging` or by pushing to a staging branch

---

## Key Files

| File | Purpose |
|---|---|
| `middleware.ts` | CSP nonce, security headers, embed validation |
| `src/lib/uk-tax-data.ts` | All UK tax constants — single source of truth |
| `src/lib/uk-tax-engine.ts` | Client-side tax computation (source of truth) |
| `src/lib/api-schemas.ts` | Zod schemas for all API route validation |
| `src/components/CalculatorShell.tsx` | Shared layout wrapper for all calculators |

---

## Legal

All calculators are for **educational purposes only**. Not financial advice. Consult a licensed professional before making financial decisions.
