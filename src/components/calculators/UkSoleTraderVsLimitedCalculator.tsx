"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeIncomeTax } from "@/lib/uk-tax-engine";

export function UkSoleTraderVsLimitedCalculator() {
  const [profit, setProfit] = useState(60000);
  const [corpTaxRate, setCorpTaxRate] = useState(25);

  // Sole trader
  const TRADING_ALLOWANCE = 1000;
  const soleNetProfit = Math.max(0, profit - TRADING_ALLOWANCE);
  const soleIncomeTax = computeIncomeTax(soleNetProfit, "england");
  const class2Annual = soleNetProfit >= 12570 ? 3.45 * 52 : 0;
  const class4First = Math.min(Math.max(0, soleNetProfit - 12570), 50270 - 12570) * 0.06;
  const class4Second = Math.max(0, soleNetProfit - 50270) * 0.02;
  const soleClass4 = class4First + class4Second;
  const soleTotalTax = soleIncomeTax + class2Annual + soleClass4;
  const soleTakeHome = soleNetProfit - soleTotalTax;

  // Limited company
  const corpTax = profit * (corpTaxRate / 100);
  const afterCorpTax = profit - corpTax;
  // Draw salary of £12,570 (PA, tax-free, NI-free)
  const salary = 12570;
  const remaining = afterCorpTax - salary;
  // Dividend tax: first £500 tax-free, then basic rate at 8.75%
  // Basic rate band remaining: 37700 - 12570 = 25130
  const basicRateBand = 37700 - 12570; // 25130
  const dividendInBasic = Math.min(remaining, basicRateBand);
  const dividendAboveBasic = Math.max(0, remaining - basicRateBand);
  const dividendTax = Math.max(0, dividendInBasic - 500) * 0.0875 + dividendAboveBasic * 0.3375;
  const dividenNet = remaining - dividendTax;
  const ltdTakeHome = salary + dividenNet;
  const ltdTotalTax = corpTax + dividendTax;

  const winner = ltdTakeHome > soleTakeHome ? "Limited Company" : "Sole Trader";
  const savings = Math.abs(ltdTakeHome - soleTakeHome);

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Business profit (annual)"
            prefix="£"
            value={profit.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setProfit(Number(raw) || 0);
            }}
            helper="Profit after allowable expenses but before tax"
          />
          <SliderInput
            label="Corporation tax rate"
            value={corpTaxRate}
            onChange={setCorpTaxRate}
            min={19}
            max={25}
            step={1}
            formatValue={(v) => `${v}%`}
            helper="25% standard rate, 19% small profits rate (under £50k)"
          />
          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Corp tax note:</strong> 25% on profits over £250k, 19% on profits under £50k, marginal relief in between. Simplified here — use 25% for most owner-directors.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label={`Better: ${winner}`}
            value={formatGBP2(Math.max(ltdTakeHome, soleTakeHome) / 12)}
            sublabel={`${winner} saves £${Math.round(savings).toLocaleString()}/yr more`}
            variant="primary"
          />

          {/* Sole Trader */}
          <div className={`rounded-card border p-5 flex flex-col gap-3 ${winner === "Sole Trader" ? "border-green-400 bg-green-50" : "border-primary/20 bg-surface"}`}>
            <div className="flex items-start justify-between">
              <p className="text-xs uppercase tracking-wider font-medium text-primary">Sole Trader</p>
              {winner === "Sole Trader" && <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded">Better</span>}
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Income tax</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(soleIncomeTax))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Class 2 + Class 4 NIC</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(class2Annual + soleClass4))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total tax</span>
              <span className="text-sm font-bold text-red-600 tabular-nums">{formatGBP(Math.round(soleTotalTax))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Annual take-home</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(soleTakeHome))}</span>
            </div>
          </div>

          {/* Limited Company */}
          <div className={`rounded-card border p-5 flex flex-col gap-3 ${winner === "Limited Company" ? "border-green-400 bg-green-50" : "border-primary/20 bg-surface"}`}>
            <div className="flex items-start justify-between">
              <p className="text-xs uppercase tracking-wider font-medium text-primary">Limited Company</p>
              {winner === "Limited Company" && <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded">Better</span>}
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Corporation tax ({corpTaxRate}%)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(corpTax))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Dividend tax</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(dividendTax))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total tax</span>
              <span className="text-sm font-bold text-red-600 tabular-nums">{formatGBP(Math.round(ltdTotalTax))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Annual take-home</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(ltdTakeHome))}</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center">
            <p className="text-xs text-secondary leading-relaxed">
              Ltd also gets: limited liability protection, pension contribution flexibility, director's loan rules. Sole trader: simpler accounts, no Companies House filing. Consult an accountant for your specific situation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}