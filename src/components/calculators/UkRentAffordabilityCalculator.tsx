"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";
import { TaxBreakdownChart } from "@/components/ui/TaxBreakdownChart";
import { clampNumber, validateCurrency } from "@/lib/validation";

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

  // Memoize expensive tax calculation
  const taxResult = useMemo(() => computeFullUkTaxBreakdown({
    grossAnnual: safeGrossAnnual,
    country: safeCountry,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  }), [safeGrossAnnual, country]);

  const netMonthly = taxResult.netMonthly;
  const grossMonthly = safeGrossAnnual / 12;

  // Calculate rent thresholds using named constants (both gross and net based)
  const safeRentGross = grossMonthly * RENT_TIER_RATIOS.SAFE;
  const safeRentNet = netMonthly * RENT_TIER_RATIOS.SAFE;

  const isZeroIncome = safeGrossAnnual === 0;

  // Net-based rent tiers for more accurate affordability assessment
  const netRentTiers = [
    { label: "Net Conservative (30%)", amount: netMonthly * RENT_TIER_RATIOS.CONSERVATIVE, color: "#4A7C59" },
    { label: "Net Safe (33%)", amount: netMonthly * RENT_TIER_RATIOS.SAFE, color: "#0F4C5C" },
    { label: "Net Stretch (40%)", amount: netMonthly * RENT_TIER_RATIOS.STRETCH, color: "#E07B39" },
    { label: "Net Danger (50%+)", amount: netMonthly * RENT_TIER_RATIOS.DANGER, color: "#C0392B" },
  ];

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header */}
      <div className="flex items-center gap-4 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shadow-sm border border-primary/10">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        </div>
        <div>
          <h2 className="font-serif text-xl text-primary">Rent Affordability Calculator</h2>
          <p className="text-xs text-secondary">Calculate how much rent you can safely afford based on income</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-5">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <InputField
              label="Gross annual salary"
              prefix="£"
              value={safeGrossAnnual.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                // Use validateCurrency to properly guard against NaN/Infinity before clamping
                const parsed = parseInt(raw, 10);
                setGrossAnnualInput(validateCurrency(parsed, MAX_ANNUAL_INCOME));
              }}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-primary">Country</span>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-primary/20 bg-surface text-sm text-primary
                  focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40
                  hover:border-primary/30 transition-all duration-200 cursor-pointer"
              >
                <option value="england">England & Wales</option>
                <option value="scotland">Scotland</option>
                <option value="northern_ireland">Northern Ireland</option>
              </select>
            </div>
          </div>

          <div className="bg-gradient-to-r from-amber-50/80 to-amber-50/50 border border-amber-200/60 rounded-card p-4 animate-slide-up hover:shadow-sm transition-shadow duration-200" style={{ animationDelay: '150ms' }}>
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Rule of thumb:</strong> Rent should be ≤ 30-33% of your gross monthly income to leave room for bills, savings, and a comfortable lifestyle. Above 40% is generally considered "rent burdened."
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <ResultCard
              label="Safe Rent Range"
              value={isZeroIncome ? "£0" : formatGBP2(safeRentGross)}
              sublabel={isZeroIncome ? "Enter your salary above" : "≤ 33% of gross monthly income"}
              variant="primary"
            />
          </div>

          <div className="rounded-card border border-accent/30 bg-accent/5 p-5 flex flex-col gap-3 animate-slide-up
            hover:shadow-md hover:border-accent/40 hover:bg-accent/10 transition-all duration-200" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent">
                <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-accent font-medium">Rent Benchmarks (Net-based)</p>
            </div>
            {netRentTiers.map(({ label, amount, color }) => (
              <div key={label} className="flex items-center justify-between gap-3 group">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0 group-hover:scale-125 transition-transform duration-150" style={{ backgroundColor: color }} />
                  <span className="text-sm text-secondary">{label}</span>
                </div>
                <span className="text-sm font-semibold tabular-nums group-hover:translate-x-0.5 transition-transform duration-150" style={{ color }}>{isZeroIncome ? "£0" : `${formatGBP2(amount)}/mo`}</span>
              </div>
            ))}
            <div className="border-t border-accent/20 pt-2 mt-1 flex items-center justify-between gap-3">
              <span className="text-xs text-secondary">Gross-based safe (33%)</span>
              <span className="text-xs font-medium text-secondary">{isZeroIncome ? "£0" : `${formatGBP2(safeRentGross)}/mo`}</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up
            hover:shadow-md hover:border-primary/30 hover:bg-primary/5 transition-all duration-200" style={{ animationDelay: '175ms' }}>
            <TaxBreakdownChart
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

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up
            hover:shadow-md hover:border-primary/30 hover:bg-primary/5 transition-all duration-200" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M9 7h6m-6 4h6m-6 4h4" />
                <rect x="3" y="3" width="18" height="18" rx="2" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Your Numbers</p>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross monthly</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{isZeroIncome ? "£0" : formatGBP2(grossMonthly)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Net monthly</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{isZeroIncome ? "£0" : formatGBP2(netMonthly)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Effective tax rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{isZeroIncome ? "0%" : `${(taxResult.effectiveRate * 100).toFixed(1)}%`}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}