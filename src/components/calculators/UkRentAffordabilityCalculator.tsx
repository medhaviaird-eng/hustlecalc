"use client";

import { useState, useMemo, useEffect } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { LazyTaxBreakdownChart } from "@/components/lazy-components";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { clampNumber, validateCurrency } from "@/lib/validation";
import { computeFullUkTaxBreakdown, formatGBP, formatGBP2, type Country } from "@/lib/uk-tax-engine";

// Maximum annual income to prevent numeric overflow / DoS
const MAX_ANNUAL_INCOME = 10_000_000;

// Valid country codes - used as type guard
const VALID_COUNTRIES = new Set<Country>(["england", "scotland", "northern_ireland"]);

// Type guard to ensure country is a valid Country type
function isValidCountry(country: string): country is Country {
  return VALID_COUNTRIES.has(country as Country);
}

// UK recommended maximum rent-to-income ratios (as fractions of gross monthly income)
const RENT_TIER_RATIOS = {
  CONSERVATIVE: 0.30,  // 30% — financially comfortable
  SAFE: 0.33,          // 33% — standard affordability guideline
  STRETCH: 0.40,       // 40% — financial strain begins
  DANGER: 0.50,        // 50%+ — rent burdened threshold
} as const;

const NET_RENT_TIERS = [
  { label: "Net Conservative (30%)", ratio: RENT_TIER_RATIOS.CONSERVATIVE, color: "var(--color-safe)" },
  { label: "Net Safe (33%)", ratio: RENT_TIER_RATIOS.SAFE, color: "var(--color-primary)" },
  { label: "Net Stretch (40%)", ratio: RENT_TIER_RATIOS.STRETCH, color: "var(--color-stretch)" },
  { label: "Net Danger (50%+)", ratio: RENT_TIER_RATIOS.DANGER, color: "var(--color-error)" },
] as const;

