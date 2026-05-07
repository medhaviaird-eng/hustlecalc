"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";

export function UkDividendTaxCalculator() {
  const [dividendAmount, setDividendAmount] = useState(20000);
  const [incomeTaxBand, setIncomeTaxBand] = useState<string>("basic");

  const ALLOWANCE = 500;
  const rates: Record<string, number> = { basic: 0.0875, higher: 0.3375, additional: 0.3935 };
  const rateLabels: Record<string, string> = { basic: "Basic 8.75%", higher: "Higher 33.75%", additional: "Top 39.35%" };

  const rate = rates[incomeTaxBand] ?? 0.0875;
  const afterAllowance = Math.max(0, dividendAmount - ALLOWANCE);
  const tax = afterAllowance * rate;
  const net = dividendAmount - tax;
  const effectiveRate = dividendAmount > 0 ? tax / dividendAmount : 0;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Total dividend income (gross)"
            prefix="£"
            value={dividendAmount.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setDividendAmount(Number(raw) || 0);
            }}
          />
          <SelectField
            label="Your income tax band"
            value={incomeTaxBand}
            onChange={(e) => setIncomeTaxBand(e.target.value)}
            options={[
              { value: "basic", label: "Basic rate (20%)" },
              { value: "higher", label: "Higher rate (40%)" },
              { value: "additional", label: "Additional rate (45%)" },
            ]}
          />
          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>2024-25 rates:</strong> £500 dividend allowance. Basic rate: 8.75%. Higher rate: 33.75%. Additional rate: 39.35%. Rates include a 1.25% NIC levy introduced in 2022.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Net Dividend"
            value={formatGBP2(net)}
            sublabel={`Taxed at ${rateLabels[incomeTaxBand]}`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross dividend</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(dividendAmount)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Dividend allowance</span>
              <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(ALLOWANCE)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Taxable amount</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(afterAllowance))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Dividend tax ({rateLabels[incomeTaxBand]})</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP(Math.round(tax))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net dividend</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(net))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Effective rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{(effectiveRate * 100).toFixed(2)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
