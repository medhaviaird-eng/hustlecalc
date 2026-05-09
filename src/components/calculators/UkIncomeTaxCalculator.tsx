"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { TaxBandsChart } from "@/components/ui/TaxBandsChart";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { computeIncomeTax, getPersonalAllowance, getIncomeTaxBands, type Country } from "@/lib/uk-tax-engine";
import { UK_INCOME_TAX_BANDS, SCOTTISH_TAX_BANDS } from "@/lib/uk-tax-data";

const COUNTRY_OPTIONS = [
  { value: "england", label: "England & Wales" },
  { value: "scotland", label: "Scotland (different bands)" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

// Previous tax year bands (2023/24) for comparison
const PREV_TAX_YEAR = "2023/24";
const CURRENT_TAX_YEAR = "2024/25";

function getPreviousYearPersonalAllowance(taxableIncome: number): number {
  // 2023/24 personal allowance was £12,570, tapered at £100k
  const PA = 12570;
  if (taxableIncome > 100000) {
    return Math.max(0, PA - Math.floor((taxableIncome - 100000) / 2));
  }
  return PA;
}

function computePreviousYearTax(taxableIncome: number, country: Country): number {
  const personalAllowance = getPreviousYearPersonalAllowance(taxableIncome);
  const taxableAfterPA = Math.max(0, taxableIncome - personalAllowance);

  if (country === "scotland") {
    // Scottish 2023/24 bands (actual thresholds)
    const starterRate = 0.19;
    const basicRate = 0.20;
    const intermediateRate = 0.21;
    const higherRate = 0.42;
    const advancedRate = 0.45;

    let tax = 0;
    if (taxableAfterPA <= 0) return 0;

    // Correct Scottish 2023/24 thresholds:
    // Starter Rate: 19% on first £2,306
    // Basic Rate: 20% on £2,307 - £13,991
    // Intermediate Rate: 21% on £13,992 - £25,100
    // Higher Rate: 42% on £25,101 - £43,137
    // Advanced Rate: 45% on £43,138 - £125,140
    // Top Rate: 47% above £125,140
    const starterThreshold = 2306;
    const basicThreshold = 13991;
    const intermediateThreshold = 25100;
    const higherThreshold = 43137;

    if (taxableAfterPA <= starterThreshold) {
      tax = taxableAfterPA * starterRate;
    } else if (taxableAfterPA <= basicThreshold) {
      tax = starterThreshold * starterRate + (taxableAfterPA - starterThreshold) * basicRate;
    } else if (taxableAfterPA <= intermediateThreshold) {
      tax = starterThreshold * starterRate + (basicThreshold - starterThreshold) * basicRate + (taxableAfterPA - basicThreshold) * intermediateRate;
    } else if (taxableAfterPA <= higherThreshold) {
      tax = starterThreshold * starterRate + (basicThreshold - starterThreshold) * basicRate + (intermediateThreshold - basicThreshold) * intermediateRate + (taxableAfterPA - intermediateThreshold) * higherRate;
    } else if (taxableAfterPA <= 125140) {
      tax = starterThreshold * starterRate + (basicThreshold - starterThreshold) * basicRate + (intermediateThreshold - basicThreshold) * intermediateRate + (higherThreshold - intermediateThreshold) * higherRate + (taxableAfterPA - higherThreshold) * advancedRate;
    } else {
      tax = starterThreshold * starterRate + (basicThreshold - starterThreshold) * basicRate + (intermediateThreshold - basicThreshold) * intermediateRate + (higherThreshold - intermediateThreshold) * higherRate + (125140 - higherThreshold) * advancedRate + (taxableAfterPA - 125140) * 0.47;
    }
    return tax;
  } else {
    // UK 2023/24 bands (basic rate 20%, higher 40%, additional 45%)
    const basicRate = 0.20;
    const higherRate = 0.40;
    const additionalRate = 0.45;

    let tax = 0;
    if (taxableAfterPA <= 0) return 0;

    const basicThreshold = 37700;
    const higherThreshold = 125140;

    if (taxableAfterPA <= basicThreshold) {
      tax = taxableAfterPA * basicRate;
    } else if (taxableAfterPA <= higherThreshold) {
      tax = basicThreshold * basicRate + (taxableAfterPA - basicThreshold) * higherRate;
    } else {
      tax = basicThreshold * basicRate + (higherThreshold - basicThreshold) * higherRate + (taxableAfterPA - higherThreshold) * additionalRate;
    }
    return tax;
  }
}

export function UkIncomeTaxCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(35000);
  const [country, setCountry] = useState<Country>("england");
  const [pensionAnnual, setPensionAnnual] = useState(0);
  const [showHistoricalComparison, setShowHistoricalComparison] = useState(false);

  const taxableIncome = Math.max(0, grossAnnual - pensionAnnual);
  const personalAllowance = getPersonalAllowance(taxableIncome);
  const incomeTax = computeIncomeTax(taxableIncome, country);
  const monthlyTax = incomeTax / 12;

  // Previous year calculations
  const prevYearPersonalAllowance = getPreviousYearPersonalAllowance(taxableIncome);
  const prevYearTax = computePreviousYearTax(taxableIncome, country);
  const taxDifference = incomeTax - prevYearTax;

  // Band breakdown using getIncomeTaxBands
  const taxableAfterPA = Math.max(0, taxableIncome - personalAllowance);
  const taxBands = getIncomeTaxBands(taxableIncome, country);

  // Get band thresholds for display
  const basicThreshold = country === "scotland"
    ? SCOTTISH_TAX_BANDS.basicRate.threshold
    : UK_INCOME_TAX_BANDS.basicRate.threshold;
  const higherThreshold = country === "scotland"
    ? SCOTTISH_TAX_BANDS.intermediateRate.threshold
    : UK_INCOME_TAX_BANDS.higherRate.threshold;

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header */}
      <div className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
          </svg>
        </div>
        <div>
          <h2 className="font-serif text-xl text-primary">Income Tax Calculator</h2>
          <p className="text-xs text-secondary">Calculate UK income tax by country with pension relief</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={grossAnnual > 0 ? grossAnnual.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(validateCurrency(Number(raw) || 0));
            }}
          />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <SelectField
            label="Country (for tax band)"
            value={country}
            onChange={(e) => setCountry(e.target.value as Country)}
            options={COUNTRY_OPTIONS}
          />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
          <SliderInput
            label="Pension contribution (annual)"
            value={pensionAnnual}
            onChange={setPensionAnnual}
            min={0}
            max={60000}
            step={500}
            formatValue={(v) => `£${v.toLocaleString()}`}
          />
          </div>

          {country === "scotland" && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Scotland:</strong> Starter 19% (first £2,306), Basic 20% (£2,307–£13,991), Intermediate 21% (£13,992–£25,100), Higher 42% (£25,101–£43,137), Advanced 45% (£43,138–£125,140), then 47%+. Different from England & Wales.
              </p>
            </div>
          )}

          {taxableIncome > 100000 && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4 animate-slide-up" style={{ animationDelay: '225ms' }}>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>PA taper:</strong> Income over £100,000 reduces personal allowance by £1 for every £2 over. Your PA is {formatGBP(personalAllowance)}, down from £12,570.
              </p>
            </div>
          )}

          {/* Historical Comparison Section */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span className="text-sm font-medium text-primary">Historical Comparison</span>
              </div>
              <button
                onClick={() => setShowHistoricalComparison(!showHistoricalComparison)}
                className={`text-xs px-3 py-1 rounded-full transition-colors ${showHistoricalComparison ? 'bg-primary text-white' : 'bg-primary/10 text-primary hover:bg-primary/20'}`}
              >
                {showHistoricalComparison ? 'Hide' : 'Show'}
              </button>
            </div>

            {showHistoricalComparison && (
              <div className="flex flex-col gap-4">
                <p className="text-xs text-secondary">
                  Compare your tax liability for {CURRENT_TAX_YEAR} vs {PREV_TAX_YEAR}.
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-card border border-primary/20 bg-surface p-4">
                    <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">{PREV_TAX_YEAR}</p>
                    <p className="font-serif text-xl text-primary">{formatGBP(Math.round(prevYearTax))}</p>
                    <p className="text-xs text-secondary mt-1">Personal allowance: {formatGBP(prevYearPersonalAllowance)}</p>
                  </div>
                  <div className={`rounded-card border p-4 ${taxDifference > 0 ? 'border-error bg-error/5' : taxDifference < 0 ? 'border-green-400 bg-green-50' : 'border-primary/20 bg-surface'}`}>
                    <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">{CURRENT_TAX_YEAR}</p>
                    <p className="font-serif text-xl text-primary">{formatGBP(Math.round(incomeTax))}</p>
                    <p className="text-xs text-secondary mt-1">Personal allowance: {formatGBP(personalAllowance)}</p>
                  </div>
                </div>

                {taxDifference !== 0 && (
                  <div className={`rounded-card p-3 ${taxDifference > 0 ? 'bg-error/5 border border-error/30' : 'bg-green-50 border border-green-400/40'}`}>
                    <p className="text-xs font-medium" style={{ color: taxDifference > 0 ? 'var(--color-error)' : '#16a34a' }}>
                      {taxDifference > 0
                        ? `You pay ${formatGBP(Math.round(taxDifference))} MORE tax in ${CURRENT_TAX_YEAR} due to frozen personal allowance`
                        : `You pay ${formatGBP(Math.round(Math.abs(taxDifference)))} LESS tax in ${CURRENT_TAX_YEAR}`
                      }
                    </p>
                  </div>
                )}

                <div className="bg-primary/5 rounded-card p-3">
                  <p className="text-xs text-primary font-medium mb-1">Why the difference?</p>
                  <p className="text-xs text-secondary">
                    The personal allowance has been frozen at £12,570 since 2021/22. In previous years it would have increased with inflation. This "fiscal drag" means more income is dragged into higher tax brackets.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <ResultCard
            label="Annual Income Tax"
            value={formatGBP(Math.round(incomeTax))}
            sublabel={`${(incomeTax / Math.max(1, taxableAfterPA) * 100).toFixed(1)}% effective rate`}
            variant="primary"
          />
          </div>

          {taxBands.length > 0 && (
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '150ms' }}>
              <TaxBandsChart
                bands={taxBands}
                taxableIncome={taxableAfterPA}
                personalAllowance={personalAllowance}
                country={country}
              />
            </div>
          )}

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Allowances</p>
            </div>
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
                {formatGBP(taxableAfterPA)}
              </span>
            </div>
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '250ms' }}>
          <ResultCard
            label="Monthly Tax"
            value={formatGBP(Math.round(monthlyTax))}
            sublabel={`${formatGBP(Math.round(incomeTax / 52))}/week`}
            variant="neutral"
          />
          </div>
        </div>
      </div>
    </div>
  );
}
