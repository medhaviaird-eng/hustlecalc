"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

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
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Savings balance"
            prefix="£"
            value={savingsBalance.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setSavingsBalance(Number(raw) || 0);
            }}
          />
          <SliderInput
            label="Annual interest rate"
            value={annualRate}
            onChange={setAnnualRate}
            min={0.1}
            max={10}
            step={0.1}
            formatValue={(v) => `${v}%`}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-primary">Income tax band</span>
            <select
              value={incomeTaxBand}
              onChange={(e) => setIncomeTaxBand(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary"
            >
              <option value="basic">Basic rate (20%) — PSA: £1,000</option>
              <option value="higher">Higher rate (40%) — PSA: £500</option>
              <option value="additional">Additional rate (45%) — PSA: £0</option>
            </select>
          </div>

          {incomeTaxBand !== "basic" && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Higher rate PSA:</strong> Your PSA is only £{psaLimit.toLocaleString()}. Every £1 of interest above that is taxed at {BAND_LABELS[incomeTaxBand]}. Consider moving savings to ISAs to avoid tax.
              </p>
            </div>
          )}

          {taxableInterest > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>⚠ Taxable:</strong> {formatGBP(Math.round(grossInterest))} interest exceeds your £{psaLimit.toLocaleString()} PSA. HMRC will tax {formatGBP(Math.round(taxableInterest))} at {BAND_LABELS[incomeTaxBand]}. Consider moving to ISAs.
              </p>
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Net Annual Interest"
            value={formatGBP(Math.round(netInterest))}
            sublabel={`Net APY: ${netAPY.toFixed(2)}% (vs ${annualRate}% gross)`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Interest Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross interest</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(grossInterest))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">PSA limit ({BAND_LABELS[incomeTaxBand]})</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">-{formatGBP(psaLimit)} tax-free</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Taxable at {BAND_LABELS[incomeTaxBand]}</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">{formatGBP(Math.round(taxableInterest))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Tax owed</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP(Math.round(taxOnInterest))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net interest</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(netInterest))}</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">Net APY vs Gross</p>
            <p className="font-serif text-2xl text-primary">{netAPY.toFixed(2)}%</p>
            <p className="text-xs text-secondary mt-1">vs {annualRate}% gross — you effectively lose {effectiveRate.toFixed(1)}% of interest to tax</p>
          </div>
        </div>
      </div>
    </div>
  );
}