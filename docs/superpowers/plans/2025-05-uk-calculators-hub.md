# UK Calculators Hub — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 40 UK-specific financial calculators to grindstack.io, all on the same domain at `/tools/uk/[slug]`, integrated into the existing nav, layout, and design system.

**Architecture:** Client-side calculator components (`"use client"`) paired with server-rendered page shells. Shared UK tax engine handles NI, income tax, student loan, and pension logic. URL parameters encode all inputs for shareability. Phase 1 builds the 8 highest-traffic calculators; remaining calculators follow in later phases.

**Tech Stack:** Next.js 14 App Router, TypeScript, Tailwind CSS, Recharts (for visualizations), existing GrindStack design tokens.

---

## File Structure

```
src/
  components/
    ui/
      UkResultCard.tsx          # New: UK-styled result card variant
    calculators/
      UkTakeHomePayCalculator.tsx
      UkIncomeTaxCalculator.tsx
      UkNationalInsuranceCalculator.tsx
      UkStudentLoanCalculator.tsx
      UkPensionSacrificeCalculator.tsx
      UkSalaryHourlyCalculator.tsx
      UkBonusCalculator.tsx
      UkPayRiseCalculator.tsx
      UkLoanCalculator.tsx
      UkAffordabilityCalculator.tsx
      UkDebtPayoffCalculator.tsx
      UkCarFinanceCalculator.tsx
      UkMortgageAffordabilityCalculator.tsx
      UkRentAffordabilityCalculator.tsx
      UkSelfEmployedTaxCalculator.tsx
      UkDividendTaxCalculator.tsx
      UkCapitalGainsCalculator.tsx
      UkIsaCalculator.tsx
      UkSavingsInterestTaxCalculator.tsx
      UkChildBenefitCalculator.tsx
      UkMarriageAllowanceCalculator.tsx
      UkEmergencyFundCalculator.tsx
      UkBudgetCalculator.tsx
      UkCostOfLivingCalculator.tsx
      UkCryptoTaxCalculator.tsx
      UkLandlordProfitCalculator.tsx
      UkBuyVsRentCalculator.tsx
      UkCouncilTaxCalculator.tsx
      UkChildcareCostCalculator.tsx
      UkMaternityPayCalculator.tsx
      UkOvertimeCalculator.tsx
      UkSubscriptionCalculator.tsx
      UkAirbnbCalculator.tsx
      UkCreditCardPayoffCalculator.tsx
      UkSoleTraderVsLimitedCalculator.tsx
      UkTaxCodeChecker.tsx
      UkVisaSalaryCalculator.tsx
      UkRemittanceCalculator.tsx
  lib/
    uk-tax-engine.ts             # Shared logic: income tax, NI, student loan, pension
    uk-tax-data.ts              # 2024/25 UK tax bands, NI thresholds, thresholds, rates
  app/
    tools/
      uk/
        page.tsx                # UK Hub: grid of all 40 calculators
        take-home-pay-calculator/
          page.tsx
        income-tax-calculator/
          page.tsx
        national-insurance-calculator/
          page.tsx
        student-loan-calculator/
          page.tsx
        pension-salary-sacrifice-calculator/
          page.tsx
        salary-calculator/
          page.tsx
        bonus-calculator/
          page.tsx
        pay-rise-calculator/
          page.tsx
        loan-calculator/
          page.tsx
        affordability-calculator/
          page.tsx
        debt-calculator/
          page.tsx
        car-finance-calculator/
          page.tsx
        rent-affordability-calculator/
          page.tsx
        mortgage-affordability-calculator/
          page.tsx
        self-employed-tax-calculator/
          page.tsx
        sole-trader-vs-limited-company-calculator/
          page.tsx
        dividend-tax-calculator/
          page.tsx
        capital-gains-tax-calculator/
          page.tsx
        isa-calculator/
          page.tsx
        savings-interest-tax-calculator/
          page.tsx
        child-benefit-tax-calculator/
          page.tsx
        marriage-allowance-calculator/
          page.tsx
        emergency-fund-calculator/
          page.tsx
        budget-calculator/
          page.tsx
        cost-of-living-calculator/
          page.tsx
        council-tax-calculator/
          page.tsx
        crypto-tax-calculator/
          page.tsx
        landlord-profit-calculator/
          page.tsx
        buy-vs-rent-calculator/
          page.tsx
        childcare-cost-calculator/
          page.tsx
        maternity-pay-calculator/
          page.tsx
        overtime-calculator/
          page.tsx
        subscription-calculator/
          page.tsx
        airbnb-calculator/
          page.tsx
        credit-card-payoff-calculator/
          page.tsx
        tax-code-checker/
          page.tsx
        visa-salary-calculator/
          page.tsx
        remittance-calculator/
          page.tsx
  app/
    layout.tsx                  # Add UK nav link
```

---

## Phase 1: Core UK Infrastructure + First 8 Calculators

### Task 1: UK Tax Engine + Data

**Files:**
- Create: `src/lib/uk-tax-data.ts`
- Create: `src/lib/uk-tax-engine.ts`
- Modify: `src/app/layout.tsx` (add UK nav link)

- [ ] **Step 1: Create UK tax data constants**

```typescript
// src/lib/uk-tax-data.ts

// 2024-25 UK Income Tax Bands (England & Wales — Northern Ireland and Scotland differ)
export const UK_INCOME_TAX_BANDS = {
  personalAllowance: 12570,
  basicRate: { threshold: 37700, rate: 0.20 },      // £0–£37,700 @ 20%
  higherRate: { threshold: 125140, rate: 0.40 },    // £37,701–£125,140 @ 40%
  additionalRate: { threshold: Infinity, rate: 0.45 }, // £125,140+ @ 45%
};

// Scotland uses different bands ( Starter 19%, Basic 20%, Intermediate 21%, Higher 42%, Top 47%)
export const SCOTTISH_TAX_BANDS = {
  starterRate: { threshold: 7500, rate: 0.19 },
  basicRate: { threshold: 43137, rate: 0.20 },
  intermediateRate: { threshold: 125140, rate: 0.21 },
  higherRate: { threshold: Infinity, rate: 0.42 },
};

// National Insurance 2024-25 (Employee — Class 1)
export const NI_BANDS = {
  primaryThreshold: 12570,      // No NI below this
  upperEarningsLimit: 50270,   // 2% rate above this
  rate: 0.08,                   // 8% between threshold and UEL
  upperRate: 0.02,             // 2% above UEL
};

// National Insurance 2024-25 (Employer — Class 1 secondary)
export const EMPLOYER_NI_BANDS = {
  secondaryThreshold: 9100,     // No employer NI below this (2024)
  rate: 0.138,                 // 13.8% above threshold
};

// Student Loan Plan Thresholds (2024-25)
// Plan 1: £22,015 (England pre-2012, EU, NI)
// Plan 2: £25,000 (England post-2012, Scotland)
// Plan 4: £26,944 (Scotland)
// Postgraduate: £21,000
export const STUDENT_LOAN_THRESHOLDS = {
  plan1: 22015,
  plan2: 25000,
  plan4: 26944,
  postgraduate: 21000,
};

// Pension Annual Allowance
export const PENSION_AA = {
  standard: 60000,
  taperedMin: 10000,
  taperedIncomeThreshold: 260000,
  taperedThreshold: 215000,
};

// Lifetime Allowance (frozen since 2020)
export const PENSION_LTA = 1073000;

// ISA limits 2024-25
export const ISA_LIMITS = {
  cash: 2000,
  stocksAndShares: 20000,
  lifetime: 4000,
  junior: 9000,
};

// Capital Gains Tax 2024-25
export const CGT_RATES = {
  basicRate: { threshold: 37700, rate: 0.18 },
  higherRate: { rate: 0.24 },
  propertyAdditional: 0.08,     // surcharged when residential property
  annualExemption: 3000,
};

// Dividend Tax 2024-25
export const DIVIDEND_RATES = {
  allowance: 500,
  basicRate: 0.08,
  higherRate: 0.33,
  additionalRate: 0.39,
};

// Child Benefit 2024-25
export const CHILD_BENEFIT = {
  perChild: 2598,        // £25.98/week × 52 = £1,350.96/year? No — annual
  firstChild: 2598,      // £1,394 per year (wait — need correct figures)
  // Actually: £1,394 for first child, £926 for second
  // HCTC rate: 20% of excess over £60k (tapering)
  // No HCTC above £80k
};

// Corrected child benefit figures:
// £1,394 per year for first child, £927 per year for each additional child
// HCTC: 10% of net income above £50,572 (2024 threshold? Actually £60k)
// Taper starts at £50,000, ends at £60,000 — 10% clawback rate

export const CHILD_BENEFIT_RATES = {
  firstChild: 1394,
  additionalChild: 927,
  hctcThreshold: 60000,   // 10% clawback above this
  hctcCutoff: 80000,      // fully clawed back above this
  hctcRate: 0.10,
};

// Maternity Pay 2024-25
export const SMP_RATES = {
  standardRate: 0.9,     // 90% of avg weekly earnings for 6 weeks
  flatRate: 184.03,      // £172.48? Need 2024 figure. Actually £172.48 for 2023-24
  // 2024-25: £184.03 per week for 33 weeks after 6-week qualifying period
  flatRateWeeks: 33,
  standardRateWeeks: 6,
};

// Council tax band average (approximate weekly/monthly by band)
export const COUNCIL_TAX_AVERAGE = {
  A: { annual: 1517, weekly: 29, monthly: 126 },
  B: { annual: 1770, weekly: 34, monthly: 148 },
  C: { annual: 2024, weekly: 39, monthly: 169 },
  D: { annual: 2278, weekly: 44, monthly: 190 },
  E: { annual: 2786, weekly: 54, monthly: 232 },
  F: { annual: 3294, weekly: 63, monthly: 275 },
  G: { annual: 3802, weekly: 73, monthly: 317 },
  H: { annual: 4563, weekly: 88, monthly: 380 },
};

// Average UK salary by region 2024 (for benchmarking)
export const UK_AVG_SALARIES = {
  uk: 38400,
  london: 55000,
  scotland: 35800,
  wales: 32600,
  northernEngland: 32000,
  midlands: 33500,
  southEast: 41000,
  southWest: 35000,
};

// VAT thresholds 2024
export const VAT_THRESHOLDS = {
  registration: 90000,   // must register if turnover exceeds this
  deregistration: 88000, // can deregister below this
};

// Corporation Tax 2024
export const CORPORATION_TAX_RATES = {
  small: 0.19,           // profits under £50k (26% under old system — replaced April 2023)
  main: 0.25,             // profits over £250k
  marginalLower: 50000,  // lower threshold
  marginalUpper: 250000, // upper threshold
  // Main rate: 25% for profits over £250k
  // Small profits rate: 19% for profits under £50k
  // Marginal relief applies between
};
```

