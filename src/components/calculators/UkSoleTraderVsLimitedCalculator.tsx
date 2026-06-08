"use client";

import { useState, useEffect } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeIncomeTax } from "@/lib/uk-tax-engine";
import { CLASS4_NI_BANDS, CLASS2_NI_RATES, UK_INCOME_TAX_BANDS, DIVIDEND_RATES, TRADING_ALLOWANCE, CORPORATION_TAX_RATES } from "@/lib/uk-tax-data";
import { clampNumber } from "@/lib/validation";

export function UkSoleTraderVsLimitedCalculator() {
  const [profit, setProfit] = useState(60000);
  const [corpTaxRate, setCorpTaxRate] = useState(CORPORATION_TAX_RATES.mainRate * 100);

  const soleNetProfit = Math.max(0, profit - TRADING_ALLOWANCE);

  const soleIncomeTax = computeIncomeTax(soleNetProfit, "england");
  const class2Annual = soleNetProfit >= CLASS4_NI_BANDS.lowerProfitLimit ? CLASS2_NI_RATES.weeklyRate * 52 : 0;
  const class4First = Math.min(Math.max(0, soleNetProfit - CLASS4_NI_BANDS.lowerProfitLimit), CLASS4_NI_BANDS.upperProfitLimit - CLASS4_NI_BANDS.lowerProfitLimit) * CLASS4_NI_BANDS.mainRate;
  const class4Second = Math.max(0, soleNetProfit - CLASS4_NI_BANDS.upperProfitLimit) * CLASS4_NI_BANDS.additionalRate;
  const soleClass4 = class4First + class4Second;
  const soleTotalTax = soleIncomeTax + class2Annual + soleClass4;
  const soleTakeHome = soleNetProfit - soleTotalTax;

  // Limited company
  const corpTax = Math.max(0, profit) * (corpTaxRate / 100);
  const afterCorpTax = Math.max(0, profit) - corpTax;
  const salary = UK_INCOME_TAX_BANDS.personalAllowance;
  const remaining = afterCorpTax - salary;
  const basicRateBand = UK_INCOME_TAX_BANDS.basicRate.threshold - UK_INCOME_TAX_BANDS.personalAllowance;
  const higherRateBand = UK_INCOME_TAX_BANDS.higherRate.threshold - UK_INCOME_TAX_BANDS.basicRate.threshold;
  const afterDividendAllowance = Math.max(0, remaining - DIVIDEND_RATES.allowance);
  const dividendInBasic = Math.min(afterDividendAllowance, basicRateBand);
  const dividendInHigher = Math.max(0, Math.min(afterDividendAllowance - basicRateBand, higherRateBand));
  const dividendInAdditional = Math.max(0, afterDividendAllowance - basicRateBand - higherRateBand);
  const dividendTax = dividendInBasic * DIVIDEND_RATES.basicRate + dividendInHigher * DIVIDEND_RATES.higherRate + dividendInAdditional * DIVIDEND_RATES.additionalRate;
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
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
          <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Business Structure</p>
              <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Sole Trader vs Limited Company</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Compare take-home pay between self-employed and limited company structures</p>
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
          <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/40 rounded-card p-4">
            <p className="text-xs text-[var(--color-warning)] leading-relaxed">
              <strong>Corp tax note:</strong> {CORPORATION_TAX_RATES.mainRate * 100}% on profits over {formatGBP(CORPORATION_TAX_RATES.mainRateThreshold)}, {CORPORATION_TAX_RATES.smallProfitsRate * 100}% on profits under {formatGBP(CORPORATION_TAX_RATES.smallProfitsThreshold)}, marginal relief in between. Simplified here — use {CORPORATION_TAX_RATES.mainRate * 100}% for most owner-directors.
            </p>
          </div>
        </>
      }
      right={
        <>
          {profitTooLowForLtd && (
            <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/40 rounded-card p-4">
              <p className="text-xs text-[var(--color-warning)] leading-relaxed">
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
          <div className={`rounded-card border p-5 flex flex-col gap-3 hover:bg-[var(--color-primary)]/5 transition-colors ${winner === "Sole Trader" ? "border-[var(--color-success)]/50 bg-[var(--color-success)]/10" : "border-[var(--color-primary)]/20 bg-[var(--color-surface)]"}`}>
            <div className="flex items-center gap-2">
              {winner === "Sole Trader" && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-success)]">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              )}
              <p className="text-xs uppercase tracking-wider font-medium text-[var(--color-text-primary)]">Sole Trader</p>
              {winner === "Sole Trader" && <span className="text-xs bg-[var(--color-success)] text-white px-2 py-0.5 rounded">Better</span>}
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-[var(--color-text-secondary)]">Income tax</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(Math.round(soleIncomeTax))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-[var(--color-text-secondary)]">Class 2 + Class 4 NIC</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(Math.round(class2Annual + soleClass4))}</span>
            </div>
            <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Total tax</span>
              <span className="text-sm font-bold text-[var(--color-error)] tabular-nums">{formatGBP(Math.round(soleTotalTax))}</span>
            </div>
            <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Annual take-home</span>
              <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">{formatGBP(Math.round(soleTakeHome))}</span>
            </div>
          </div>

          {/* Limited Company */}
          <div className={`rounded-card border p-5 flex flex-col gap-3 hover:bg-[var(--color-primary)]/5 transition-colors ${winner === "Limited Company" ? "border-[var(--color-success)]/50 bg-[var(--color-success)]/10" : "border-[var(--color-primary)]/20 bg-[var(--color-surface)]"}`}>
            <div className="flex items-center gap-2">
              {winner === "Limited Company" && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-success)]">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              )}
              <p className="text-xs uppercase tracking-wider font-medium text-[var(--color-text-primary)]">Limited Company</p>
              {winner === "Limited Company" && <span className="text-xs bg-[var(--color-success)] text-white px-2 py-0.5 rounded">Better</span>}
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-[var(--color-text-secondary)]">Corporation tax ({corpTaxRate}%)</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(Math.round(corpTax))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-[var(--color-text-secondary)]">Dividend tax</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(Math.round(dividendTax))}</span>
            </div>
            <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Total tax</span>
              <span className="text-sm font-bold text-[var(--color-error)] tabular-nums">{formatGBP(Math.round(ltdTotalTax))}</span>
            </div>
            <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Annual take-home</span>
              <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">{formatGBP(Math.round(ltdTakeHome))}</span>
            </div>
          </div>

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 text-center hover:bg-[var(--color-primary)]/5 transition-colors">
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              Ltd also gets: limited liability protection, pension contribution flexibility, director's loan rules. Sole trader: simpler accounts, no Companies House filing. Consult an accountant for your specific situation.
            </p>
          </div>
        </>
      }
    />
    </>
  );
}
