// src/components/calculators/UkSavingsAccountComparison.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { CalculatorShell } from "@/components/CalculatorShell";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";
import { PSA_LIMITS, UK_INCOME_TAX_BANDS, SAVINGS_ACCOUNT_TYPES } from "@/lib/uk-tax-data";
import dynamic from "next/dynamic";

const LazySavingsChart = dynamic(
  () => import("./charts/SavingsComparisonChart").then((m) => m.SavingsComparisonChart),
  { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-xl bg-[var(--color-primary)]/5" /> }
);

// Calculate future value with monthly contributions
function calcFutureValue(
  principal: number,
  monthlyContrib: number,
  annualRate: number,
  years: number
): number {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  if (r === 0) return principal + monthlyContrib * n;
  const lumpFuture = principal * Math.pow(1 + r, n);
  const monthlyFuture = monthlyContrib * ((Math.pow(1 + r, n) - 1) / r);
  return lumpFuture + monthlyFuture;
}

interface AccountResult {
  id: string;
  name: string;
  icon: string;
  rate: number;
  finalValue: number;
  totalContribs: number;
  interestEarned: number;
  taxFreeInterest?: number;
}

export function UkSavingsAccountComparison() {
  const [deposit, setDeposit] = useState(5000);
  const [monthly, setMonthly] = useState(200);
  const [years, setYears] = useState(5);
  const [showISATax, setShowISATax] = useState(true);

  // Calculate results for all account types
  const results: AccountResult[] = SAVINGS_ACCOUNT_TYPES.map((account) => {
    const finalValue = calcFutureValue(deposit, monthly, account.typicalRate, years);
    const totalContribs = deposit + monthly * years * 12;
    const interestEarned = finalValue - totalContribs;

    return {
      id: account.id,
      name: account.name,
      icon: account.icon,
      rate: account.typicalRate,
      finalValue,
      totalContribs,
      interestEarned,
      taxFreeInterest: account.id.includes("isa") ? interestEarned : undefined,
    };
  }).sort((a, b) => b.finalValue - a.finalValue);

  const bestAccount = results[0] ?? null;
  const chartData = results.map((r) => ({
    name: r.name.replace(" (Easy Access)", "").replace(" (Fixed Rate)", ""),
    interest: Math.round(r.interestEarned),
    total: Math.round(r.finalValue),
    contribs: Math.round(r.totalContribs),
  }));

  const accountTypeMap = Object.fromEntries(
    SAVINGS_ACCOUNT_TYPES.map((a) => [a.id, a])
  ) as Record<string, (typeof SAVINGS_ACCOUNT_TYPES)[number]>;

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-success)]/10 via-[var(--color-primary)]/5 to-[var(--color-info)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-6 -right-6 w-32 h-32 bg-[var(--color-success)]/20 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/15 rounded-full blur-2xl" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-[var(--color-info)]/5 rounded-full blur-3xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-success)] to-[var(--color-primary)] flex items-center justify-center shadow-lg shadow-[var(--color-success)]/20 ring-1 ring-white/10">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0H5m14 0l2-1M3 7l2 1M9 7l2 1M15 7l2 1M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            <path d="M12 12v4M8 14h8"/>
          </svg>
        </div>
        <div>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)]">Savings Account Comparison</h2>
          <p className="text-sm text-[var(--color-text-secondary)]">Compare different savings accounts and project your returns</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <>
      <InputField
        label="Initial deposit"
        prefix="£"
        value={deposit.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9]/g, "");
          setDeposit(validateCurrency(Number(raw) || 0, 10_000_000));
        }}
      />

      <SliderInput
        label="Monthly contribution"
        value={monthly}
        onChange={setMonthly}
        min={0}
        max={2000}
        step={50}
        formatValue={(v) => `£${v}/month`}
      />

      <SliderInput
        label="Investment period"
        value={years}
        onChange={setYears}
        min={1}
        max={10}
        step={1}
        formatValue={(v) => `${v} year${v !== 1 ? 's' : ''}`}
      />

      <div className="flex items-center gap-3 rounded-xl bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 p-4 hover:shadow-md hover:shadow-[var(--color-primary)]/10 hover:border-[var(--color-primary)]/30 transition-all duration-300">
        <input
          type="checkbox"
          id="showISATax"
          checked={showISATax}
          onChange={(e) => setShowISATax(e.target.checked)}
          className="w-4 h-4 rounded border-[var(--color-primary)]/30 text-[var(--color-text-primary)] focus-visible:ring-[var(--color-primary)]"
        />
        <label htmlFor="showISATax" className="text-sm text-[var(--color-text-primary)] font-medium">
          Show tax-adjusted comparison (20% tax on non-ISA interest)
        </label>
      </div>

      <div className="bg-gradient-to-r from-[var(--color-info)]/10 to-[var(--color-info)]/5 border border-[var(--color-info)]/20 rounded-xl p-5 hover:shadow-lg hover:shadow-[var(--color-info)]/10 transition-all duration-300">
        <div className="flex items-center gap-2 mb-2">
          <svg className="w-4 h-4 text-[var(--color-info)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 16v-4M12 8h.01"/>
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-info)] font-medium">Key Facts</p>
        </div>
        <p className="text-sm text-[var(--color-info)] leading-relaxed">
          <strong>Personal Savings Allowance (PSA):</strong> Basic rate taxpayers can earn £{PSA_LIMITS.basic.toLocaleString()} interest tax-free. Higher rate taxpayers get £{PSA_LIMITS.higher.toLocaleString()} (cut from £500 from April 2026). Additional rate taxpayers get no PSA. ISAs provide unlimited tax-free interest.
        </p>
      </div>
    </>
  );

  const topRight = bestAccount ? (
    <div className="rounded-2xl bg-gradient-to-br from-[var(--color-success)] via-[var(--color-success)]/95 to-[var(--color-success)]/90 p-6 shadow-xl shadow-[var(--color-success)]/20 hover:shadow-2xl hover:shadow-[var(--color-success)]/25 hover:scale-[1.02] transition-all duration-300">
      <ResultCard
        label="Best Option"
        value={bestAccount.name}
        sublabel={`${bestAccount.rate}% AER, ${formatGBP(Math.round(bestAccount.finalValue))} after ${years}yr`}
        variant="primary"
      />
    </div>
  ) : null;

  const totalAtEndCard = (
    <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:shadow-[var(--color-primary)]/10 hover:border-[var(--color-primary)]/30 transition-all duration-300">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[var(--color-primary)]/20 to-[var(--color-primary)]/10 flex items-center justify-center">
          <svg className="w-4 h-4 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
          </svg>
        </div>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Total at End</p>
      </div>
      {results.slice(0, 4).map((r, i) => (
        <div key={r.id} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded-lg hover:scale-[1.01]">
          <span className="text-sm text-[var(--color-text-secondary)] flex items-center gap-2">
            <span className="text-base">{r.icon}</span>
            <span className={i === 0 ? 'font-semibold text-[var(--color-text-primary)]' : ''}>{r.name}</span>
          </span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatGBP(Math.round(r.finalValue))}
          </span>
        </div>
      ))}
      {results.length > 4 && (
        <p className="text-xs text-[var(--color-text-secondary)] text-center pt-2">
          + {results.length - 4} more options shown in chart
        </p>
      )}
    </div>
  );

  const interestEarnedCard = (
    <div className="rounded-2xl border border-[var(--color-success)]/30 bg-gradient-to-br from-[var(--color-success)]/10 to-[var(--color-success)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:shadow-[var(--color-success)]/10 hover:border-[var(--color-success)]/50 transition-all duration-300">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[var(--color-success)] to-[var(--color-success)]/80 flex items-center justify-center shadow-sm">
          <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
            <polyline points="17 6 23 6 23 12"/>
          </svg>
        </div>
        <p className="text-xs uppercase tracking-wider text-[var(--color-success)] font-medium">Interest Earned</p>
      </div>
      <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-success)]/5 -mx-2 px-2 py-1.5 rounded-lg">
        <span className="text-sm text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] transition-colors">Total contributions</span>
        <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(Math.round(deposit + monthly * years * 12))}</span>
      </div>
      <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
        <span className="text-sm text-[var(--color-text-secondary)]">Best account interest</span>
        <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">+{formatGBP(Math.round(bestAccount.interestEarned))}</span>
      </div>
      {showISATax && (
        <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
          <span className="text-sm text-[var(--color-text-secondary)]">ISA tax saving</span>
          <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">+{formatGBP(Math.round(Math.max(0, (bestAccount.interestEarned || 0) - PSA_LIMITS.basic) * UK_INCOME_TAX_BANDS.basicRate.rate))}</span>
        </div>
      )}
    </div>
  );

  const right = (
    <>
      {topRight}
      {totalAtEndCard}
      {interestEarnedCard}
    </>
  );

  const resultsSummary = `Deposit: ${formatGBP(deposit)} | Monthly: ${formatGBP(monthly)} | Period: ${years}yr | Best: ${bestAccount ? `${bestAccount.name} at ${bestAccount.rate}% = ${formatGBP(Math.round(bestAccount.finalValue))}` : 'N/A'}`;

  return (
    <>
      <CalculatorActions calculatorName="UK Savings Account Comparison" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={header}
        left={left}
        right={right}
        leftGap={6}
      />

      {/* Chart section */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-6 flex flex-col gap-4 hover:shadow-lg hover:shadow-[var(--color-primary)]/10 hover:border-[var(--color-primary)]/30 transition-all duration-300">
        <div className="absolute -top-8 -right-8 w-24 h-24 bg-[var(--color-success)]/10 rounded-full blur-2xl" />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--color-primary)]/20 to-[var(--color-primary)]/10 flex items-center justify-center">
              <svg className="w-5 h-5 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10"/>
                <line x1="12" y1="20" x2="12" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="14"/>
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">Account Comparison</p>
              <p className="text-xs text-[var(--color-text-secondary)]">Projected returns over {years} year{years !== 1 ? 's' : ''}</p>
            </div>
          </div>
          <div className="flex gap-4 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-[var(--color-success)] rounded" />
              Interest
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-[var(--color-primary)] rounded" />
              Contributions
            </span>
          </div>
        </div>
        <div className="h-80">
          <LazySavingsChart data={chartData} />
        </div>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Comparison based on £{formatGBP(deposit)} initial deposit + £{monthly}/month for {years} year{years !== 1 ? 's' : ''}. Rates are typical AER (Annual Equivalent Rate).
        </p>
      </div>

      {/* Account Details Table */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-6 flex flex-col gap-4 hover:shadow-lg hover:shadow-[var(--color-primary)]/10 hover:border-[var(--color-primary)]/30 transition-all duration-300">
        <div className="absolute -top-4 -right-4 w-20 h-20 bg-[var(--color-info)]/10 rounded-full blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--color-primary)]/20 to-[var(--color-primary)]/10 flex items-center justify-center">
            <svg className="w-5 h-5 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="8" y1="6" x2="21" y2="6"/>
              <line x1="8" y1="12" x2="21" y2="12"/>
              <line x1="8" y1="18" x2="21" y2="18"/>
              <line x1="3" y1="6" x2="3.01" y2="6"/>
              <line x1="3" y1="12" x2="3.01" y2="12"/>
              <line x1="3" y1="18" x2="3.01" y2="18"/>
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">Full Comparison Table</p>
            <p className="text-xs text-[var(--color-text-secondary)]">All account types ranked by final value</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-primary)]/10">
                <th className="text-left pb-3 pr-4 font-semibold text-[var(--color-text-primary)]">Account Type</th>
                <th className="text-right pb-3 px-2 font-semibold text-[var(--color-text-primary)]">Rate (AER)</th>
                <th className="text-right pb-3 px-2 font-semibold text-[var(--color-text-primary)]">Final Value</th>
                <th className="text-right pb-3 px-2 font-semibold text-[var(--color-text-primary)]">Interest</th>
                <th className="text-right pb-3 pl-2 font-semibold text-[var(--color-text-primary)]">Tax-Free?</th>
              </tr>
            </thead>
            <tbody className="space-y-2">
              {results.map((r, i) => (
                <tr
                  key={r.id}
                  className={`border-b border-[var(--color-primary)]/5 hover:bg-[var(--color-primary)]/5 cursor-pointer transition-all duration-150 ${i === 0 ? 'bg-[var(--color-success)]/5 hover:bg-[var(--color-success)]/10' : ''}`}
                >
                  <td className="py-3 pr-4">
                    <span className="font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                      {i === 0 && <span className="text-[var(--color-success)]">★</span>}
                      <span>{r.icon}</span>
                      {r.name}
                    </span>
                    <br />
                    <span className="text-xs text-[var(--color-text-secondary)]">
                      {accountTypeMap[r.id]?.description}
                    </span>
                  </td>
                  <td className="text-right px-2 font-semibold text-[var(--color-text-primary)] tabular-nums">
                    {r.rate.toFixed(2)}%
                  </td>
                  <td className="text-right px-2 font-semibold text-[var(--color-text-primary)] tabular-nums">
                    {formatGBP(Math.round(r.finalValue))}
                  </td>
                  <td className="text-right px-2 font-semibold text-[var(--color-success)] tabular-nums">
                    +{formatGBP(Math.round(r.interestEarned))}
                  </td>
                  <td className="text-right pl-2">
                    {r.taxFreeInterest !== undefined ? (
                      <span className="text-xs font-semibold text-[var(--color-success)] bg-[var(--color-success)]/10 px-2 py-0.5 rounded-full">
                        YES
                      </span>
                    ) : (
                      <span className="text-xs text-[var(--color-text-secondary)]">No</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
