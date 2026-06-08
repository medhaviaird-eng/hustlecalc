"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { TaxBandsChart, TaxBandEntry } from "@/components/ui/TaxBandsChart";
import { formatGBP, getPersonalAllowance } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { UK_INCOME_TAX_BANDS, SCOTTISH_TAX_BANDS, PREV_TAX_YEAR_INCOME_BANDS, PREV_SCOTTISH_TAX_BANDS } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";
import { Button } from "@/components/ui/Button";

type Country = 'england' | 'scotland' | 'wales' | 'northern_ireland';

const COUNTRY_OPTIONS: { value: Country; label: string }[] = [
  { value: "england", label: "England & Wales" },
  { value: "scotland", label: "Scotland" },
  { value: "wales", label: "Wales" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

const CURRENT_TAX_YEAR = "2026/27";
const PREV_TAX_YEAR = "2025/26";

// England & Wales uses UK_INCOME_TAX_BANDS thresholds
const ENGLAND_BANDS = [
  { threshold: 0, rate: 0, name: "Personal Allowance", maxThreshold: UK_INCOME_TAX_BANDS.personalAllowance },
  { threshold: UK_INCOME_TAX_BANDS.personalAllowance, rate: UK_INCOME_TAX_BANDS.basicRate.rate * 100, name: "Basic Rate", maxThreshold: UK_INCOME_TAX_BANDS.basicRate.threshold },
  { threshold: UK_INCOME_TAX_BANDS.basicRate.threshold, rate: UK_INCOME_TAX_BANDS.higherRate.rate * 100, name: "Higher Rate", maxThreshold: UK_INCOME_TAX_BANDS.higherRate.threshold },
  { threshold: UK_INCOME_TAX_BANDS.higherRate.threshold, rate: UK_INCOME_TAX_BANDS.additionalRate.rate * 100, name: "Additional Rate", maxThreshold: Infinity },
];

const SCOTLAND_BANDS = [
  { threshold: 0, rate: 0, name: "Personal Allowance", maxThreshold: UK_INCOME_TAX_BANDS.personalAllowance },
  { threshold: SCOTTISH_TAX_BANDS.starterRate.threshold, rate: SCOTTISH_TAX_BANDS.starterRate.rate * 100, name: "Starter Rate", maxThreshold: SCOTTISH_TAX_BANDS.basicRate.threshold },
  { threshold: SCOTTISH_TAX_BANDS.basicRate.threshold, rate: SCOTTISH_TAX_BANDS.basicRate.rate * 100, name: "Basic Rate", maxThreshold: SCOTTISH_TAX_BANDS.intermediateRate.threshold },
  { threshold: SCOTTISH_TAX_BANDS.intermediateRate.threshold, rate: SCOTTISH_TAX_BANDS.intermediateRate.rate * 100, name: "Intermediate Rate", maxThreshold: SCOTTISH_TAX_BANDS.higherRate.threshold },
  { threshold: SCOTTISH_TAX_BANDS.higherRate.threshold, rate: SCOTTISH_TAX_BANDS.higherRate.rate * 100, name: "Higher Rate", maxThreshold: SCOTTISH_TAX_BANDS.advancedRate.threshold },
  { threshold: SCOTTISH_TAX_BANDS.advancedRate.threshold, rate: SCOTTISH_TAX_BANDS.advancedRate.rate * 100, name: "Advanced Rate", maxThreshold: SCOTTISH_TAX_BANDS.topRate.threshold },
  { threshold: SCOTTISH_TAX_BANDS.topRate.threshold, rate: SCOTTISH_TAX_BANDS.topRate.rate * 100, name: "Top Rate", maxThreshold: Infinity },
];

function computeTax(income: number, country: Country, pensionAnnual: number): { incomeTax: number; taxBands: TaxBandEntry[]; taxableIncome: number } {
  const personalAllowance = income > UK_INCOME_TAX_BANDS.paTaperThreshold ? Math.max(0, UK_INCOME_TAX_BANDS.personalAllowance - (income - UK_INCOME_TAX_BANDS.paTaperThreshold) / 2) : UK_INCOME_TAX_BANDS.personalAllowance;
  const taxableBeforePA = Math.max(0, income - personalAllowance);
  const pensionDeduction = Math.min(pensionAnnual, income);
  const taxableIncome = Math.max(0, taxableBeforePA - pensionDeduction);

  const bands = country === "scotland" ? SCOTLAND_BANDS : ENGLAND_BANDS;
  let remaining = taxableIncome;
  let totalTax = 0;
  const taxBands: TaxBandEntry[] = [];
  let cumulativeTax = 0;

  for (const band of bands) {
    if (remaining <= 0 || band.threshold >= taxableIncome) break;
    const bandSize = Math.min(remaining, band.maxThreshold - band.threshold);
    if (bandSize > 0) {
      const bandTax = bandSize * (band.rate / 100);
      cumulativeTax += bandTax;
      totalTax += bandTax;
      taxBands.push({ band: band.name, rate: band.rate, taxableInBand: bandSize, taxInBand: bandTax, cumulativeTax });
      remaining -= bandSize;
    }
  }

  return { incomeTax: totalTax, taxBands, taxableIncome };
}

function computePrevYearTax(income: number, country: Country): { tax: number; personalAllowance: number } {
  // PA taper is identical across UK nations (£100k threshold)
  const paTaperThreshold = UK_INCOME_TAX_BANDS.paTaperThreshold;
  // Scotland PA is £12,570 for 2025-26 (same as England — gov.uk confirmed)
  const pa = getPersonalAllowance(income);
  const taxable = Math.max(0, income - pa);

  if (country === 'scotland') {
    // Scotland 2025-26 bands
    const { starterRate, basicRate, intermediateRate, higherRate, advancedRate, topRate } = PREV_SCOTTISH_TAX_BANDS;
    let remaining = taxable;
    let tax = 0;
    const starterBandWidth = starterRate.threshold;
    tax += Math.min(remaining, starterBandWidth) * starterRate.rate;
    remaining = Math.max(0, remaining - starterBandWidth);
    const basicBandWidth = basicRate.threshold - starterRate.threshold;
    tax += Math.min(remaining, basicBandWidth) * basicRate.rate;
    remaining = Math.max(0, remaining - basicBandWidth);
    const intBandWidth = intermediateRate.threshold - basicRate.threshold;
    tax += Math.min(remaining, intBandWidth) * intermediateRate.rate;
    remaining = Math.max(0, remaining - intBandWidth);
    const higherBandWidth = higherRate.threshold - intermediateRate.threshold;
    tax += Math.min(remaining, higherBandWidth) * higherRate.rate;
    remaining = Math.max(0, remaining - higherBandWidth);
    const advBandWidth = advancedRate.threshold - higherRate.threshold;
    tax += Math.min(remaining, advBandWidth) * advancedRate.rate;
    remaining = Math.max(0, remaining - advBandWidth);
    tax += remaining * topRate.rate;
    return { tax, personalAllowance: pa };
  }

  // England, Wales, NI — 2025-26 bands
  const { personalAllowance: ewPA, basicRate, higherRate, additionalRate } = PREV_TAX_YEAR_INCOME_BANDS;
  let remaining = taxable;
  let tax = 0;
  const basicBandWidth = basicRate.threshold - ewPA;
  tax += Math.min(remaining, basicBandWidth) * basicRate.rate;
  remaining = Math.max(0, remaining - basicBandWidth);
  const higherBandWidth = higherRate.threshold - basicRate.threshold;
  tax += Math.min(remaining, higherBandWidth) * higherRate.rate;
  remaining = Math.max(0, remaining - higherBandWidth);
  tax += remaining * additionalRate.rate;
  return { tax, personalAllowance: pa };
}

export function UkIncomeTaxCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(45000);
  const [country, setCountry] = useState<Country>("england");
  const [pensionAnnual, setPensionAnnual] = useState(0);
  const [showHistoricalComparison, setShowHistoricalComparison] = useState(false);

  const { incomeTax, taxBands, taxableIncome } = computeTax(grossAnnual, country, pensionAnnual);
  const monthlyTax = incomeTax / 12;
  // PA is the same across all UK nations for 2026-27 (£12,570), with taper above £100,000
  const personalAllowance = getPersonalAllowance(grossAnnual);
  const taxableAfterPA = Math.max(0, grossAnnual - personalAllowance);
  const taxableAfterPension = Math.max(0, taxableAfterPA - pensionAnnual);

  const { tax: prevYearTax, personalAllowance: prevYearPersonalAllowance } = computePrevYearTax(grossAnnual, country);
  const taxDifference = incomeTax - prevYearTax;

  const resultsSummary = `Gross income: ${formatGBP(grossAnnual)}, Country: ${country}, Pension: ${formatGBP(pensionAnnual)}, Annual tax: ${formatGBP(Math.round(incomeTax))}, Monthly: ${formatGBP(Math.round(monthlyTax))}`;

  return (
    <>
      <CalculatorActions calculatorName="Income Tax" resultsSummary={resultsSummary} />
    <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-success)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-success)]/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-success)]/30 rounded-full" />
          <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-success)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1 truncate">UK Taxation</p>
                <h2 className="font-serif text-xl sm:text-2xl text-[var(--color-text-primary)]">Income Tax Calculator</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate UK income tax by country with pension relief</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={grossAnnual > 0 ? grossAnnual.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(validateCurrency(Number(raw) || 0));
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

          {country === "scotland" && (
            <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4">
              <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                <strong>Scotland:</strong> Starter {(SCOTTISH_TAX_BANDS.starterRate.rate * 100).toFixed(0)}% (first £{SCOTTISH_TAX_BANDS.starterRate.threshold.toLocaleString()}), Basic {(SCOTTISH_TAX_BANDS.basicRate.rate * 100).toFixed(0)}% (£{(SCOTTISH_TAX_BANDS.starterRate.threshold + 1).toLocaleString()}–£{SCOTTISH_TAX_BANDS.basicRate.threshold.toLocaleString()}), Intermediate {(SCOTTISH_TAX_BANDS.intermediateRate.rate * 100).toFixed(0)}% (£{(SCOTTISH_TAX_BANDS.basicRate.threshold + 1).toLocaleString()}–£{SCOTTISH_TAX_BANDS.intermediateRate.threshold.toLocaleString()}), Higher {(SCOTTISH_TAX_BANDS.higherRate.rate * 100).toFixed(0)}% (£{(SCOTTISH_TAX_BANDS.intermediateRate.threshold + 1).toLocaleString()}–£{SCOTTISH_TAX_BANDS.higherRate.threshold.toLocaleString()}), Advanced {(SCOTTISH_TAX_BANDS.advancedRate.rate * 100).toFixed(0)}% (£{(SCOTTISH_TAX_BANDS.higherRate.threshold + 1).toLocaleString()}–£{SCOTTISH_TAX_BANDS.advancedRate.threshold.toLocaleString()}), then {(SCOTTISH_TAX_BANDS.topRate.rate * 100).toFixed(0)}%+. Different from England & Wales.
              </p>
            </div>
          )}

          {taxableIncome > UK_INCOME_TAX_BANDS.paTaperThreshold && (
            <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4">
              <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                <strong>PA taper:</strong> Income over {formatGBP(UK_INCOME_TAX_BANDS.paTaperThreshold)} reduces personal allowance by £1 for every £2 over. Your PA is {formatGBP(personalAllowance)}, down from {formatGBP(UK_INCOME_TAX_BANDS.personalAllowance)}.
              </p>
            </div>
          )}

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4 hover:bg-[var(--color-primary)]/5 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span className="text-sm font-medium text-[var(--color-text-primary)]">Historical Comparison</span>
              </div>
              <Button
                variant={showHistoricalComparison ? "primary" : "secondary"}
                size="sm"
                onClick={() => setShowHistoricalComparison(!showHistoricalComparison)}
                className="text-xs px-3 py-1 rounded-full"
                aria-label={showHistoricalComparison ? 'Hide historical comparison' : 'Show historical comparison'}
              >
                {showHistoricalComparison ? 'Hide' : 'Show'}
              </Button>
            </div>

            {showHistoricalComparison && (
              <div className="flex flex-col gap-4">
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Compare your tax liability for {CURRENT_TAX_YEAR} vs {PREV_TAX_YEAR}.
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-4">
                    <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">{PREV_TAX_YEAR}</p>
                    <p className="font-serif text-xl text-[var(--color-text-primary)]">{formatGBP(Math.round(prevYearTax))}</p>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1">Personal allowance: {formatGBP(prevYearPersonalAllowance)}</p>
                  </div>
                  <div className={`rounded-card border p-4 ${taxDifference > 0 ? 'border-[var(--color-error)] bg-[var(--color-error)]/5' : taxDifference < 0 ? 'border-[var(--color-success)]/40 bg-[var(--color-success)]/10' : 'border-[var(--color-primary)]/20 bg-[var(--color-surface)]'}`}>
                    <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">{CURRENT_TAX_YEAR}</p>
                    <p className="font-serif text-xl text-[var(--color-text-primary)]">{formatGBP(Math.round(incomeTax))}</p>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1">Personal allowance: {formatGBP(personalAllowance)}</p>
                  </div>
                </div>

                {taxDifference !== 0 && (
                  <div className={`rounded-card p-3 ${taxDifference > 0 ? 'bg-[var(--color-error)]/5 border border-[var(--color-error)]/30' : 'bg-[var(--color-success)]/10 border border-[var(--color-success)]/40'}`}>
                    <p className={`text-xs font-medium ${taxDifference > 0 ? 'text-[var(--color-error)]' : 'text-[var(--color-success)]'}`}>
                      {taxDifference > 0
                        ? `You pay ${formatGBP(Math.round(taxDifference))} MORE tax in ${CURRENT_TAX_YEAR} due to frozen personal allowance`
                        : `You pay ${formatGBP(Math.round(Math.abs(taxDifference)))} LESS tax in ${CURRENT_TAX_YEAR}`
                      }
                    </p>
                  </div>
                )}

                <div className="bg-[var(--color-primary)]/5 rounded-card p-3">
                  <p className="text-xs text-[var(--color-text-primary)] font-medium mb-1">Why the difference?</p>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    The personal allowance has been frozen at £{UK_INCOME_TAX_BANDS.personalAllowance.toLocaleString()} since 2021/22. In previous years it would have increased with inflation. This "fiscal drag" means more income is dragged into higher tax brackets.
                  </p>
                </div>
              </div>
            )}
          </div>
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Annual Income Tax"
              value={formatGBP(Math.round(incomeTax))}
              sublabel={`${(incomeTax / Math.max(1, taxableAfterPA) * 100).toFixed(1)}% effective rate`}
              variant="primary"
            />
          </div>

          {taxBands.length > 0 && (
            <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:bg-[var(--color-primary)]/5 transition-colors">
              <TaxBandsChart
                bands={taxBands}
                taxableIncome={taxableAfterPension}
                personalAllowance={personalAllowance}
                country={country}
              />
            </div>
          )}

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:bg-[var(--color-primary)]/5 transition-colors">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Allowances</p>
            </div>
            {[
              { label: "Personal Allowance", value: formatGBP(personalAllowance), color: "text-[var(--color-success)]" },
              ...(pensionAnnual > 0 ? [{ label: "Pension deduction", value: `-${formatGBP(pensionAnnual)}`, color: "text-[var(--color-success)]" as const }] : []),
              { label: "Taxable income", value: formatGBP(taxableAfterPension), bold: true },
            ].map(({ label, value, color, bold }) => (
              <div key={label} className={`flex items-start justify-between gap-3 ${bold ? 'border-t border-[var(--color-primary)]/10 pt-3' : ''}`}>
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className={`text-sm ${color || (bold ? 'font-bold text-[var(--color-text-primary)]' : 'font-semibold text-[var(--color-text-primary)]')} tabular-nums`}>{value}</span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 p-6 hover:shadow-lg hover:border-[var(--color-primary)]/30 transition-all duration-300">
            <ResultCard
              label="Monthly Tax"
              value={formatGBP(Math.round(monthlyTax))}
              sublabel={`${formatGBP(Math.round(incomeTax / 52))}/week`}
              variant="neutral"
            />
          </div>
        </>
      }
    />
    </>
  );
}
