"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { clampNumber, validateCurrency } from "@/lib/validation";

// Maximum savings balance to prevent numeric overflow / DoS
const MAX_SAVINGS_BALANCE = 10_000_000;

export function UkSavingsInterestTaxCalculator() {
  const [savingsBalance, setSavingsBalance] = useState(25000);
  const [annualRate, setAnnualRate] = useState(4.5);
  const [incomeTaxBand, setIncomeTaxBand] = useState<string>("basic");

  const PSA_LIMITS: Record<string, number> = { basic: 1000, higher: 500, additional: 0 };
  const MARGINAL_RATES: Record<string, number> = { basic: 0.20, higher: 0.40, additional: 0.45 };
  const BAND_LABELS: Record<string, string> = { basic: "Basic rate (20%)", higher: "Higher rate (40%)", additional: "Additional rate (45%)" };

  const grossInterest = savingsBalance * (annualRate / 100);
  const psaLimit = PSA_LIMITS[incomeTaxBand] ?? 1000;
  const taxableInterest = Math.max(0, grossInterest - psaLimit);
  const taxOnInterest = taxableInterest * MARGINAL_RATES[incomeTaxBand];
  const netInterest = grossInterest - taxOnInterest;
  const effectiveRate = grossInterest > 0 ? taxOnInterest / grossInterest : 0;
  const netAPY = (netInterest / savingsBalance) * 100;

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header */}
      <div className="flex items-center gap-3 animate-fade-in-up" style={{ animationDelay: '0ms' }}>
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500/20 to-green-500/5 flex items-center justify-center shadow-sm border border-green-500/10">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600">
            <path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/>
            <path d="M2 9v1c0 1.1.9 2 2 2h1"/>
            <path d="M16 11h.01"/>
          </svg>
        </div>
        <div>
          <h2 className="font-serif text-2xl text-primary">Savings Interest Tax Calculator</h2>
          <p className="text-xs text-secondary">Calculate how much tax you owe on your savings interest</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-fade-in-up" style={{ animationDelay: '50ms' }}>
            <InputField
              label="Savings balance"
              prefix="£"
              value={savingsBalance.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                // Validate and clamp to prevent DoS via extreme values
                setSavingsBalance(validateCurrency(Number(raw) || 0, MAX_SAVINGS_BALANCE));
              }}
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            <SliderInput
              label="Annual interest rate"
              value={annualRate}
              onChange={(v) => setAnnualRate(clampNumber(v, 0.1, 10))}
              min={0.1}
              max={10}
              step={0.1}
              formatValue={(v) => `${v}%`}
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: '150ms' }}>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-primary">Income tax band</span>
              <select
                value={incomeTaxBand}
                onChange={(e) => setIncomeTaxBand(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-primary/20 bg-surface text-sm text-primary hover:border-primary/40 focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all cursor-pointer"
              >
                <option value="basic">Basic rate (20%) — PSA: £1,000</option>
                <option value="higher">Higher rate (40%) — PSA: £500</option>
                <option value="additional">Additional rate (45%) — PSA: £0</option>
              </select>
            </div>
          </div>

          {incomeTaxBand !== "basic" && (
            <div className="bg-amber-50 border border-amber-200/60 rounded-xl p-4 animate-fade-in-up hover:shadow-md hover:border-amber-300/80 transition-all duration-300" style={{ animationDelay: '200ms' }}>
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-amber-100/60 flex items-center justify-center flex-shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 8v4M12 16h.01"/>
                  </svg>
                </div>
                <p className="text-xs text-amber-800 leading-relaxed">
                  <strong>Higher rate PSA:</strong> Your PSA is only £{psaLimit.toLocaleString()}. Every £1 of interest above that is taxed at {BAND_LABELS[incomeTaxBand]}. Consider moving savings to ISAs to avoid tax.
                </p>
              </div>
            </div>
          )}

          {taxableInterest > 0 && (
            <div className="bg-red-50 border border-red-200/60 rounded-xl p-4 animate-fade-in-up hover:shadow-md hover:border-red-300/80 transition-all duration-300" style={{ animationDelay: '250ms' }}>
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-red-100/60 flex items-center justify-center flex-shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-600">
                    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                    <line x1="12" y1="9" x2="12" y2="13"/>
                    <line x1="12" y1="17" x2="12.01" y2="17"/>
                  </svg>
                </div>
                <p className="text-xs text-red-800 leading-relaxed">
                  <strong>Taxable:</strong> {formatGBP(Math.round(grossInterest))} interest exceeds your £{psaLimit.toLocaleString()} PSA. HMRC will tax {formatGBP(Math.round(taxableInterest))} at {BAND_LABELS[incomeTaxBand]}. Consider moving to ISAs.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            <ResultCard
              label="Net Annual Interest"
              value={formatGBP(Math.round(netInterest))}
              sublabel={`Net APY: ${netAPY.toFixed(2)}% (vs ${annualRate}% gross)`}
              variant="primary"
            />
          </div>

          <div className="rounded-xl border border-primary/10 bg-gradient-to-b from-surface to-primary/[0.02] p-5 flex flex-col gap-3 animate-fade-in-up hover:shadow-lg hover:border-primary/20 transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Interest Breakdown</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Gross interest</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(grossInterest))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">PSA limit ({BAND_LABELS[incomeTaxBand]})</span>
              <span className="text-sm font-semibold text-green-600 tabular-nums">-{formatGBP(psaLimit)} tax-free</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Taxable at {BAND_LABELS[incomeTaxBand]}</span>
              <span className="text-sm font-semibold text-red-500 tabular-nums">{formatGBP(Math.round(taxableInterest))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Tax owed</span>
              <span className="text-sm font-semibold text-red-500 tabular-nums">-{formatGBP(Math.round(taxOnInterest))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 mt-1 flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm font-semibold text-primary">Net interest</span>
              <span className="text-sm font-bold text-green-600 tabular-nums">{formatGBP(Math.round(netInterest))}</span>
            </div>
          </div>

          <div className="rounded-xl border border-green-200/50 bg-gradient-to-b from-green-50/50 to-green-100/30 p-5 text-center animate-fade-in-up hover:shadow-md hover:border-green-300/60 transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <p className="text-xs uppercase tracking-wider text-green-700 font-medium mb-2">Net APY vs Gross</p>
            <p className="font-serif text-3xl text-green-700">{netAPY.toFixed(2)}%</p>
            <p className="text-xs text-secondary mt-2">vs {annualRate}% gross — you effectively lose {effectiveRate.toFixed(1)}% of interest to tax</p>
          </div>
        </div>
      </div>
    </div>
  );
}