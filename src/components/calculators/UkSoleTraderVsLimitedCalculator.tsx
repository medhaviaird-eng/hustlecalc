"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeIncomeTax } from "@/lib/uk-tax-engine";
import { NI_BANDS } from "@/lib/uk-tax-data";
import { clampNumber } from "@/lib/validation";

export function UkSoleTraderVsLimitedCalculator() {
  const [profit, setProfit] = useState(60000);
  const [corpTaxRate, setCorpTaxRate] = useState(25);

  // Income tax API result
  const [incomeTaxApi, setIncomeTaxApi] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const TRADING_ALLOWANCE = 1000;
  const soleNetProfit = Math.max(0, profit - TRADING_ALLOWANCE);

  // Sole trader income tax API call
  useEffect(() => {
    if (soleNetProfit <= 0) { setIncomeTaxApi(null); return; }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/income-tax", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taxableIncome: soleNetProfit, country: "england" }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then(data => { if (!controller.signal.aborted) setIncomeTaxApi(data.incomeTax); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [soleNetProfit]);

  const soleIncomeTax = incomeTaxApi ?? computeIncomeTax(soleNetProfit, "england");
  const class2Annual = soleNetProfit >= 12570 ? 3.45 * 52 : 0;
  const class4First = Math.min(Math.max(0, soleNetProfit - 12570), NI_BANDS.upperEarningsLimit - 12570) * 0.06;
  const class4Second = Math.max(0, soleNetProfit - NI_BANDS.upperEarningsLimit) * 0.02;
  const soleClass4 = class4First + class4Second;
  const soleTotalTax = soleIncomeTax + class2Annual + soleClass4;
  const soleTakeHome = soleNetProfit - soleTotalTax;

  // Limited company
  const corpTax = Math.max(0, profit) * (corpTaxRate / 100);
  const afterCorpTax = Math.max(0, profit) - corpTax;
  const salary = 12570;
  const remaining = afterCorpTax - salary;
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

  const safeWinner = Number.isFinite(ltdTakeHome) && Number.isFinite(soleTakeHome) ? winner : "N/A";
  const safeMonthly = Number.isFinite(ltdTakeHome) && Number.isFinite(soleTakeHome)
    ? Math.max(ltdTakeHome, soleTakeHome) / 12
    : 0;
  const profitTooLowForLtd = profit < salary;

  const resultsSummary = `Profit: £${profit.toLocaleString()} | Better: ${safeWinner} | Take-home: ${formatGBP2(safeMonthly)}/mo | Diff: ${formatGBP(Math.round(savings))}/yr`;

  return (
    <>
      <CalculatorActions calculatorName="UK Sole Trader vs Limited Company Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-amber-500/10 border border-primary/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-amber-500/30 rounded-full" />
          <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center shadow-lg shadow-primary/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-secondary mb-1">Business Structure</p>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl text-primary">Sole Trader vs Limited Company</h2>
                {isLoading && (
                  <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                    syncing
                  </span>
                )}
              </div>
              <p className="text-sm text-secondary leading-relaxed">Compare take-home pay between self-employed and limited company structures</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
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
        </>
      }
      right={
        <>
          {profitTooLowForLtd && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Note:</strong> Profit of {formatGBP(profit)} is below the salary threshold ({formatGBP(salary)}). Ltd comparison requires profit above {formatGBP(salary)} to pay a salary. Showing sole trader scenario only.
              </p>
            </div>
          )}
          <ResultCard
            label={`Better: ${safeWinner}`}
            value={formatGBP2(safeMonthly)}
            sublabel={`${safeWinner} saves £${Math.round(savings).toLocaleString()}/yr more`}
            variant="primary"
          />

          {/* Sole Trader */}
          <div className={`rounded-card border p-5 flex flex-col gap-3 hover:bg-primary/5 transition-colors ${winner === "Sole Trader" ? "border-green-400 bg-green-50" : "border-primary/20 bg-surface"}`}>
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
          <div className={`rounded-card border p-5 flex flex-col gap-3 hover:bg-primary/5 transition-colors ${winner === "Limited Company" ? "border-green-400 bg-green-50" : "border-primary/20 bg-surface"}`}>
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

          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center hover:bg-primary/5 transition-colors">
            <p className="text-xs text-secondary leading-relaxed">
              Ltd also gets: limited liability protection, pension contribution flexibility, director's loan rules. Sole trader: simpler accounts, no Companies House filing. Consult an accountant for your specific situation.
            </p>
          </div>
        </>
      }
    />
    </>
  );
}