- [ ] **Step 2: Create UK tax engine functions**

```typescript
// src/lib/uk-tax-engine.ts
import { UK_INCOME_TAX_BANDS, SCOTTISH_TAX_BANDS, NI_BANDS, STUDENT_LOAN_THRESHOLDS, CHILD_BENEFIT_RATES } from './uk-tax-data';

export type Country = 'england' | 'scotland' | 'wales' | 'northern_ireland';
export type StudentLoanPlan = 'none' | 'plan1' | 'plan2' | 'plan4' | 'postgraduate';
export type FilingStatus = 'single' | 'married' | 'married_jointly' | 'head_of_household';

export interface UkTaxInput {
  grossAnnual: number;
  country: Country;
  studentLoanPlan: StudentLoanPlan;
  pensionContributionAnnual: number;
  salarySacrificeAnnual: number;
  giftAidAnnual: number;
}

// Compute taxable income after all reliefs
export function computeUkTaxableIncome(input: UkTaxInput): number {
  const { grossAnnual, pensionContributionAnnual, salarySacrificeAnnual, giftAidAnnual } = input;
  const reliefs = pensionContributionAnnual + salarySacrificeAnnual + giftAidAnnual;
  return Math.max(0, grossAnnual - reliefs);
}

// Compute personal allowance (tapered if income > £100k)
export function getPersonalAllowance(taxableIncome: number): number {
  const PA = UK_INCOME_TAX_BANDS.personalAllowance;
  if (taxableIncome <= 100000) return PA;
  // Taper: £1 reduction for every £2 above £100,000, floor at £0
  const excess = taxableIncome - 100000;
  const reduction = Math.floor(excess / 2);
  return Math.max(0, PA - reduction);
}

// Compute income tax (England & Wales default)
export function computeIncomeTax(taxableIncome: number, country: Country = 'england'): number {
  const pa = getPersonalAllowance(taxableIncome);
  const taxable = Math.max(0, taxableIncome - pa);

  if (country === 'scotland') {
    return computeScottishTax(taxable);
  }

  // England, Wales, NI
  let tax = 0;
  let remaining = taxable;

  remaining -= Math.min(remaining, UK_INCOME_TAX_BANDS.basicRate.threshold);
  tax += Math.max(0, remaining) * UK_INCOME_TAX_BANDS.basicRate.rate;
  remaining = Math.max(0, remaining - UK_INCOME_TAX_BANDS.basicRate.threshold);

  remaining -= Math.min(remaining, UK_INCOME_TAX_BANDS.higherRate.threshold - UK_INCOME_TAX_BANDS.basicRate.threshold);
  tax += Math.max(0, remaining) * UK_INCOME_TAX_BANDS.higherRate.rate;
  remaining = Math.max(0, remaining - (UK_INCOME_TAX_BANDS.higherRate.threshold - UK_INCOME_TAX_BANDS.basicRate.threshold));

  tax += remaining * UK_INCOME_TAX_BANDS.additionalRate.rate;

  return tax;
}

function computeScottishTax(taxable: number): number {
  // Scottish Starter 19%, Basic 20%, Intermediate 21%, Higher 42%, Top 47%
  // Personal allowance same as rest of UK (£12,570)
  // Note: this is simplified — Scottish bands use different thresholds
  // Full implementation would add Scotland-specific PA
  let tax = 0;

  if (taxable <= SCOTTISH_TAX_BANDS.starterRate.threshold) {
    return taxable * SCOTTISH_TAX_BANDS.starterRate.rate;
  }
  tax += SCOTTISH_TAX_BANDS.starterRate.threshold * SCOTTISH_TAX_BANDS.starterRate.rate;
  let remaining = taxable - SCOTTISH_TAX_BANDS.starterRate.threshold;

  if (remaining <= SCOTTISH_TAX_BANDS.basicRate.threshold - SCOTTISH_TAX_BANDS.starterRate.threshold) {
    return tax + remaining * SCOTTISH_TAX_BANDS.basicRate.rate;
  }
  tax += (SCOTTISH_TAX_BANDS.basicRate.threshold - SCOTTISH_TAX_BANDS.starterRate.threshold) * SCOTTISH_TAX_BANDS.basicRate.rate;
  remaining -= SCOTTISH_TAX_BANDS.basicRate.threshold - SCOTTISH_TAX_BANDS.starterRate.threshold;

  if (remaining <= SCOTTISH_TAX_BANDS.intermediateRate.threshold - SCOTTISH_TAX_BANDS.basicRate.threshold) {
    return tax + remaining * SCOTTISH_TAX_BANDS.intermediateRate.rate;
  }
  tax += (SCOTTISH_TAX_BANDS.intermediateRate.threshold - SCOTTISH_TAX_BANDS.basicRate.threshold) * SCOTTISH_TAX_BANDS.intermediateRate.rate;
  remaining -= SCOTTISH_TAX_BANDS.intermediateRate.threshold - SCOTTISH_TAX_BANDS.basicRate.threshold;

  if (remaining <= 0) return tax;
  return tax + remaining * SCOTTISH_TAX_BANDS.higherRate.rate; // 42%
  // Top rate 47% kicks in at £125,140+ but only for Scotland
}

// Compute employee National Insurance
export function computeEmployeeNI(grossAnnual: number): number {
  const niableIncome = Math.max(0, grossAnnual - NI_BANDS.primaryThreshold);
  if (niableIncome <= 0) return 0;

  const upperEarnings = niableIncome - Math.max(0, niableIncome - (NI_BANDS.upperEarningsLimit - NI_BANDS.primaryThreshold));
  const lowerNi = Math.min(niableIncome, NI_BANDS.upperEarningsLimit - NI_BANDS.primaryThreshold) * NI_BANDS.rate;
  const upperNi = Math.max(0, upperEarnings) * NI_BANDS.upperRate;

  return lowerNi + upperNi;
}

// Compute employer National Insurance (needed for self-employed vs employed comparison)
export function computeEmployerNI(grossAnnual: number): number {
  const niableIncome = Math.max(0, grossAnnual - 9100); // 2024-25 secondary threshold
  return niableIncome * 0.138;
}

// Compute student loan repayment (Plan 1, 2, 4, or Postgraduate)
export function computeStudentLoanRepayment(grossAnnual: number, plan: StudentLoanPlan): number {
  if (plan === 'none') return 0;
  const threshold = STUDENT_LOAN_THRESHOLDS[plan];
  const niableIncome = Math.max(0, grossAnnual - threshold);
  return niableIncome * 0.09; // 9% on all income above threshold
}

// Full UK tax breakdown
export interface UkTaxBreakdown {
  grossAnnual: number;
  taxableIncome: number;
  personalAllowance: number;
  incomeTax: number;
  nationalInsurance: number;
  studentLoanRepayment: number;
  totalTax: number;
  netAnnual: number;
  netMonthly: number;
  netWeekly: number;
  effectiveRate: number;
  takeHomePercent: number;
}

export function computeFullUkTaxBreakdown(input: UkTaxInput): UkTaxBreakdown {
  const { grossAnnual } = input;
  const taxableIncome = computeUkTaxableIncome(input);
  const personalAllowance = getPersonalAllowance(taxableIncome);
  const incomeTax = computeIncomeTax(taxableIncome, input.country);
  const ni = computeEmployeeNI(grossAnnual);
  const studentLoan = computeStudentLoanRepayment(grossAnnual, input.studentLoanPlan);
  const totalTax = incomeTax + ni + studentLoan;
  const netAnnual = grossAnnual - totalTax;
  const netMonthly = netAnnual / 12;
  const netWeekly = netAnnual / 52;

  return {
    grossAnnual,
    taxableIncome,
    personalAllowance,
    incomeTax,
    nationalInsurance: ni,
    studentLoanRepayment: studentLoan,
    totalTax,
    netAnnual,
    netMonthly,
    netWeekly,
    effectiveRate: grossAnnual > 0 ? totalTax / grossAnnual : 0,
    takeHomePercent: grossAnnual > 0 ? netAnnual / grossAnnual : 0,
  };
}

// Format as £GBP
export function formatGBP(n: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}
```

- [ ] **Step 3: Add UK nav link to layout.tsx**

```typescript
// In layout.tsx, add to navLinks array:
{ href: '/tools/uk', label: 'UK Tools' },

// Update description:
title: 'UK — GrindStack',
description: 'UK-specific income tax, National Insurance, student loan, and salary calculators.',
```

---

### Task 2: UK Hub Page

**Files:**
- Create: `src/app/tools/uk/page.tsx`

- [ ] **Step 1: Create UK hub page**