export function UkRentAffordabilityCalculator() {
  const [grossAnnualInput, setGrossAnnualInput] = useState(35000);
  const [country, setCountry] = useState<string>("england");

  // Sanitize and validate gross annual income
  const safeGrossAnnual = useMemo(() => {
    const parsed = clampNumber(grossAnnualInput, 0, MAX_ANNUAL_INCOME);
    return Number.isFinite(parsed) ? parsed : 0;
  }, [grossAnnualInput]);

  // Validate country with type guard before using in tax calculation
  const safeCountry: Country = isValidCountry(country) ? country : "england";

  type UkTaxApiResult = ReturnType<typeof computeFullUkTaxBreakdown>;
  const [taxApiResult, setTaxApiResult] = useState<UkTaxApiResult | null>(null);

  useEffect(() => {
    const payload = {
      grossAnnual: safeGrossAnnual,
      country: safeCountry,
      studentLoanPlan: "none" as const,
      pensionContributionAnnual: 0,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    };
    setTaxApiResult(computeFullUkTaxBreakdown(payload));
  }, [safeGrossAnnual, safeCountry]);

  if (!taxApiResult) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="h-8 w-8 rounded-full border-4 border-[var(--color-primary)]/20 border-t-[var(--color-primary)] animate-spin" />
      </div>
    );
  }

  const taxResult = taxApiResult;

  const netMonthly = taxResult.netMonthly;
  const grossMonthly = safeGrossAnnual / 12;

  // Calculate rent thresholds using named constants (both gross and net based)
  const safeRentGross = grossMonthly * RENT_TIER_RATIOS.SAFE;

  const isZeroIncome = safeGrossAnnual === 0;

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Housing</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Rent Affordability Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate how much rent you can safely afford based on income</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <>
      <InputField
        label="Gross annual salary"
        prefix="£"
        value={safeGrossAnnual.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9]/g, "");
          const parsed = parseInt(raw, 10);
          setGrossAnnualInput(validateCurrency(parsed, MAX_ANNUAL_INCOME));
        }}
      />

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-[var(--color-text-primary)]">Country</span>
        <select
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          className="w-full px-3 py-2.5 rounded-lg border border-[var(--color-primary)]/20 bg-[var(--color-surface)] text-sm text-[var(--color-text-primary)]
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/30 focus-visible:border-[var(--color-primary)]/40
            hover:border-[var(--color-primary)]/30 transition-all duration-200 cursor-pointer"
        >
          <option value="england">England & Wales</option>
          <option value="scotland">Scotland</option>
          <option value="northern_ireland">Northern Ireland</option>
        </select>
      </div>

      <div className="bg-gradient-to-r from-[var(--color-warning)]/10 to-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4 hover:shadow-sm transition-shadow duration-200">
        <p className="text-xs text-[var(--color-warning)] leading-relaxed">
          <strong>Rule of thumb:</strong> Rent should be ≤ 30-33% of your gross monthly income to leave room for bills, savings, and a comfortable lifestyle. Above 40% is generally considered "rent burdened."
        </p>
      </div>
    </>
  );

  const yourNumbersItems = [
    { label: "Gross monthly", value: isZeroIncome ? "£0" : formatGBP2(grossMonthly) },
    { label: "Net monthly", value: isZeroIncome ? "£0" : formatGBP2(netMonthly) },
    { label: "Effective tax rate", value: isZeroIncome ? "0%" : `${(taxResult.effectiveRate * 100).toFixed(1)}%` },
  ] as const;

  const right = (
    <>
      <ResultCard
        label="Safe Rent Range"
        value={isZeroIncome ? "£0" : formatGBP2(safeRentGross)}
        sublabel={isZeroIncome ? "Enter your salary above" : "≤ 33% of gross monthly income"}
        variant="primary"
      />

      <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-5 flex flex-col gap-3
        hover:shadow-md hover:border-[var(--color-accent)]/40 hover:bg-[var(--color-accent)]/10 transition-all duration-200">
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-accent)]">
            <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium">Rent Benchmarks (Net-based)</p>
        </div>
        {NET_RENT_TIERS.map(({ label, ratio, color }) => {
          const amount = netMonthly * ratio;
          return (
            <div key={label} className="flex items-center justify-between gap-3 group">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0 group-hover:scale-125 transition-transform duration-150" style={{ backgroundColor: color }} />
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
              </div>
              <span className="text-sm font-semibold tabular-nums group-hover:translate-x-0.5 transition-transform duration-150" style={{ color }}>
                {isZeroIncome ? "£0" : `${formatGBP2(amount)}/mo`}
              </span>
            </div>
          );
        })}
        <div className="border-t border-[var(--color-accent)]/20 pt-2 mt-1 flex items-center justify-between gap-3">
          <span className="text-xs text-[var(--color-text-secondary)]">Gross-based safe (33%)</span>
          <span className="text-xs font-medium text-[var(--color-text-secondary)]">{isZeroIncome ? "£0" : `${formatGBP2(safeRentGross)}/mo`}</span>
        </div>
      </div>

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3
        hover:shadow-md hover:border-[var(--color-primary)]/30 hover:bg-[var(--color-primary)]/5 transition-all duration-200">
        <LazyTaxBreakdownChart
          data={{
            incomeTax: taxResult.incomeTax,
            nationalInsurance: taxResult.nationalInsurance,
            studentLoan: 0,
            pension: 0,
            netAnnual: taxResult.netAnnual,
          }}
          grossAnnual={taxResult.grossAnnual}
        />
      </div>

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3
        hover:shadow-md hover:border-[var(--color-primary)]/30 hover:bg-[var(--color-primary)]/5 transition-all duration-200">
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
            <path d="M9 7h6m-6 4h6m-6 4h4" />
            <rect x="3" y="3" width="18" height="18" rx="2" />
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Your Numbers</p>
        </div>
        {yourNumbersItems.map(({ label, value }) => (
          <div key={label} className="flex items-start justify-between gap-3">
            <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
          </div>
        ))}
      </div>
    </>
  );

  const resultsSummary = `Income: £${safeGrossAnnual.toLocaleString()} | Net: ${formatGBP2(taxResult.netMonthly)}/mo | Rent: ${formatGBP2(taxResult.netMonthly * 0.3)}/mo (30%)`;

  return (
    <>
      <CalculatorActions calculatorName="UK Rent Affordability Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} leftGap={5} />
    </>
  );
}
