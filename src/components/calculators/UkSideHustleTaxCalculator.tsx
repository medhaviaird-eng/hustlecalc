"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2, getMarginalRate, computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";
import { CLASS4_NI_BANDS, TRADING_ALLOWANCE, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { TaxBreakdownChart } from "@/components/ui/TaxBreakdownChart";
import { clampNumber } from "@/lib/validation";

type BusinessType = "gig" | "delivery" | "creative" | "professional";

const VALID_BUSINESS_TYPES: BusinessType[] = ["gig", "delivery", "creative", "professional"];
const VALID_COUNTRIES: Country[] = ["england", "scotland", "northern_ireland"];

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: "gig", label: "Gig economy (rideshare, task-based)" },
  { value: "delivery", label: "Delivery (food, parcels)" },
  { value: "creative", label: "Creative (design, photography, writing)" },
  { value: "professional", label: "Professional services (consulting, tutoring)" },
];

const COUNTRY_OPTIONS = [
  { value: "england", label: "England & Wales" },
  { value: "scotland", label: "Scotland (different bands)" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

export function UkSideHustleTaxCalculator() {
  const [annualIncome, setAnnualIncome] = useState(5000);
  const [mainEmploymentIncome, setMainEmploymentIncome] = useState(35000);
  const [expenses, setExpenses] = useState(0);
  const [businessType, setBusinessType] = useState<BusinessType>("gig");
  const [hasExpenses, setHasExpenses] = useState(false);
  const [country, setCountry] = useState<Country>("england");

  // Guard against NaN/Infinity in calculations (state setters use clampNumber but calculations bypass it)
  const validAnnualIncome = Number.isFinite(annualIncome) ? Math.max(0, annualIncome) : 0;
  const validMainEmployment = Number.isFinite(mainEmploymentIncome) ? Math.max(0, mainEmploymentIncome) : 0;
  const validExpenses = Number.isFinite(expenses) ? Math.max(0, expenses) : 0;

  // Determine which expenses are actually used
  const actualExpenses = hasExpenses ? validExpenses : 0;

  // Trading allowance vs actual expenses
  const useTradingAllowance = !hasExpenses || validExpenses <= TRADING_ALLOWANCE;
  const deduction = useTradingAllowance ? TRADING_ALLOWANCE : actualExpenses;

  // Taxable profit
  const taxableProfit = Math.max(0, validAnnualIncome - deduction);

  // Must register for Self Assessment if income (before trading allowance) > £1,000
  // or if HMRC has notified you, or if trading as a partnership
  const mustRegister = validAnnualIncome > TRADING_ALLOWANCE;

  // Income tax — side hustle profit taxed at your marginal rate
  // Marginal rate depends on total income (employment + side hustle)
  const totalIncome = validMainEmployment + validAnnualIncome;

  // Calculate side hustle tax using marginal rate approach
  const sideTax = taxableProfit * getMarginalRate(totalIncome, country);

  // Main employment tax breakdown (for context in TaxBreakdownChart)
  const mainEmploymentTax = computeFullUkTaxBreakdown({
    grossAnnual: validMainEmployment,
    country,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  // Class 2 NIC was abolished from April 2024 — self-employed now receive NI credits via State Pension
  // Class 4 NIC — using centralized CLASS4_NI_BANDS
  const class4Lower = Math.max(0, Math.min(taxableProfit, CLASS4_NI_BANDS.upperProfitLimit) - CLASS4_NI_BANDS.lowerProfitLimit);
  const class4Upper = Math.max(0, taxableProfit - CLASS4_NI_BANDS.upperProfitLimit);
  const class4NIC = class4Lower * CLASS4_NI_BANDS.mainRate + class4Upper * CLASS4_NI_BANDS.additionalRate;

  const totalTax = sideTax + class4NIC;
  const netIncome = annualIncome - totalTax;
  const effectiveRate = annualIncome > 0 ? (totalTax / annualIncome) * 100 : 0;

  // Net profit after trading allowance deduction
  const netProfitAfterDeduction = annualIncome - deduction;

  // MTD requirement — if registered, MTD is mandatory for ITSA
  const needsMTD = mustRegister;

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header with gradient */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/[0.03] to-green-50/50 p-6 animate-fade-in-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-br from-green-200/25 to-transparent rounded-full -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-16 h-16 bg-gradient-to-tr from-primary/10 to-transparent rounded-full translate-y-1/2 -translate-x-1/4" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 bg-green-100/20 rounded-full blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-green-500/20 to-green-500/5 flex items-center justify-center shadow-lg border border-green-500/15">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-green-100 text-xs font-medium text-green-700 uppercase tracking-wider">Self Assessment</span>
            </div>
            <h2 className="font-serif text-2xl md:text-3xl text-primary">Side Hustle Tax Calculator</h2>
            <p className="text-sm text-secondary mt-1">Calculate your Self Assessment tax on self-employed income</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
          <InputField
            label="Annual side hustle income (gross)"
            prefix="£"
            value={annualIncome > 0 ? annualIncome.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAnnualIncome(clampNumber(Number(raw) || 0, 0, 100_000_000));
            }}
          />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <InputField
            label="Main employment income (annual)"
            prefix="£"
            value={mainEmploymentIncome > 0 ? mainEmploymentIncome.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setMainEmploymentIncome(clampNumber(Number(raw) || 0, 0, 100_000_000));
            }}
          />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
          <SelectField
            label="Business type"
            value={businessType}
            onChange={(e) => {
              const val = e.target.value as BusinessType;
              setBusinessType(VALID_BUSINESS_TYPES.includes(val) ? val : "gig");
            }}
            options={BUSINESS_TYPES}
          />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '175ms' }}>
          <SelectField
            label="Country (for tax band)"
            value={country}
            onChange={(e) => {
              const val = e.target.value as Country;
              setCountry(VALID_COUNTRIES.includes(val) ? val : "england");
            }}
            options={COUNTRY_OPTIONS}
          />
          </div>

          {country === "scotland" && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Scotland:</strong> Uses Starter 19% (first £2,306), Basic 20% (£2,306–£13,991), Intermediate 21% (£13,992–£25,100), Higher 42% (£25,101–£43,137), then 45%+. Different from England & Wales.
              </p>
            </div>
          )}

          <div className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: '225ms' }}>
            <input
              type="checkbox"
              id="hasExpenses"
              checked={hasExpenses}
              onChange={(e) => setHasExpenses(e.target.checked)}
              className="w-4 h-4 rounded border-primary/30 text-primary focus:ring-primary"
            />
            <label htmlFor="hasExpenses" className="text-sm text-primary font-medium">
              I have actual business expenses (receipts available)
            </label>
          </div>

          {hasExpenses && (
            <div className="animate-slide-up" style={{ animationDelay: '250ms' }}>
            <InputField
              label="Total allowable business expenses"
              prefix="£"
              value={expenses > 0 ? expenses.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setExpenses(clampNumber(Number(raw) || 0, 0, 100_000_000));
              }}
            />
            </div>
          )}

          <div className="animate-fade-in-up rounded-xl border border-primary/20 bg-gradient-to-br from-surface via-primary/[0.02] to-primary/5 p-4 text-xs text-secondary leading-relaxed space-y-2 hover:shadow-md hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '300ms' }}>
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-primary/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary flex-shrink-0">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4M12 8h.01" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Key Facts</p>
            </div>
            <p><strong>Trading allowance (£1,000):</strong> Every UK taxpayer gets a £1,000 tax-free trading allowance. You can use this instead of claiming actual expenses — no receipts needed.</p>
            <p><strong>Self Assessment:</strong> If your side income (before expenses/allowance) exceeds £1,000, you <em>must</em> register for Self Assessment with HMRC by 5 October after the tax year.</p>
            <p><strong>MTD (Making Tax Digital):</strong> Once registered for Income Tax Self Assessment with profits over £10,000, you must keep digital records and submit quarterly reports via MTD-compatible software.</p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <ResultCard
            label="Net income after tax"
            value={formatGBP2(netIncome)}
            sublabel={`${effectiveRate.toFixed(1)}% effective rate`}
            variant="primary"
          />
          </div>

          <div className="animate-fade-in-up rounded-xl border border-primary/20 bg-gradient-to-br from-surface via-primary/[0.02] to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/30 hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Tax on Side Hustle</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Income tax</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                {formatGBP2(sideTax)}
              </span>
            </div>
            {class4NIC > 0.01 && (
              <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-secondary">Class 4 NIC</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">
                  {formatGBP2(class4NIC)}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 mt-1 flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm font-semibold text-primary">Total tax</span>
              <span className="text-sm font-bold text-red-600 tabular-nums">
                {formatGBP2(totalTax)}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '175ms' }}>
            <TaxBreakdownChart
              data={{
                incomeTax: mainEmploymentTax.incomeTax,
                nationalInsurance: mainEmploymentTax.nationalInsurance,
                studentLoan: mainEmploymentTax.studentLoanRepayment,
                pension: 0,
                netAnnual: mainEmploymentTax.netAnnual,
              }}
              grossAnnual={mainEmploymentTax.grossAnnual}
            />
          </div>

          <div className="animate-fade-in-up rounded-xl border border-primary/20 bg-gradient-to-br from-surface via-primary/[0.02] to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/30 hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M9 14l-4-4 4-4" />
                <path d="M5 10h11a4 4 0 110 8h-1" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Deduction Used</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Method</span>
              <span className={`text-sm font-semibold tabular-nums ${useTradingAllowance ? "text-green-700" : "text-primary"}`}>
                {useTradingAllowance ? "Trading allowance (£1,000)" : "Actual expenses"}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Amount deducted</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(deduction)}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 mt-1 flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm font-semibold text-primary">Taxable profit</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP2(taxableProfit)}
              </span>
            </div>
          </div>

          {mustRegister && (
            <div className="rounded-card border border-amber-400 bg-amber-50 p-5 flex flex-col gap-2">
              <p className="text-xs uppercase tracking-wider text-amber-800 font-medium">HMRC Registration Required</p>
              <p className="text-sm font-semibold text-amber-900">You must register for Self Assessment</p>
              <p className="text-xs text-amber-700 leading-relaxed">
                Register at <strong>gov.uk/self-assessment-tax-returns</strong> before 5 October after the tax year ends.
              </p>
              {needsMTD && (
                <p className="text-xs text-amber-700 leading-relaxed mt-1">
                  MTD (Making Tax Digital) applies — use approved software to submit quarterly updates.
                </p>
              )}
            </div>
          )}

          {!mustRegister && (
            <div className="rounded-card border border-green-300 bg-green-50 p-5 flex flex-col gap-2">
              <p className="text-xs uppercase tracking-wider text-green-800 font-medium">No Registration Required</p>
              <p className="text-xs text-green-700 leading-relaxed">
                Your side income is below the £1,000 trading allowance threshold — no Self Assessment needed yet. Keep records in case your income grows.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Detailed breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '300ms' }}>
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
            </svg>
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Trading Allowance vs Expenses</p>
          </div>
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm text-secondary">Trading allowance</span>
            <span className="text-sm font-semibold text-primary tabular-nums">£1,000</span>
          </div>
          {hasExpenses && (
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Your actual expenses</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(expenses)}</span>
            </div>
          )}
          <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
            <span className="text-sm text-secondary">Better option</span>
            <span className={`text-sm font-bold tabular-nums ${useTradingAllowance ? "text-green-700" : "text-primary"}`}>
              {useTradingAllowance ? "Trading allowance ✓" : "Actual expenses ✓"}
            </span>
          </div>
          {!hasExpenses && (
            <div className="mt-2 bg-blue-50 border border-blue-200 rounded p-3 text-xs text-blue-800">
              With no expenses, the £1,000 trading allowance saves you <strong>{formatGBP2(Math.min(annualIncome, 1000) * 0.20)}</strong> in income tax alone. You do not need to keep receipts to use it.
            </div>
          )}
        </div>

        <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '350ms' }}>
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
              <path d="M3 3v18h18" />
              <path d="M18 9l-5 5-4-4-3 3" />
            </svg>
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Marginal Rate Context</p>
          </div>
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm text-secondary">Total income</span>
            <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(totalIncome)}</span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm text-secondary">Side hustle in basic rate</span>
            <span className="text-sm font-semibold text-primary tabular-nums">
              {(() => {
                const basicRateThreshold = UK_INCOME_TAX_BANDS.basicRate.threshold;
                const inBasic = Math.max(0, Math.min(totalIncome, basicRateThreshold) - mainEmploymentIncome);
                return formatGBP(Math.max(0, inBasic));
              })()}
            </span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm text-secondary">Side hustle in higher/additional rate</span>
            <span className="text-sm font-semibold text-primary tabular-nums">
              {formatGBP(Math.max(0, taxableProfit - Math.max(0, Math.min(totalIncome, UK_INCOME_TAX_BANDS.basicRate.threshold) - mainEmploymentIncome)))}
            </span>
          </div>
          <div className="mt-2 bg-blue-50 border border-blue-200 rounded p-3 text-xs text-blue-800">
            Side hustle income is taxed at your <strong>marginal rate</strong> — the same rate as your employment income. Every extra £1 earns the same tax rate as your last £1 of salary.
          </div>
        </div>
      </div>

      {/* NIC detail */}
      {class4NIC > 0.01 && (
        <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '400ms' }}>
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <path d="M2 10h20" />
            </svg>
            <p className="text-xs uppercase tracking-wider text-primary font-medium">National Insurance Detail</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <p className="text-xs text-secondary">Class 2 NIC</p>
              <p className="text-sm text-secondary leading-relaxed">
                <strong>Abolished from April 2024.</strong> Self-employed now receive National Insurance credits via their State Pension contributions instead.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-xs text-secondary">Class 4 NIC</p>
              <p className="text-sm text-secondary leading-relaxed">
                9% on profits between <strong>£12,570–£50,270</strong>, then 2% above £50,270. Deductible against Income Tax. Does not count towards State Pension.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}