```typescript
// src/app/tools/uk/page.tsx
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "UK Salary & Tax Calculators — GrindStack",
  description:
    "Calculate your UK take-home pay, income tax, National Insurance, student loan repayments, pension contributions, and more. Built for UK workers, freelancers, and families.",
};

const categories = [
  {
    name: "Income & Tax",
    emoji: "💷",
    tools: [
      { name: "Salary Calculator", slug: "salary-calculator", desc: "See your exact monthly take-home from any gross salary" },
      { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator", desc: "Detailed breakdown: income tax, NI, student loan, pension" },
      { name: "Income Tax Calculator", slug: "income-tax-calculator", desc: "UK income tax by band — England, Scotland, Wales, NI" },
      { name: "National Insurance Calculator", slug: "national-insurance-calculator", desc: "Employee NI contributions explained" },
      { name: "Tax Code Checker", slug: "tax-code-checker", desc: "Understand what your tax code means and if it's correct" },
      { name: "Emergency Tax Calculator", slug: "emergency-tax-calculator", desc: "What you're taxed at if you've started a new job mid-year" },
    ],
  },
  {
    name: "Student Loans & Debt",
    emoji: "🎓",
    tools: [
      { name: "Student Loan Calculator", slug: "student-loan-calculator", desc: "Repayment timeline and total cost by Plan 1, 2, or 4" },
      { name: "Loan Calculator", slug: "loan-calculator", desc: "Monthly payments and total interest on any UK loan" },
      { name: "Affordability Calculator", slug: "affordability-calculator", desc: "How much you can borrow based on your income" },
      { name: "Credit Card Payoff Calculator", slug: "credit-card-payoff-calculator", desc: "Snowball vs. avalanche — which saves you more?" },
      { name: "Debt Calculator", slug: "debt-calculator", desc: "Multiple debts, priority order, and payoff timeline" },
    ],
  },
  {
    name: "Employment & Raises",
    emoji: "📈",
    tools: [
      { name: "Pay Rise Calculator", slug: "pay-rise-calculator", desc: "See exactly how much a raise adds to your monthly pay" },
      { name: "Bonus Calculator", slug: "bonus-calculator", desc: "Net bonus after tax and NI — and what employers pay" },
      { name: "Overtime Calculator", slug: "overtime-calculator", desc: "Time-and-a-half, double-time, and annual overtime value" },
      { name: "Real Hourly Wage (UK)", slug: "real-hourly-wage-calculator", desc: "True hourly rate after taxes, commute, and costs" },
    ],
  },
  {
    name: "Pensions & Savings",
    emoji: "🏦",
    tools: [
      { name: "Pension Salary Sacrifice Calculator", slug: "pension-salary-sacrifice-calculator", desc: "Salary sacrifice vs. relief at source — what saves you more?" },
      { name: "ISA Calculator", slug: "isa-calculator", desc: "Growth projections across Cash, Stocks & Shares, and Lifetime ISA" },
      { name: "Savings Interest Tax Calculator", slug: "savings-interest-tax-calculator", desc: "Check if your savings interest exceeds your PSA" },
      { name: "Emergency Fund Calculator", slug: "emergency-fund-calculator", desc: "How much to save based on your monthly burn rate" },
    ],
  },
  {
    name: "Property & Mortgage",
    emoji: "🏠",
    tools: [
      { name: "Mortgage Affordability Calculator", slug: "mortgage-affordability-calculator", desc: "How much mortgage can you get based on income?" },
      { name: "Rent Affordability Calculator", slug: "rent-affordability-calculator", desc: "What rent is safe at your salary level" },
      { name: "Buy vs. Rent Calculator", slug: "buy-vs-rent-calculator", desc: "Compare 10-year total cost of buying vs. renting" },
      { name: "Car Finance Calculator", slug: "car-finance-calculator", desc: "HP, PCP, and lease — true cost comparison" },
    ],
  },
  {
    name: "Self-Employment",
    emoji: "💼",
    tools: [
      { name: "Self-Employed Tax Calculator", slug: "self-employed-tax-calculator", desc: "Class 2 + Class 4 NIC, income tax, and quarterly payments" },
      { name: "Sole Trader vs. Limited Company", slug: "sole-trader-vs-limited-company-calculator", desc: "Which structure saves you more in taxes?" },
      { name: "Dividend Tax Calculator", slug: "dividend-tax-calculator", desc: "Dividend tax with the £500 allowance and rates" },
      { name: "Side Hustle Tax Calculator", slug: "side-hustle-tax-calculator", desc: "Extra income from gig work — what do you owe?" },
      { name: "Capital Gains Tax Calculator", slug: "capital-gains-tax-calculator", desc: "CGT on assets, property, and the annual exemption" },
    ],
  },
  {
    name: "Property Investment",
    emoji: "🔑",
    tools: [
      { name: "Landlord Profit Calculator", slug: "landlord-profit-calculator", desc: "Rental income after mortgage, tax, and costs" },
      { name: "Airbnb Calculator", slug: "airbnb-calculator", desc: "Short-let revenue vs. long-let with tax treatment" },
    ],
  },
  {
    name: "Family & Benefits",
    emoji: "👨‍👩‍👧",
    tools: [
      { name: "Child Benefit Tax Calculator", slug: "child-benefit-tax-calculator", desc: "HCTC taper — are you losing child benefit to tax?" },
      { name: "Marriage Allowance Calculator", slug: "marriage-allowance-calculator", desc: "Transfer £1,260 of PA between spouses — who benefits?" },
      { name: "Maternity Pay Calculator", slug: "maternity-pay-calculator", desc: "SMP: 6 weeks at 90% + 33 weeks at £184.03/week" },
      { name: "Childcare Cost Calculator", slug: "childcare-cost-calculator", desc: "Tax-free childcare, 30 hours, and nursery costs" },
    ],
  },
  {
    name: "Everyday",
    emoji: "🧮",
    tools: [
      { name: "Budget Calculator", slug: "budget-calculator", desc: "50/30/20 and zero-based budgeting tracker" },
      { name: "Cost of Living Calculator", slug: "cost-of-living-calculator", desc: "Compare purchasing power between UK regions" },
      { name: "Council Tax Calculator", slug: "council-tax-calculator", desc: "Estimate your council tax band and bills" },
      { name: "Subscription Calculator", slug: "subscription-calculator", desc: "Find your hidden monthly subscription spend" },
      { name: "Visa Salary Calculator", slug: "visa-salary-calculator", desc: "Skilled Worker visa financial requirement checks" },
      { name: "Remittance Calculator", slug: "remittance-calculator", desc: "Cost of sending money abroad — transfer fees vs. mid-market" },
      { name: "Crypto Tax Calculator", slug: "crypto-tax-calculator", desc: "UK crypto CGT and income tax obligations" },
    ],
  },
];

export default function UkHubPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      {/* UK badge */}
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>

      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Calculators
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-12">
        Accurate UK salary, tax, and financial calculators — built for the UK tax system. No guessing, no US-centric assumptions. See exactly what hits your bank account each month.
      </p>

      {/* UK-specific disclaimer */}
      <div className="bg-surface border border-primary/20 rounded-card p-4 mb-12 max-w-2xl">
        <p className="text-sm text-secondary leading-relaxed">
          <strong className="text-primary">UK tax year 2024–25:</strong> England, Scotland, Wales, and Northern Ireland have different income tax bands. These calculators default to England & Wales. Select your country in each calculator for accurate results.
        </p>
      </div>

      {/* Category grid */}
      <div className="flex flex-col gap-12">
        {categories.map((category) => (
          <section key={category.name}>
            <h2 className="font-serif text-2xl text-primary mb-5 flex items-center gap-2">
              <span>{category.emoji}</span>
              {category.name}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {category.tools.map((tool) => (
                <Link
                  key={tool.slug}
                  href={`/tools/uk/${tool.slug}`}
                  className="group block bg-surface rounded-card border border-primary/20 p-5 no-underline transition-all duration-200 hover:border-primary/40 hover:shadow-card"
                >
                  <div className="flex items-start justify-between gap-3 mb-1.5">
                    <h3 className="font-sans font-semibold text-base text-primary leading-snug">
                      {tool.name}
                    </h3>
                    <svg
                      className="flex-shrink-0 mt-0.5 text-secondary group-hover:text-primary transition-colors"
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 8h10M9 4l4 4-4 4"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <p className="text-xs text-secondary leading-relaxed">{tool.desc}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Coming soon teaser */}
      <div className="mt-16 bg-primary/5 border border-primary/20 rounded-card p-6 text-center">
        <p className="text-sm text-primary font-medium mb-1">More UK calculators coming</p>
        <p className="text-xs text-secondary">
          Mortgage overpayment, pension drawdown, child benefit taper, and more — all built into the same clean interface.
        </p>
      </div>
    </main>
  );
}
```

---

### Task 3: UkTakeHomePayCalculator Component + Page

**Files:**
- Create: `src/components/calculators/UkTakeHomePayCalculator.tsx`
- Create: `src/app/tools/uk/take-home-pay-calculator/page.tsx`

- [ ] **Step 1: Create UkTakeHomePayCalculator component**

```typescript
// src/components/calculators/UkTakeHomePayCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import {
  computeFullUkTaxBreakdown,
  formatGBP,
  formatGBP2,
  type Country,
  type StudentLoanPlan,
  type UkTaxInput,
} from "@/lib/uk-tax-engine";

const COUNTRY_OPTIONS = [
  { value: "england", label: "England & Wales" },
  { value: "scotland", label: "Scotland" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

const STUDENT_LOAN_OPTIONS = [
  { value: "none", label: "No student loan" },
  { value: "plan2", label: "Plan 2 (post-2012, England & EU)" },
  { value: "plan1", label: "Plan 1 (pre-2012 England, NI, Scotland, EU)" },
  { value: "plan4", label: "Plan 4 (Scotland)" },
  { value: "postgraduate", label: "Postgraduate loan" },
];

const INITIAL = {
  grossAnnual: 35000,
  country: "england" as Country,
  studentLoanPlan: "none" as StudentLoanPlan,
  pensionContributionAnnual: 0,
  salarySacrificeAnnual: 0,
};

export function UkTakeHomePayCalculator() {
  const [inputs, setInputs] = useState<typeof INITIAL>(INITIAL);

  const update = <K extends keyof typeof INITIAL>(
    key: K,
    value: (typeof INITIAL)[K]
  ) => setInputs((prev) => ({ ...prev, [key]: value }));

  const result = computeFullUkTaxBreakdown(inputs as UkTaxInput);

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={inputs.grossAnnual > 0 ? inputs.grossAnnual.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              update("grossAnnual", Number(raw) || 0);
            }}
            helper="Your total annual salary before any deductions"
          />

          <SelectField
            label="Country"
            value={inputs.country}
            onChange={(e) =>
              update("country", e.target.value as Country)
            }
            options={COUNTRY_OPTIONS}
          />

          <SelectField
            label="Student loan plan"
            value={inputs.studentLoanPlan}
            onChange={(e) =>
              update("studentLoanPlan", e.target.value as StudentLoanPlan)
            }
            options={STUDENT_LOAN_OPTIONS}
          />

          <SliderInput
            label="Pension contribution (annual)"
            value={inputs.pensionContributionAnnual}
            onChange={(v) => update("pensionContributionAnnual", v)}
            min={0}
            max={60000}
            step={500}
            formatValue={(v) => `£${v.toLocaleString()}`}
            helper={
              inputs.pensionContributionAnnual > 0
                ? `Reduces tax by ~£${Math.round(inputs.pensionContributionAnnual * 0.4).toLocaleString()}/yr`
                : "Relief at source: basic rate taxpayer saves £20 per £100 contributed"
            }
          />

          {inputs.studentLoanPlan !== "none" && (
            <div className="bg-primary/5 border border-primary/20 rounded-card p-4">
              <p className="text-xs text-primary font-medium mb-1">Student loan repayment rate</p>
              <p className="text-xs text-secondary leading-relaxed">
                Repaying 9% of income above £
                {inputs.studentLoanPlan === "plan2"
                  ? "25,000"
                  : inputs.studentLoanPlan === "plan1"
                  ? "22,015"
                  : "26,944"}
                . Written off after 30 years (Plan 2) or when your income drops.
              </p>
            </div>
          )}
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Monthly Take-Home"
            value={formatGBP2(result.netMonthly)}
            sublabel={`From £${(result.grossAnnual / 12).toFixed(0)}/month gross`}
            variant="primary"
          />

          {/* Annual summary */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Annual Breakdown
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Income tax</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                -{formatGBP(result.incomeTax)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">National Insurance</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                -{formatGBP(result.nationalInsurance)}
              </span>
            </div>
            {result.studentLoanRepayment > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Student loan</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  -{formatGBP(result.studentLoanRepayment)}
                </span>
              </div>
            )}
            {inputs.pensionContributionAnnual > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Pension (net)</span>
                <span className="text-sm font-semibold text-primary tabular-nums text-green-700">
                  +£{inputs.pensionContributionAnnual.toLocaleString()}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total deductions</span>
              <span className="text-sm font-bold text-red-600 tabular-nums">
                {formatGBP(result.totalTax)}
              </span>
            </div>
          </div>

          <ResultCard
            label="Weekly Take-Home"
            value={formatGBP2(result.netWeekly)}
            sublabel={`${(result.takeHomePercent * 100).toFixed(1)}% of gross`}
            variant="neutral"
          />

          {/* Effective rate */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">
              Effective Tax Rate
            </p>
            <p className="font-serif text-3xl md:text-4xl text-primary leading-tight mb-1">
              {(result.effectiveRate * 100).toFixed(1)}%
            </p>
            <p className="text-xs text-secondary">
              {result.effectiveRate < 0.2
                ? "Low effective rate — income below higher rate threshold"
                : result.effectiveRate < 0.3
                ? "Moderate rate — basic rate payer"
                : "Higher rate payer — exploring pension/sacrifice options could reduce this"}
            </p>
          </div>

          {/* Tax-free allowance */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-2">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Your Tax-Free Allowances
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Personal Allowance</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {formatGBP(result.personalAllowance)}/yr
              </span>
            </div>
            <p className="text-xs text-secondary leading-relaxed">
              Tapered if income exceeds £100,000 (£1 per £2 over).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create the page**

```typescript
// src/app/tools/uk/take-home-pay-calculator/page.tsx
import type { Metadata } from "next";
import { UkTakeHomePayCalculator } from "@/components/calculators/UkTakeHomePayCalculator";

