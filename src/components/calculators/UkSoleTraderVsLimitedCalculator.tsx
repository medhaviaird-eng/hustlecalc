"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeIncomeTax } from "@/lib/uk-tax-engine";
import { clampNumber } from "@/lib/validation";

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

  // Limited company - guard against zero/negative profit
  const corpTax = Math.max(0, profit) * (corpTaxRate / 100);
  const afterCorpTax = Math.max(0, profit) - corpTax;
  // Draw salary of £12,570 (PA, tax-free, NI-free) - only meaningful if afterCorpTax > 0
  const salary = 12570;
  const remaining = afterCorpTax - salary;
  // Dividend tax: allowance applied to total dividend first, then basic/higher rate split
  const basicRateBand = 25130;
  const afterDividendAllowance = Math.max(0, remaining - 500);
  const dividendInBasic = Math.min(afterDividendAllowance, basicRateBand);
  const dividendAboveBasic = Math.max(0, afterDividendAllowance - basicRateBand);
  const dividendTax = dividendInBasic * 0.0875 + dividendAboveBasic * 0.3375;
  const dividenNet = remaining - dividendTax;
  const ltdTakeHome = Math.max(0, salary + dividenNet);
  const ltdTotalTax = corpTax + dividendTax;

  const winner = ltdTakeHome > soleTakeHome ? "Limited Company" : "Sole Trader";
  const savings = Math.abs(ltdTakeHome - soleTakeHome);

  // Guard against invalid calculations
  const safeWinner = Number.isFinite(ltdTakeHome) && Number.isFinite(soleTakeHome) ? winner : "N/A";
  const safeMonthly = Number.isFinite(ltdTakeHome) && Number.isFinite(soleTakeHome)
    ? Math.max(ltdTakeHome, soleTakeHome) / 12
    : 0;
  const profitTooLowForLtd = profit < salary;

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header */}
      <div className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
            <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
            <line x1="12" y1="22.08" x2="12" y2="12" />
          </svg>
        </div>
        <div>
          <h2 className="font-serif text-xl text-primary">Sole Trader vs Limited Company</h2>
          <p className="text-xs text-secondary">Compare take-home pay between self-employed and limited company structures</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
          <InputField
            label="Business profit (annual)"
            prefix="£"
            value={profit.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setProfit(clampNumber(Number(raw) || 0, 0, 100_000_000));
            }}
            helper="Profit after allowable expenses but before tax"
          />
          </div>
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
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
          </div>
          <div className="bg-amber-50 border border-amber-300 rounded-card p-4 animate-slide-up" style={{ animationDelay: '150ms' }}>
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Corp tax note:</strong> 25% on profits over £250k, 19% on profits under £50k, marginal relief in between. Simplified here — use 25% for most owner-directors.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {profitTooLowForLtd && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4 animate-slide-up" style={{ animationDelay: '100ms' }}>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Note:</strong> Profit of {formatGBP(profit)} is below the salary threshold ({formatGBP(salary)}). Ltd comparison requires profit above {formatGBP(salary)} to pay a salary. Showing sole trader scenario only.
              </p>
            </div>
          )}
          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
          <ResultCard
            label={`Better: ${safeWinner}`}
            value={formatGBP2(safeMonthly)}
            sublabel={`${safeWinner} saves £${Math.round(savings).toLocaleString()}/yr more`}
            variant="primary"
          />
          </div>

          {/* Sole Trader */}
          <div className={`rounded-card border p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors ${winner === "Sole Trader" ? "border-green-400 bg-green-50" : "border-primary/20 bg-surface"}`}>
            <div className="flex items-center gap-2">
              {winner === "Sole Trader" && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              )}
              <p className="text-xs uppercase tracking-wider font-medium text-primary">Sole Trader</p>
              {winner === "Sole Trader" && <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded">Better</span>}
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Income tax</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(soleIncomeTax))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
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
          <div className={`rounded-card border p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors ${winner === "Limited Company" ? "border-green-400 bg-green-50" : "border-primary/20 bg-surface"}`}>
            <div className="flex items-center gap-2">
              {winner === "Limited Company" && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              )}
              <p className="text-xs uppercase tracking-wider font-medium text-primary">Limited Company</p>
              {winner === "Limited Company" && <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded">Better</span>}
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Corporation tax ({corpTaxRate}%)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(corpTax))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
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

          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '200ms' }}>
            <p className="text-xs text-secondary leading-relaxed">
              Ltd also gets: limited liability protection, pension contribution flexibility, director's loan rules. Sole trader: simpler accounts, no Companies House filing. Consult an accountant for your specific situation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
