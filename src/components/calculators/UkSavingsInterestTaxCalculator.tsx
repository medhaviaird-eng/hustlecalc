"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { clampNumber, validateCurrency } from "@/lib/validation";
import { PSA_LIMITS, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { TaxBreakdownChart, TaxBreakdownData } from "@/components/ui/TaxBreakdownChart";
import { CalculatorActions } from "@/components/CalculatorActions";

// Maximum savings balance to prevent numeric overflow / DoS
const MAX_SAVINGS_BALANCE = 10_000_000;

type TaxBand = "basic" | "higher" | "additional";

export function UkSavingsInterestTaxCalculator() {
  const [savingsBalance, setSavingsBalance] = useState(25000);
  const [annualRate, setAnnualRate] = useState(4.5);
  const [incomeTaxBand, setIncomeTaxBand] = useState<TaxBand>("basic");
  
  const MARGINAL_RATES: Record<TaxBand, number> = {
    basic: UK_INCOME_TAX_BANDS.basicRate.rate,
    higher: UK_INCOME_TAX_BANDS.higherRate.rate,
    additional: UK_INCOME_TAX_BANDS.additionalRate.rate,
  };
  const BAND_LABELS: Record<TaxBand, string> = {
    basic: `Basic rate (${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}%)`,
    higher: `Higher rate (${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}%)`,
    additional: `Additional rate (${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}%)`,
  };

  // Client-side computation
  const clientGrossInterest = savingsBalance * (annualRate / 100);
  const clientPsaLimit = PSA_LIMITS[incomeTaxBand] ?? 1000;
  const clientTaxableInterest = Math.max(0, clientGrossInterest - clientPsaLimit);
  const clientTaxOnInterest = clientTaxableInterest * MARGINAL_RATES[incomeTaxBand];
  const clientNetInterest = clientGrossInterest - clientTaxOnInterest;
  const clientEffectiveRate = clientGrossInterest > 0 ? clientTaxOnInterest / clientGrossInterest : 0;
  const clientNetAPY = (clientNetInterest / Math.max(1, savingsBalance)) * 100;

  // Client-side computed values
  const grossInterest = clientGrossInterest;
  const psaLimit = clientPsaLimit;
  const taxableInterest = clientTaxableInterest;
  const taxOnInterest = clientTaxOnInterest;
  const netInterest = clientNetInterest;
  const effectiveRate = clientEffectiveRate;
  const netAPY = clientNetAPY;

  const savingsChartData: TaxBreakdownData = {
    incomeTax: taxOnInterest,
    nationalInsurance: 0,
    studentLoan: 0,
    pension: 0,
    netAnnual: netInterest,
  };

  const resultsSummary = `Savings: ${formatGBP(savingsBalance)}, Rate: ${annualRate}%, Tax band: ${incomeTaxBand}, Gross interest: ${formatGBP(Math.round(grossInterest))}, Tax: ${formatGBP(Math.round(taxOnInterest))}, Net: ${formatGBP(Math.round(netInterest))}`;

  return (
    <>
      <CalculatorActions calculatorName="Savings Interest Tax" resultsSummary={resultsSummary} />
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
                <path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/>
                <path d="M2 9v1c0 1.1.9 2 2 2h1"/>
                <path d="M16 11h.01"/>
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Savings</p>
              <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Savings Interest Tax Calculator</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate how much tax you owe on your savings interest</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Savings balance"
            prefix="£"
            value={savingsBalance.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setSavingsBalance(validateCurrency(Number(raw) || 0, MAX_SAVINGS_BALANCE));
            }}
          />
          <SliderInput
            label="Annual interest rate"
            value={annualRate}
            onChange={(v) => setAnnualRate(clampNumber(v, 0.1, 10))}
            min={0.1}
            max={10}
            step={0.1}
            formatValue={(v) => `${v}%`}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-[var(--color-text-primary)]">Income tax band</span>
            <select
              value={incomeTaxBand}
              onChange={(e) => setIncomeTaxBand(e.target.value as TaxBand)}
              className="w-full px-3 py-2.5 rounded-lg border border-[var(--color-primary)]/20 bg-[var(--color-surface)] text-sm text-[var(--color-text-primary)] hover:border-[var(--color-primary)]/40 focus-visible:border-[var(--color-primary)] focus-visible:ring-1 focus-visible:ring-[var(--color-primary)]/20 transition-all cursor-pointer"
            >
              <option value="basic">Basic rate (20%) — PSA: £{PSA_LIMITS.basic.toLocaleString()}</option>
              <option value="higher">Higher rate (40%) — PSA: £{PSA_LIMITS.higher.toLocaleString()} (cut from April 2026)</option>
              <option value="additional">Additional rate (45%) — PSA: £{PSA_LIMITS.additional.toLocaleString()}</option>
            </select>
          </div>
          {incomeTaxBand !== "basic" && (
            <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-xl p-4 hover:shadow-md hover:border-[var(--color-warning)]/50 transition-all duration-300">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-[var(--color-warning)]/20 flex items-center justify-center flex-shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)]">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 8v4M12 16h.01"/>
                  </svg>
                </div>
                <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                  <strong>Higher rate PSA:</strong> Your PSA is only £{psaLimit.toLocaleString()}. Every £1 of interest above that is taxed at {BAND_LABELS[incomeTaxBand]}. Consider moving savings to ISAs to avoid tax.
                </p>
              </div>
            </div>
          )}
          {taxableInterest > 0 && (
            <div className="bg-[var(--color-error)]/10 border border-[var(--color-error)]/30 rounded-xl p-4 hover:shadow-md hover:border-[var(--color-error)]/50 transition-all duration-300">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-[var(--color-error)]/20 flex items-center justify-center flex-shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-error)]">
                    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                    <line x1="12" y1="9" x2="12" y2="13"/>
                    <line x1="12" y1="17" x2="12.01" y2="17"/>
                  </svg>
                </div>
                <p className="text-xs text-[var(--color-error)] leading-relaxed">
                  <strong>Taxable:</strong> {formatGBP(Math.round(grossInterest))} interest exceeds your £{psaLimit.toLocaleString()} PSA. HMRC will tax {formatGBP(Math.round(taxableInterest))} at {BAND_LABELS[incomeTaxBand]}. Consider moving to ISAs.
                </p>
              </div>
            </div>
          )}
        </>
      }
      right={
        <>
          <ResultCard
            label="Net Annual Interest"
            value={formatGBP(Math.round(netInterest))}
            sublabel={`Net APY: ${netAPY.toFixed(2)}% (vs ${annualRate}% gross)`}
            variant="primary"
          />
          {taxOnInterest > 0 && (
            <TaxBreakdownChart data={savingsChartData} grossAnnual={Math.round(grossInterest)} />
          )}
          <div className="rounded-xl border border-[var(--color-primary)]/10 bg-gradient-to-b from-[var(--color-surface)] to-[var(--color-primary)]/2 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/20 transition-all duration-300">
            <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Interest Breakdown</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-[var(--color-text-secondary)]">Gross interest</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(Math.round(grossInterest))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-[var(--color-text-secondary)]">PSA limit ({BAND_LABELS[incomeTaxBand]})</span>
              <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">-{formatGBP(psaLimit)} tax-free</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-[var(--color-text-secondary)]">Taxable at {BAND_LABELS[incomeTaxBand]}</span>
              <span className="text-sm font-semibold text-[var(--color-error)] tabular-nums">{formatGBP(Math.round(taxableInterest))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-[var(--color-text-secondary)]">Tax owed</span>
              <span className="text-sm font-semibold text-[var(--color-error)] tabular-nums">-{formatGBP(Math.round(taxOnInterest))}</span>
            </div>
            <div className="border-t border-[var(--color-primary)]/10 pt-3 mt-1 flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Net interest</span>
              <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">{formatGBP(Math.round(netInterest))}</span>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 p-5 text-center hover:shadow-md hover:border-[var(--color-success)]/60 transition-all duration-300">
            <p className="text-xs uppercase tracking-wider text-[var(--color-success)] font-medium mb-2">Net APY vs Gross</p>
            <p className="font-serif text-3xl text-[var(--color-success)]">{netAPY.toFixed(2)}%</p>
            <p className="text-xs text-[var(--color-text-secondary)] mt-2">vs {annualRate}% gross — you effectively lose {effectiveRate.toFixed(1)}% of interest to tax</p>
          </div>
        </>
      }
    />
    </>
  );
}