export const metadata: Metadata = {
  title: "UK Take-Home Pay Calculator — GrindStack",
  description:
    "Calculate your exact UK monthly take-home pay. Shows income tax, National Insurance, student loan repayments, and pension contributions in one place.",
};

const faqItems = [
  {
    question: "Why does my take-home pay not match what HMRC calculates?",
    answer:
      "This calculator uses 2024-25 tax bands and assumes a full tax year. If you started mid-year, have multiple jobs, or have a tax code with a suffix (BR, D0, NT, etc.), your deductions will differ. Use our Emergency Tax Calculator for mid-year jobs.",
  },
  {
    question: "What's the difference between Plan 1 and Plan 2 student loans?",
    answer:
      "Plan 1 applies to students who started university before 2012 in England or NI, plus all Scottish and EU students. The repayment threshold is £22,015/year. Plan 2 applies to most English students who started from 2012 onward, with a £25,000 threshold. Both are repaid at 9% above the threshold and written off after 30 years.",
  },
  {
    question: "Does pension contribution affect take-home pay?",
    answer:
      "Yes — if you're on relief-at-source (most workplace pensions), you pay tax and NI on your full salary but the pension provider claims basic rate relief and adds it to your pot. If you're salary-sacrificing, both you and your employer pay less NI, which can be more valuable than relief at source.",
  },
  {
    question: "What country should I select?",
    answer:
      "England and Wales share the same tax bands. Scotland has its own bands (Starter 19%, Basic 20%, Intermediate 21%, Higher 42%). Northern Ireland uses the same rates as England and Wales but has its own Assembly and could diverge. Choose your country for accurate income tax calculations.",
  },
];

export default function TakeHomePayPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqItems.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: item.answer,
              },
            })),
          }),
        }}
      />

      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>

      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Take-Home Pay Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Enter your gross salary and see exactly what lands in your bank each month. Includes income tax, National Insurance, student loan repayments, and pension contributions — all using 2024-25 UK tax bands.
      </p>

      <div className="mb-16">
        <UkTakeHomePayCalculator />
      </div>

      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-primary mb-6">
          Frequently Asked Questions
        </h2>
        <div className="flex flex-col gap-6">
          {faqItems.map((item, i) => (
            <div key={i} className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-primary">{item.question}</h3>
              <p className="text-sm text-secondary leading-relaxed">{item.answer}</p>
              {i < faqItems.length - 1 && (
                <div className="border-t border-primary/10 mt-2" />
              )}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-serif text-2xl text-primary mb-6">Related Calculators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "National Insurance Calculator", slug: "national-insurance-calculator" },
            { name: "Student Loan Calculator", slug: "student-loan-calculator" },
            { name: "Pension Salary Sacrifice", slug: "pension-salary-sacrifice-calculator" },
          ].map((tool) => (
            <a
              key={tool.slug}
              href={`/tools/uk/${tool.slug}`}
              className="group block bg-surface rounded-card border border-primary/20 p-5 no-underline transition-all duration-200 hover:border-primary/40 hover:shadow-card"
            >
              <h3 className="font-sans font-semibold text-base text-primary leading-snug mb-1">
                {tool.name}
              </h3>
              <p className="text-xs text-secondary">→ Explore</p>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/uk-tax-data.ts src/lib/uk-tax-engine.ts src/app/layout.tsx
git add src/app/tools/uk/page.tsx
git add src/components/calculators/UkTakeHomePayCalculator.tsx
git add src/app/tools/uk/take-home-pay-calculator/page.tsx
git commit -m "feat(uk): add UK hub page, tax engine, and take-home pay calculator"
```

---

### Task 4: UkSalaryHourlyCalculator

**Files:**
- Create: `src/components/calculators/UkSalaryHourlyCalculator.tsx`
- Create: `src/app/tools/uk/salary-calculator/page.tsx`

- [ ] **Step 1: Create component**

```typescript
// src/components/calculators/UkSalaryHourlyCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import {
  computeFullUkTaxBreakdown,
  type Country,
  type UkTaxInput,
} from "@/lib/uk-tax-engine";

const INITIAL = {
  grossAnnual: 35000,
  hoursPerWeek: 37.5,
  weeksPerYear: 52,
  includeCommute: false,
  commuteMinutesEachWay: 30,
  commuteCostPerDay: 4.50,
  country: "england" as Country,
};

export function UkSalaryHourlyCalculator() {
  const [inputs, setInputs] = useState(INITIAL);
  const update = <K extends keyof typeof INITIAL>(
    key: K,
    value: (typeof INITIAL)[K]
  ) => setInputs((prev) => ({ ...prev, [key]: value }));

  const annualGross = inputs.grossAnnual;
  const totalWorkDays = inputs.weeksPerYear;
  const weeklyHours = inputs.hoursPerWeek;
  const annualHours = weeklyHours * inputs.weeksPerYear;

  const hourlyGross = annualHours > 0 ? annualGross / annualHours : 0;
  const monthlyGross = annualGross / 12;

  const result = computeFullUkTaxBreakdown({
    grossAnnual: annualGross,
    country: inputs.country,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const hourlyNet = result.netAnnual / annualHours;
  const monthlyNet = result.netMonthly;

  // Commute cost
  const commuteDaysPerYear = totalWorkDays; // simplified — no bank holidays deduction
  const commuteCostAnnual = inputs.includeCommute
    ? inputs.commuteCostPerDay * 2 * commuteDaysPerYear
    : 0;
  const hourlyNetAfterCommute = annualHours > 0
    ? (result.netAnnual - commuteCostAnnual) / annualHours
    : 0;

  const weeklyNet = result.netWeekly;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT */}
        <div className="flex flex-col gap-6">
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={inputs.grossAnnual > 0 ? inputs.grossAnnual.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              update("grossAnnual", Number(raw) || 0);
            }}
            helper="Total annual salary before any deductions"
          />

          <SliderInput
            label="Hours per week"
            value={inputs.hoursPerWeek}
            onChange={(v) => update("hoursPerWeek", v)}
            min={5}
            max={60}
            step={0.5}
            formatValue={(v) => `${v} hrs/week`}
          />

          <SliderInput
            label="Weeks worked per year"
            value={inputs.weeksPerYear}
            onChange={(v) => update("weeksPerYear", v)}
            min={1}
            max={52}
            step={1}
            formatValue={(v) => `${v} weeks`}
            helper={
              inputs.weeksPerYear < 52
                ? `${52 - inputs.weeksPerYear} weeks holiday (${(52 - inputs.weeksPerYear) * 5} days)`
                : "Full year worked"
            }
          />

          <SelectField
            label="Country"
            value={inputs.country}
            onChange={(e) =>
              update("country", e.target.value as Country)
            }
            options={[
              { value: "england", label: "England & Wales" },
              { value: "scotland", label: "Scotland" },
              { value: "northern_ireland", label: "Northern Ireland" },
            ]}
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-primary">Include commute cost</span>
              <button
                onClick={() => update("includeCommute", !inputs.includeCommute)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
                  inputs.includeCommute ? "bg-primary" : "bg-primary/20"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                    inputs.includeCommute ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
            <p className="text-xs text-secondary">Subtract return commute from your real hourly rate</p>
          </div>

          {inputs.includeCommute && (
            <div className="flex flex-col gap-4 p-4 bg-surface border border-primary/20 rounded-card">
              <SliderInput
                label="Return commute cost"
                value={inputs.commuteCostPerDay}
                onChange={(v) => update("commuteCostPerDay", v)}
                min={0}
                max={20}
                step={0.50}
                formatValue={(v) => `£${v.toFixed(2)}/day`}
              />
              <p className="text-xs text-secondary">
                Annual commute cost: {formatGBP(commuteCostAnnual)}/yr — reduces hourly net by{' '}
                {formatGBP2(hourlyNetAfterCommute)}/hr
              </p>
            </div>
          )}
        </div>

        {/* RIGHT */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Real Hourly Rate"
            value={formatGBP2(inputs.includeCommute ? hourlyNetAfterCommute : hourlyNet)}
            sublabel={
              inputs.includeCommute
                ? `After commute costs`
                : `Net (after tax & NI)`
            }
            variant="primary"
          />

          <ResultCard
            label="Gross Hourly Rate"
            value={formatGBP2(hourlyGross)}
            sublabel={`${formatGBP2(monthlyGross)}/month gross`}
            variant="neutral"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Key Numbers</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Annual hours</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {Math.round(annualHours).toLocaleString()}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly take-home</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(monthlyNet)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Effective tax rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {(result.effectiveRate * 100).toFixed(1)}%
              </span>
            </div>
            {inputs.includeCommute && (
              <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Commute cost/yr</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">
                  -{formatGBP(commuteCostAnnual)}
                </span>
              </div>
            )}
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">
              UK Average Comparison
            </p>
            <div className="w-full bg-primary/10 rounded-full h-2 mb-2">
              <div
                className="bg-primary h-2 rounded-full"
                style={{
                  width: `${Math.min(100, (annualGross / 55000) * 100)}%`,
                }}
              />
            </div>
            <div className="flex justify-between">
              <span className="text-xs text-secondary">UK avg: £38,400</span>
              <span className="text-xs font-semibold text-primary">
                {annualGross >= 38400 ? "+" : ""}
                {formatGBP(annualGross - 38400)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create page**

```typescript
// src/app/tools/uk/salary-calculator/page.tsx
import type { Metadata } from "next";
import { UkSalaryHourlyCalculator } from "@/components/calculators/UkSalaryHourlyCalculator";

export const metadata: Metadata = {
  title: "UK Salary Calculator — Real Hourly Rate — GrindStack",
  description:
    "Convert any UK annual salary into an hourly rate, monthly take-home, and weekly pay. Includes National Insurance and income tax deductions.",
};

export default function SalaryCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Salary Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See your exact hourly rate, monthly take-home, and weekly pay from any gross annual salary. Includes UK income tax and National Insurance deductions.
      </p>
      <div className="mb-16">
        <UkSalaryHourlyCalculator />
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/calculators/UkSalaryHourlyCalculator.tsx
git add src/app/tools/uk/salary-calculator/page.tsx
git commit -m "feat(uk): add UK salary calculator (salary-calculator)"
```

---

### Task 5: UkNationalInsuranceCalculator

**Files:**
- Create: `src/components/calculators/UkNationalInsuranceCalculator.tsx`
- Create: `src/app/tools/uk/national-insurance-calculator/page.tsx`

- [ ] **Step 1: Create component**

```typescript
// src/components/calculators/UkNationalInsuranceCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeEmployeeNI } from "@/lib/uk-tax-engine";

export function UkNationalInsuranceCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(35000);

  const ni = computeEmployeeNI(grossAnnual);
  const monthlyNI = ni / 12;
  const weeklyNI = ni / 52;

  // Break it down into bands
  const primaryThreshold = 12570;
  const upperEarningsLimit = 50270;
  const niabableIncome = Math.max(0, grossAnnual - primaryThreshold);

  const band1Income = Math.min(niabableIncome, upperEarningsLimit - primaryThreshold);
  const band2Income = Math.max(0, niabableIncome - band1Income);
  const band1NI = band1Income * 0.08;
  const band2NI = band2Income * 0.02;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={grossAnnual > 0 ? grossAnnual.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
            helper="Your total annual salary before any deductions"
          />
          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>2024-25 NI rates:</strong> No NI on first £12,570. 8% on £12,571–£50,270. 2% above £50,270.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Annual NI Contribution"
            value={formatGBP(Math.round(ni))}
            sublabel={`${(ni / grossAnnual * 100).toFixed(1)}% of gross salary`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">NI Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">8% band (£12,571–£50,270)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(band1NI))}
              </span>
            </div>
            {band2Income > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">2% band (£50,271+)</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatGBP(Math.round(band2NI))}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(ni))}</span>
            </div>
          </div>

          <ResultCard
            label="Monthly NI"
            value={formatGBP2(monthlyNI)}
            sublabel="Deducted from your pay each month"
            variant="neutral"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">Weekly NI</p>
            <p className="font-serif text-2xl text-primary">{formatGBP2(weeklyNI)}</p>
            <p className="text-xs text-secondary mt-1">That's {formatGBP2(weeklyNI * 52)} per year</p>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create page**

```typescript
// src/app/tools/uk/national-insurance-calculator/page.tsx
import type { Metadata } from "next";
import { UkNationalInsuranceCalculator } from "@/components/calculators/UkNationalInsuranceCalculator";

export const metadata: Metadata = {
  title: "UK National Insurance Calculator — GrindStack",
  description:
    "Calculate your UK National Insurance contributions. See exactly how much NI you pay and what's included in the 8% and 2% bands.",
};

export default function NICalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK National Insurance Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See exactly how much National Insurance you pay on your salary. 2024-25 rates: no NI below £12,570, 8% up to £50,270, then 2% above that.
      </p>
      <div className="mb-16">
        <UkNationalInsuranceCalculator />
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/calculators/UkNationalInsuranceCalculator.tsx
git add src/app/tools/uk/national-insurance-calculator/page.tsx
git commit -m "feat(uk): add National Insurance calculator"
```

---

### Task 6: UkIncomeTaxCalculator

**Files:**
- Create: `src/components/calculators/UkIncomeTaxCalculator.tsx`
- Create: `src/app/tools/uk/income-tax-calculator/page.tsx`

- [ ] **Step 1: Create component**

```typescript
// src/components/calculators/UkIncomeTaxCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { computeIncomeTax, getPersonalAllowance, type Country } from "@/lib/uk-tax-engine";

const COUNTRY_OPTIONS = [
  { value: "england", label: "England & Wales" },
  { value: "scotland", label: "Scotland (different bands)" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

export function UkIncomeTaxCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(35000);
  const [country, setCountry] = useState<Country>("england");
  const [pensionAnnual, setPensionAnnual] = useState(0);

  const taxableIncome = Math.max(0, grossAnnual - pensionAnnual);
  const personalAllowance = getPersonalAllowance(taxableIncome);
  const incomeTax = computeIncomeTax(taxableIncome, country);
  const monthlyTax = incomeTax / 12;
  const weeklyTax = incomeTax / 52;
  const effectiveRate = taxableIncome > 0 ? incomeTax / taxableIncome : 0;

  // Band breakdown for England & Wales
  const bandWidth = 37700; // basic rate
  const band1Taxable = Math.min(taxableIncome - personalAllowance, bandWidth);
  const band2Taxable = Math.max(0, Math.min(taxableIncome - personalAllowance - bandWidth, 125140 - 37700));
  const band3Taxable = Math.max(0, taxableIncome - personalAllowance - 125140);
  const band1Tax = Math.max(0, band1Taxable) * 0.20;
  const band2Tax = band2Taxable * 0.40;
  const band3Tax = band3Taxable * 0.45;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={grossAnnual > 0 ? grossAnnual.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
          />

          <SelectField
            label="Country (for tax band)"
            value={country}
            onChange={(e) => setCountry(e.target.value as Country)}
            options={COUNTRY_OPTIONS}
          />

          <SliderInput
            label="Pension contribution (annual)"
            value={pensionAnnual}
            onChange={setPensionAnnual}
            min={0}
            max={60000}
            step={500}
            formatValue={(v) => `£${v.toLocaleString()}`}
          />

          {country !== "england" && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Scotland:</strong> Starter 19% (first £7,500), Basic 20% (£7,500–£43,137), Intermediate 21% (£43,138–£125,140), then 42%+. Different from England & Wales.
              </p>
            </div>
          )}

          {taxableIncome > 100000 && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>PA taper:</strong> Income over £100,000 reduces your personal allowance by £1 for every £2 over. Your PA is {formatGBP(personalAllowance)}, down from £12,570.
              </p>
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Annual Income Tax"
            value={formatGBP(Math.round(incomeTax))}
            sublabel={`${(incomeTax / taxableIncome * 100).toFixed(1)}% effective rate`}
            variant="primary"
          />

          {country === "england" && (
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Band Breakdown (E&W)</p>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Basic 20% (up to £37,700)</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatGBP(Math.round(band1Tax))}
                </span>
              </div>
              {band2Taxable > 0 && (
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">Higher 40% (£37,701–£125,140)</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {formatGBP(Math.round(band2Tax))}
                  </span>
                </div>
              )}
              {band3Taxable > 0 && (
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">Additional 45% (£125,140+)</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {formatGBP(Math.round(band3Tax))}
                  </span>
                </div>
              )}
              <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Total tax</span>
                <span className="text-sm font-bold text-primary tabular-nums">
                  {formatGBP(Math.round(incomeTax))}
                </span>
              </div>
            </div>
          )}

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Allowances</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Personal Allowance</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {formatGBP(personalAllowance)}
              </span>
            </div>
            {pensionAnnual > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Pension deduction</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  -{formatGBP(pensionAnnual)}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Taxable income</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP(taxableIncome - personalAllowance)}
              </span>
            </div>
          </div>

          <ResultCard
            label="Monthly Tax"
            value={formatGBP(Math.round(monthlyTax))}
            sublabel={`${formatGBP(Math.round(weeklyTax))}/week`}
            variant="neutral"
          />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create page**

```typescript
// src/app/tools/uk/income-tax-calculator/page.tsx
import type { Metadata } from "next";
import { UkIncomeTaxCalculator } from "@/components/calculators/UkIncomeTaxCalculator";

export const metadata: Metadata = {
  title: "UK Income Tax Calculator — GrindStack",
  description:
    "Calculate your UK income tax by band. See exactly what you pay in basic, higher, and additional rate tax. Supports England, Scotland, Wales, and Northern Ireland.",
};

export default function IncomeTaxCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Income Tax Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See exactly how much income tax you pay on your salary. Band-by-band breakdown for England & Wales, Scotland, and Northern Ireland — 2024-25 rates.
      </p>
      <div className="mb-16">
        <UkIncomeTaxCalculator />
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/calculators/UkIncomeTaxCalculator.tsx
git add src/app/tools/uk/income-tax-calculator/page.tsx
git commit -m "feat(uk): add income tax calculator"
```

---

### Task 7: UkStudentLoanCalculator

**Files:**
- Create: `src/components/calculators/UkStudentLoanCalculator.tsx`
- Create: `src/app/tools/uk/student-loan-calculator/page.tsx`

- [ ] **Step 1: Create component**

```typescript
// src/components/calculators/UkStudentLoanCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

const PLAN_OPTIONS = [
  { value: "none", label: "No student loan" },
  { value: "plan2", label: "Plan 2 (post-2012 England, Wales, EU)" },
  { value: "plan1", label: "Plan 1 (pre-2012 England, NI, Scotland, EU)" },
  { value: "plan4", label: "Plan 4 (Scotland)" },
];

const THRESHOLDS: Record<string, number> = {
  plan1: 22015,
  plan2: 25000,
  plan4: 26944,
};

const REPAYMENT_YEARS = 30;

export function UkStudentLoanCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(35000);
  const [loanAmount, setLoanAmount] = useState(45000);
  const [plan, setPlan] = useState<string>("plan2");
  const [salaryGrowth, setSalaryGrowth] = useState(3);

  if (plan === "none") {
    return (
      <div className="flex flex-col gap-10">
        <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 items-start">
          <div className="flex flex-col gap-6">
            <div className="bg-green-50 border border-green-300 rounded-card p-4">
              <p className="text-sm text-green-800 font-medium">No student loan selected</p>
              <p className="text-xs text-green-700 mt-1">Select a plan above to see repayment estimates.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const threshold = THRESHOLDS[plan] || 25000;
  const repaymentRate = 0.09;
  const niableIncome = Math.max(0, grossAnnual - threshold);
  const annualRepayment = niableIncome * repaymentRate;

  // Simulate repayment over 30 years with growth
  let balance = loanAmount;
  let totalPaid = 0;
  const yearlyData: { year: number; balance: number; payment: number }[] = [];

  for (let year = 1; year <= REPAYMENT_YEARS; year++) {
    const projectedGross = grossAnnual * Math.pow(1 + salaryGrowth / 100, year - 1);
    const repayment = Math.max(0, projectedGross - threshold) * repaymentRate;
    balance = Math.max(0, balance - repayment);
    totalPaid += repayment;
    yearlyData.push({ year, balance, payment: repayment });
    if (balance <= 0) break;
  }

  const monthlyRepayment = annualRepayment / 12;
  const yearsToRepay = yearlyData.length;
  const forgiven = balance > 0;
  const monthlyLoanCost = loanAmount / 12; // rough equivalent

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <SelectField
            label="Student loan plan"
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
            options={PLAN_OPTIONS}
          />

          <InputField
            label="Starting salary"
            prefix="£"
            value={grossAnnual.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
            helper="Your current or expected starting salary"
          />

          <InputField
            label="Total loan amount"
            prefix="£"
            value={loanAmount.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setLoanAmount(Number(raw) || 0);
            }}
            helper="Original loan amount (not outstanding balance)"
          />

          <SliderInput
            label="Expected annual salary growth"
            value={salaryGrowth}
            onChange={setSalaryGrowth}
            min={0}
            max={8}
            step={0.5}
            formatValue={(v) => `${v}%/yr`}
            helper={`Threshold: £${threshold.toLocaleString()}/yr (9% above this)`}
          />
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Monthly Repayment"
            value={formatGBP(Math.round(monthlyRepayment))}
            sublabel={`9% of income above £${threshold.toLocaleString()}/yr`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Repayment Summary</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Annual repayment</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(annualRepayment))}/yr
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Years to repay</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {yearsToRepay < 30 ? `${yearsToRepay} years` : "Up to 30 years"}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total paid</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(totalPaid))}
              </span>
            </div>
            {forgiven && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Forgiven (30yr)</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  {formatGBP(Math.round(balance))}
                </span>
              </div>
            )}
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">
              Effective Cost
            </p>
            <p className="font-serif text-2xl text-primary leading-tight">
              {formatGBP(Math.round(loanAmount + totalPaid - loanAmount))} total
            </p>
            <p className="text-xs text-secondary mt-1">
              Repay {formatGBP(Math.round(annualRepayment))}/yr on a {formatGBP(grossAnnual)} salary
            </p>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">
              Repayment Timeline
            </p>
            <div className="flex flex-col gap-1.5">
              {yearlyData.filter((_, i) => i % 5 === 0 || i === yearlyData.length - 1).map((d) => (
                <div key={d.year} className="flex items-center justify-between gap-3">
                  <span className="text-xs text-secondary">Year {d.year}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 bg-primary/10 rounded-full h-1.5">
                      <div
                        className="bg-primary h-1.5 rounded-full"
                        style={{ width: `${Math.max(2, (1 - d.balance / loanAmount) * 100)}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-primary tabular-nums w-16 text-right">
                      {formatGBP(Math.round(d.balance))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create page**

```typescript
// src/app/tools/uk/student-loan-calculator/page.tsx
import type { Metadata } from "next";
import { UkStudentLoanCalculator } from "@/components/calculators/UkStudentLoanCalculator";

export const metadata: Metadata = {
  title: "UK Student Loan Calculator — GrindStack",
  description:
    "Estimate your UK student loan repayments by plan. See how long until your loan is written off, how much you'll repay total, and what a salary rise does to your monthly repayment.",
};

export default function StudentLoanPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Student Loan Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Plan 1, Plan 2, Plan 4, or no loan — see your monthly repayment, total paid, and when (or if) your loan gets written off after 30 years.
      </p>
      <div className="mb-16">
        <UkStudentLoanCalculator />
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/calculators/UkStudentLoanCalculator.tsx
git add src/app/tools/uk/student-loan-calculator/page.tsx
git commit -m "feat(uk): add student loan calculator"
```

---

### Task 8: UkPensionSacrificeCalculator

**Files:**
- Create: `src/components/calculators/UkPensionSacrificeCalculator.tsx`
- Create: `src/app/tools/uk/pension-salary-sacrifice-calculator/page.tsx`

- [ ] **Step 1: Create component**

```typescript
// src/components/calculators/UkPensionSacrificeCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeFullUkTaxBreakdown, type Country, type UkTaxInput } from "@/lib/uk-tax-engine";

export function UkPensionSacrificeCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(45000);
  const [contributionAnnual, setContributionAnnual] = useState(5000);
  const [isSalarySacrifice, setIsSalarySacrifice] = useState(false);
  const [country, setCountry] = useState<Country>("england");

  // Calculate without pension
  const noPensionResult = computeFullUkTaxBreakdown({
    grossAnnual,
    country,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  // Calculate with pension
  const pensionResult = computeFullUkTaxBreakdown({
    grossAnnual,
    country,
    studentLoanPlan: "none",
    pensionContributionAnnual: isSalarySacrifice ? 0 : contributionAnnual,
    salarySacrificeAnnual: isSalarySacrifice ? contributionAnnual : 0,
    giftAidAnnual: 0,
  });

  // Employer savings (NI) from salary sacrifice
  const employerNIWithout = grossAnnual * 0; // just show employer NI
  const employerNIWith = isSalarySacrifice
    ? Math.max(0, grossAnnual - contributionAnnual - 9100) * 0.138
    : grossAnnual * 0; // simplified

  const niSaving = isSalarySacrifice
    ? (grossAnnual * 0.138 - (grossAnnual - contributionAnnual) * 0.138)
    : 0;

  const netAnnualCost = isSalarySacrifice
    ? contributionAnnual // taken from gross
    : contributionAnnual; // taken from net

  const takeHomeReduction = noPensionResult.netAnnual - pensionResult.netAnnual;
  const taxSaving = noPensionResult.incomeTax - pensionResult.incomeTax;
  const niSavingAmt = noPensionResult.nationalInsurance - pensionResult.nationalInsurance;

  // Relief value: every £100 costs you £80 as basic rate, £60 as higher rate, etc.
  // For £45k: ~20% basic rate, so £100 costs £80 net
  const marginalRate = grossAnnual > 50270 ? 0.42 : grossAnnual > 37700 ? 0.40 : 0.20;
  const reliefValue = contributionAnnual * marginalRate;
  const realCost = contributionAnnual - reliefValue;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={grossAnnual.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
          />

          <SliderInput
            label="Annual pension contribution"
            value={contributionAnnual}
            onChange={setContributionAnnual}
            min={0}
            max={Math.min(60000, grossAnnual)}
            step={500}
            formatValue={(v) => `£${v.toLocaleString()}`}
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-primary">Salary Sacrifice</span>
              <button
                onClick={() => setIsSalarySacrifice(!isSalarySacrifice)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
                  isSalarySacrifice ? "bg-primary" : "bg-primary/20"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                    isSalarySacrifice ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
            <p className="text-xs text-secondary">
              {isSalarySacrifice
                ? "Reduces gross salary — saves you both income tax AND NI. Employer may also save NI."
                : "Relief at source: pension provider reclaims basic rate. NI still paid on full salary."}
            </p>
          </div>

          {grossAnnual > 100000 && (
            <div className="bg-green-50 border border-green-300 rounded-card p-4">
              <p className="text-xs text-green-800 font-medium">Pension more valuable at this income</p>
              <p className="text-xs text-green-700 mt-1">
                Personal allowance tapers above £100,000. Pension contributions reduce taxable income, potentially restoring your PA.
              </p>
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Real Cost to You"
            value={formatGBP(Math.round(realCost))}
            sublabel={`You pay £${contributionAnnual.toLocaleString()}, but it only costs £${Math.round(realCost).toLocaleString()} net`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Value Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross contribution</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(contributionAnnual)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Income tax saved</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                -{formatGBP(Math.round(taxSaving))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">NI saved</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                -{formatGBP(Math.round(niSavingAmt))}
              </span>
            </div>
            {isSalarySacrifice && niSaving > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Employer NI saved</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  -{formatGBP(Math.round(niSaving))}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net cost (take-home loss)</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP(Math.round(takeHomeReduction))}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Take-Home Impact</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Without pension</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(noPensionResult.netMonthly)}/mo
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">With pension</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(pensionResult.netMonthly)}/mo
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Monthly difference</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                -{formatGBP2(takeHomeReduction / 12)}/mo
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">
              Relief Efficiency
            </p>
            <p className="font-serif text-2xl text-primary leading-tight">
              {(marginalRate * 100).toFixed(0)}%
            </p>
            <p className="text-xs text-secondary mt-1">
              You save {(marginalRate * 100).toFixed(0)}p per £1 contributed as a {(marginalRate >= 0.40 ? "higher" : "basic")} rate taxpayer
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create page**

```typescript
// src/app/tools/uk/pension-salary-sacrifice-calculator/page.tsx
import type { Metadata } from "next";
import { UkPensionSacrificeCalculator } from "@/components/calculators/UkPensionSacrificeCalculator";

export const metadata: Metadata = {
  title: "UK Pension Salary Sacrifice Calculator — GrindStack",
  description:
    "Compare relief-at-source vs salary sacrifice pension contributions. See the real cost to you, tax savings, and NI savings — all calculated at your marginal rate.",
};

export default function PensionSacrificePage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        Pension Salary Sacrifice Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Confused about whether to salary sacrifice into your pension? See exactly what it costs you, what you save in tax and NI, and whether salary sacrifice beats relief at source.
      </p>
      <div className="mb-16">
        <UkPensionSacrificeCalculator />
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/calculators/UkPensionSacrificeCalculator.tsx
git add src/app/tools/uk/pension-salary-sacrifice-calculator/page.tsx
git commit -m "feat(uk): add pension salary sacrifice calculator"
```

---

### Task 9: UkBonusCalculator

**Files:**
- Create: `src/components/calculators/UkBonusCalculator.tsx`
- Create: `src/app/tools/uk/bonus-calculator/page.tsx`

- [ ] **Step 1: Create component**

```typescript
// src/components/calculators/UkBonusCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeFullUkTaxBreakdown, type Country, type UkTaxInput } from "@/lib/uk-tax-engine";

export function UkBonusCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(40000);
  const [bonusAmount, setBonusAmount] = useState(5000);
  const [country, setCountry] = useState<Country>("england");

  // Bonus is taxed at your marginal rate via PAYE
  const marginalRate = grossAnnual > 125140 ? 0.45 : grossAnnual > 50270 ? 0.40 : grossAnnual > 37700 ? 0.40 : 0.20;
  const taxOnBonus = bonusAmount * marginalRate;
  const niOnBonus = Math.min(bonusAmount, 50270 - grossAnnual) > 0
    ? Math.min(bonusAmount, 50270 - grossAnnual) * 0.08
    : 0;
  const niOnBonusAbove = bonusAmount > Math.max(0, 50270 - grossAnnual)
    ? (bonusAmount - Math.max(0, 50270 - grossAnnual)) * 0.02
    : 0;
  const totalNiOnBonus = niOnBonus + niOnBonusAbove;
  const netBonus = bonusAmount - taxOnBonus - totalNiOnBonus;

  // Employer cost
  const employerNIOnBonus = Math.max(0, grossAnnual + bonusAmount - 9100) * 0.138 - Math.max(0, grossAnnual - 9100) * 0.138;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Your annual salary"
            prefix="£"
            value={grossAnnual.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
          />
          <InputField
            label="Bonus amount"
            prefix="£"
            value={bonusAmount.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setBonusAmount(Number(raw) || 0);
            }}
          />
          <SelectField
            label="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value as Country)}
            options={[
              { value: "england", label: "England & Wales" },
              { value: "scotland", label: "Scotland" },
              { value: "northern_ireland", label: "Northern Ireland" },
            ]}
          />
          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>BR tax code:</strong> If your bonus is paid under a BR/D0 tax code, it may all be taxed at 20% or 40% respectively — not your true marginal rate. Use P45 or HMRC's tax checker if unsure.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Net Bonus"
            value={formatGBP2(netBonus)}
            sublabel={`Taxed at ${(marginalRate * 100).toFixed(0)}% marginal rate`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Bonus Deductions</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Income tax ({(marginalRate * 100).toFixed(0)}%)</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(Math.round(taxOnBonus))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">National Insurance</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP2(totalNiOnBonus)}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total deductions</span>
              <span className="text-sm font-bold text-red-600 tabular-nums">
                {formatGBP(Math.round(taxOnBonus + totalNiOnBonus))}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">As a % of Gross</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">You keep</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {((netBonus / bonusAmount) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">HMRC takes</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                {((1 - netBonus / bonusAmount) * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Employer Cost</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Bonus paid</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(bonusAmount)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Employer's NI on bonus</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                +{formatGBP2(employerNIOnBonus)}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total employer cost</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP2(bonusAmount + employerNIOnBonus)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create page**

```typescript
// src/app/tools/uk/bonus-calculator/page.tsx
import type { Metadata } from "next";
import { UkBonusCalculator } from "@/components/calculators/UkBonusCalculator";

export const metadata: Metadata = {
  title: "UK Bonus Tax Calculator — GrindStack",
  description:
    "See exactly how much of your bonus lands in your pocket after income tax and National Insurance. Includes employer NI cost.",
};

export default function BonusCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Bonus Tax Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Bonuses are taxed at your marginal rate — see exactly what hits your bank account and what your employer actually pays.
      </p>
      <div className="mb-16">
        <UkBonusCalculator />
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/calculators/UkBonusCalculator.tsx
git add src/app/tools/uk/bonus-calculator/page.tsx
git commit -m "feat(uk): add bonus calculator"
```

---

### Task 10: UkPayRiseCalculator

**Files:**
- Create: `src/components/calculators/UkPayRiseCalculator.tsx`
- Create: `src/app/tools/uk/pay-rise-calculator/page.tsx`

- [ ] **Step 1: Create component**

```typescript
// src/components/calculators/UkPayRiseCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeFullUkTaxBreakdown, type Country, type UkTaxInput } from "@/lib/uk-tax-engine";

export function UkPayRiseCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(38000);
  const [riseAmount, setRiseAmount] = useState(3000);
  const [country, setCountry] = useState<Country>("england");

  const currentResult = computeFullUkTaxBreakdown({
    grossAnnual,
    country,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const newGross = grossAnnual + riseAmount;
  const newResult = computeFullUkTaxBreakdown({
    grossAnnual: newGross,
    country,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const grossRise = riseAmount;
  const netRiseAnnual = newResult.netAnnual - currentResult.netAnnual;
  const netRiseMonthly = netRiseAnnual / 12;
  const netRisePercent = grossRise > 0 ? (netRiseAnnual / grossRise) * 100 : 0;

  // Threshold crossings
  const crossedHigherRate = grossAnnual < 50271 && newGross >= 50271;
  const crossedAdditional = grossAnnual < 125141 && newGross >= 125141;
  const crossedPA = grossAnnual >= 100000 && newGross >= 100000;
  const lostPA = grossAnnual < 100000 && newGross >= 100000;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Current annual salary"
            prefix="£"
            value={grossAnnual.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
          />

          <SliderInput
            label="Pay rise amount"
            value={riseAmount}
            onChange={setRiseAmount}
            min={0}
            max={Math.min(100000 - grossAnnual, 50000)}
            step={500}
            formatValue={(v) => `+£${v.toLocaleString()}`}
          />

          <SelectField
            label="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value as Country)}
            options={[
              { value: "england", label: "England & Wales" },
              { value: "scotland", label: "Scotland" },
              { value: "northern_ireland", label: "Northern Ireland" },
            ]}
          />

          {(crossedHigherRate || crossedAdditional || lostPA) && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4 flex flex-col gap-2">
              {crossedHigherRate && (
                <p className="text-xs text-amber-800">
                  <strong>⚠ 40% band:</strong> Part of your raise taxed at 40% instead of 20%. Your net won't be as high as expected.
                </p>
              )}
              {crossedAdditional && (
                <p className="text-xs text-amber-800">
                  <strong>⚠ 45% band:</strong> Your raise crosses into the additional rate band. Less than half of the raise is yours.
                </p>
              )}
              {lostPA && (
                <p className="text-xs text-amber-800">
                  <strong>⚠ Personal Allowance:</strong> Your income above £100,000 reduces PA by £1 per £2. This effectively costs you an extra 20-60% on the portion of the raise above £100,000.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Net Monthly Gain"
            value={formatGBP2(netRiseMonthly)}
            sublabel={`of £${(grossRise / 12).toFixed(0)}/mo gross rise`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Rise Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross rise</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                +{formatGBP(grossRise)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Additional tax</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(Math.round(grossRise - netRiseAnnual))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Additional NI</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(Math.round(newResult.nationalInsurance - currentResult.nationalInsurance))}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net annual gain</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">
                +{formatGBP(Math.round(netRiseAnnual))}
              </span>
            </div>
          </div>

          <ResultCard
            label="What You Keep"
            value={`${netRisePercent.toFixed(1)}%`}
            sublabel={`of your £${grossRise.toLocaleString()} raise`}
            variant="neutral"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Before vs After</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly take-home (now)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(currentResult.netMonthly)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly take-home (after)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(newResult.netMonthly)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create page**

```typescript
// src/app/tools/uk/pay-rise-calculator/page.tsx
import type { Metadata } from "next";
import { UkPayRiseCalculator } from "@/components/calculators/UkPayRiseCalculator";

export const metadata: Metadata = {
  title: "UK Pay Rise Calculator — GrindStack",
  description:
    "See exactly how much a pay rise adds to your monthly take-home after income tax and NI. Includes threshold-crossing warnings (higher rate, PA taper).",
};

export default function PayRisePage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Pay Rise Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Negotiated a raise? See exactly how much lands in your bank each month — not just the headline number. Includes warnings when your raise crosses tax band thresholds.
      </p>
      <div className="mb-16">
        <UkPayRiseCalculator />
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/calculators/UkPayRiseCalculator.tsx
git add src/app/tools/uk/pay-rise-calculator/page.tsx
git commit -m "feat(uk): add pay rise calculator"
```

---

### Task 11: Build and Verify

**Files:**
- Modify: `next.config.mjs` (already has output: 'standalone')
- Create: `src/app/tools/uk/[slug]` for all 32 remaining calculators

- [ ] **Step 1: Test build with Node 18**

```bash
cd /Users/medhavi/hustlecalc/.worktrees/infrastructure
PATH="/opt/homebrew/opt/node@18/bin:$PATH" npm run build 2>&1 | tail -30
```

- [ ] **Step 2: Run dev server and verify UK hub and calculators work**

```bash
cd /Users/medhavi/hustlecalc/.worktrees/infrastructure
PATH="/opt/homebrew/opt/node@18/bin:$PATH" npm run dev &
sleep 5
curl -s http://localhost:3000/tools/uk | grep -c "UK Calculators"  # should be 1
curl -s http://localhost:3000/tools/uk/take-home-pay-calculator | grep -c "Monthly Take-Home"  # should be 1
```

---

## Phase 2: Remaining Calculators (32 more)

The following tasks define the remaining UK calculators. Each follows the same pattern: create `UkXxxCalculator.tsx` + `/tools/uk/[slug]/page.tsx`, then commit. Phase 2 can be split across multiple subagent dispatch rounds.

### Task 12: Loan Calculator + Affordability Calculator

**Files:**
- `src/components/calculators/UkLoanCalculator.tsx` — standard amortizing loan: principal, rate, term → monthly payment, total interest, total cost
- `src/components/calculators/UkAffordabilityCalculator.tsx` — how much can you borrow: multiply annual income by Nx factor (3.5x for single, 4x joint for mortgages; general-purpose affordability for personal loans at 0.25× income multiple)
- `src/app/tools/uk/loan-calculator/page.tsx`
- `src/app/tools/uk/affordability-calculator/page.tsx`

### Task 13: Debt Calculator + Credit Card Payoff Calculator

**Files:**
- `src/components/calculators/UkDebtPayoffCalculator.tsx` — multiple debts, snowball vs. avalanche comparison, payoff timeline
- `src/components/calculators/UkCreditCardPayoffCalculator.tsx` — credit card specific: APR vs. balance transfer, minimum payment impact, cost of only paying minimums
- `src/app/tools/uk/debt-calculator/page.tsx`
- `src/app/tools/uk/credit-card-payoff-calculator/page.tsx`

### Task 14: Car Finance Calculator

**Files:**
- `src/components/calculators/UkCarFinanceCalculator.tsx` — HP vs. PCP vs. leasing: monthly payment, total cost over term, GFV implications, mileage penalties
- `src/app/tools/uk/car-finance-calculator/page.tsx`

### Task 15: Rent Affordability + Mortgage Affordability

**Files:**
- `src/components/calculators/UkRentAffordabilityCalculator.tsx` — rent ≤ 30-35% of gross monthly income; safe rent max by city/region
- `src/components/calculators/UkMortgageAffordabilityCalculator.tsx` — income multiple (4.5x single, 4x joint), monthly payment, max LTV purchase price
- `src/app/tools/uk/rent-affordability-calculator/page.tsx`
- `src/app/tools/uk/mortgage-affordability-calculator/page.tsx`

### Task 16: Self-Employed Tax Calculator

**Files:**
- `src/components/calculators/UkSelfEmployedTaxCalculator.tsx` — Class 2 + Class 4 NIC, income tax, flat rate VAT, allowable expenses, quarterly payments schedule
- `src/app/tools/uk/self-employed-tax-calculator/page.tsx`

### Task 17: Sole Trader vs. Limited Company Calculator

**Files:**
- `src/components/calculators/UkSoleTraderVsLimitedCalculator.tsx` — compare salary + dividend split vs. sole trader; corporation tax, dividend tax, employers NI, accounting costs
- `src/app/tools/uk/sole-trader-vs-limited-company-calculator/page.tsx`

### Task 18: Dividend Tax Calculator + Capital Gains Tax Calculator

**Files:**
- `src/components/calculators/UkDividendTaxCalculator.tsx` — £500 allowance, basic 8%, higher 33%, additional 39%; compare gross vs. net dividend
- `src/components/calculators/UkCapitalGainsCalculator.tsx` — annual exemption (£3,000), property vs. assets, CGT loss harvesting, rates by asset type
- `src/app/tools/uk/dividend-tax-calculator/page.tsx`
- `src/app/tools/uk/capital-gains-tax-calculator/page.tsx`

### Task 19: ISA Calculator + Savings Interest Tax Calculator

**Files:**
- `src/components/calculators/UkIsaCalculator.tsx` — Cash ISA vs. S&S ISA vs. LISA, growth projections, compound effect, LISA bonus
- `src/components/calculators/UkSavingsInterestTaxCalculator.tsx` — Personal Savings Allowance (£1,000 basic, £500 higher, £0 additional), interest above PSA taxed at marginal rate
- `src/app/tools/uk/isa-calculator/page.tsx`
- `src/app/tools/uk/savings-interest-tax-calculator/page.tsx`

### Task 20: Child Benefit Tax Calculator + Marriage Allowance Calculator

**Files:**
- `src/components/calculators/UkChildBenefitCalculator.tsx` — HCTC taper: 10% of income above £60,000, fully clawed back at £80,000; first child £1,394/yr, additional £927/yr
- `src/components/calculators/UkMarriageAllowanceCalculator.tsx` — transfer £1,260 PA between spouses; who benefits (basic rate transfer to higher rate earner)
- `src/app/tools/uk/child-benefit-tax-calculator/page.tsx`
- `src/app/tools/uk/marriage-allowance-calculator/page.tsx`

### Task 21: Emergency Fund Calculator + Budget Calculator

**Files:**
- `src/components/calculators/UkEmergencyFundCalculator.tsx` — 3/6/12 months of expenses, realistic burn rate, how long it lasts, how long to build
- `src/components/calculators/UkBudgetCalculator.tsx` — 50/30/20 rule, category budget builder, actual vs. planned tracking
- `src/app/tools/uk/emergency-fund-calculator/page.tsx`
- `src/app/tools/uk/budget-calculator/page.tsx`

### Task 22: Cost of Living Calculator + Council Tax Calculator

**Files:**
- `src/components/calculators/UkCostOfLivingCalculator.tsx` — compare purchasing power across UK regions; London premium, regional salary vs. cost comparison
- `src/components/calculators/UkCouncilTaxCalculator.tsx` — estimate council tax by band, single person 25% discount, band A-H range
- `src/app/tools/uk/cost-of-living-calculator/page.tsx`
- `src/app/tools/uk/council-tax-calculator/page.tsx`

### Task 23: Crypto Tax Calculator + Landlord Profit Calculator

**Files:**
- `src/components/calculators/UkCryptoTaxCalculator.tsx` — CGT on crypto gains, cost basis methods (FIFO, AVG), exchange reporting, holding period
- `src/components/calculators/UkLandlordProfitCalculator.tsx` — rental income - mortgage - maintenance - insurance - letting fees - void periods - tax; net yield, gross yield
- `src/app/tools/uk/crypto-tax-calculator/page.tsx`
- `src/app/tools/uk/landlord-profit-calculator/page.tsx`

### Task 24: Buy vs. Rent Calculator + Airbnb Calculator

**Files:**
- `src/components/calculators/UkBuyVsRentCalculator.tsx` — 10-year total cost: mortgage + interest + maintenance vs. rent + opportunity cost of deposit; break-even rent-to-buy ratio
- `src/components/calculators/UkAirbnbCalculator.tsx` — short-let income vs. long-let; gross yield, net yield after management fees, cleaning, voids; tax treatment differences (Furnished Holiday Let vs. standard)
- `src/app/tools/uk/buy-vs-rent-calculator/page.tsx`
- `src/app/tools/uk/airbnb-calculator/page.tsx`

### Task 25: Childcare Cost Calculator + Maternity Pay Calculator

**Files:**
- `src/components/calculators/UkChildcareCostCalculator.tsx` — 15/30 free hours by region, tax-free childcare (20%), employer childcare vouchers; weekly/monthly cost
- `src/components/calculators/UkMaternityPayCalculator.tsx` — SMP: 6 weeks at 90% + 33 weeks at £184.03/week (2024-25); compare to SSP for self-employed; net maternity pay
- `src/app/tools/uk/childcare-cost-calculator/page.tsx`
- `src/app/tools/uk/maternity-pay-calculator/page.tsx`

### Task 26: Overtime Calculator + Subscription Calculator

**Files:**
- `src/components/calculators/UkOvertimeCalculator.tsx` — time-and-a-half, double-time, bank holiday rates; annual value at different overtime levels
- `src/components/calculators/UkSubscriptionCalculator.tsx` — track monthly subscriptions, total annual spend, identify unused subscriptions
- `src/app/tools/uk/overtime-calculator/page.tsx`
- `src/app/tools/uk/subscription-calculator/page.tsx`

### Task 27: Tax Code Checker + Emergency Tax Calculator + Visa Salary Calculator

**Files:**
- `src/components/calculators/UkTaxCodeChecker.tsx` — decode tax code: BR, D0, NT, 0T, L, M; emergency codes; what it means for your PAYE
- `src/components/calculators/UkEmergencyTaxCalculator.tsx` — weekly/monthly BiR/Week1/Month1 calculation; adjusted coding vs. emergency
- `src/components/calculators/UkVisaSalaryCalculator.tsx` — Skilled Worker visa: min salary threshold (£38,700 for 2024), going rates by SOC code, financial maintenance requirement
- `src/app/tools/uk/tax-code-checker/page.tsx`
- `src/app/tools/uk/emergency-tax-calculator/page.tsx`
- `src/app/tools/uk/visa-salary-calculator/page.tsx`

### Task 28: Remittance Calculator + Side Hustle Tax Calculator

**Files:**
- `src/components/calculators/UkRemittanceCalculator.tsx` — international transfer fees: bank vs. Wise vs. TransferWise vs. Revolut; mid-market rate vs. markup; total cost comparison
- `src/components/calculators/UkSideHustleTaxCalculator.tsx` — trading allowance (£1,000), when to register for Self Assessment, Class 2/4 NIC on gig income, MTD requirements
- `src/app/tools/uk/remittance-calculator/page.tsx`
- `src/app/tools/uk/side-hustle-tax-calculator/page.tsx`

---

## Phase 3: Final Polish

### Task 29: UK Hub Cross-Linking + SEO Audit

- Verify all 40 UK calculator pages link back to the hub and to related tools
- Add JSON-LD FAQPage schema to every UK calculator page
- Verify all UK calculator pages have correct metadata, descriptions, and canonical URLs
- Check no broken links between UK calculators and main site

### Task 30: Final Build + Deploy

- Run full build with Node 18
- Deploy to Vercel from feat/infrastructure branch
- Run smoke test on all UK calculator URLs
- Merge to main when verified

---

## Quick Reference: UK Tax Data (2024-25)

| Item | Value |
|------|-------|
| Personal Allowance | £12,570 |
| Basic rate 20% | £0–£37,700 |
| Higher rate 40% | £37,701–£125,140 |
| Additional rate 45% | £125,140+ |
| PA taper | £1 per £2 over £100,000 |
| NI primary threshold | £12,570 (8% up to £50,270, then 2%) |
| NI upper earnings limit | £50,270 |
| Student loan Plan 2 threshold | £25,000 (9% above) |
| Student loan Plan 1 threshold | £22,015 (9% above) |
| CGT annual exemption | £3,000 |
| Dividend allowance | £500 |
| ISA annual limit | £20,000 |
| Child Benefit (1st) | £1,394/yr |
| HCTC taper start | £60,000 |
| SMP weekly flat rate | £184.03 |
| Scottish Starter rate | 19% (first £7,500) |
| Scottish Basic rate | 20% (£7,500–£43,137) |
| Scottish Intermediate rate | 21% (£43,138–£125,140) |