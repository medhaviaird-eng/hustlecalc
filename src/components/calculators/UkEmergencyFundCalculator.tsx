"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { CalculatorActions } from "@/components/CalculatorActions";

export function UkEmergencyFundCalculator() {
  const [monthlyExpenses, setMonthlyExpenses] = useState(1500);
  const [savings, setSavings] = useState(5000);
  const [monthlySaveRate, setMonthlySaveRate] = useState(300);
  const [monthsTarget, setMonthsTarget] = useState(6);

  const target = monthlyExpenses * monthsTarget;
  const shortfall = Math.max(0, target - savings);
  const currentMonths = monthlyExpenses > 0 ? savings / monthlyExpenses : 0;

  const resultsSummary = `Monthly expenses: ${formatGBP(monthlyExpenses)}, Current savings: ${formatGBP(savings)}, Monthly savings rate: ${formatGBP(monthlySaveRate)}, Target: ${formatGBP(Math.round(target))} (${monthsTarget} months)`;

  return (
    <>
      <CalculatorActions calculatorName="Emergency Fund" resultsSummary={resultsSummary} />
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
                <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/>
                <polyline points="17 21 17 13 7 13 7 21"/>
                <polyline points="7 3 7 8 15 8"/>
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Savings</p>
              <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Emergency Fund Calculator</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">See how long your savings would last and how long to build your target fund</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Monthly expenses (burn rate)"
            prefix="£"
            value={monthlyExpenses.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setMonthlyExpenses(Number(raw) || 0);
            }}
            helper="Everything you spend per month — rent, food, bills, debts"
          />
          <InputField
            label="Current emergency savings"
            prefix="£"
            value={savings.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setSavings(Number(raw) || 0);
            }}
          />
          <SliderInput
            label="Monthly savings rate"
            value={monthlySaveRate}
            onChange={setMonthlySaveRate}
            min={0}
            max={3000}
            step={25}
            formatValue={(v) => `£${v}/month`}
          />
          <SliderInput
            label="Target: months of expenses"
            value={monthsTarget}
            onChange={setMonthsTarget}
            min={1}
            max={18}
            step={1}
            formatValue={(v) => `${v} months`}
          />
          <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/40 rounded-card p-4 hover:bg-[var(--color-warning)]/20 transition-colors">
            <p className="text-xs text-[var(--color-warning)] leading-relaxed">
              <strong>3 / 6 / 12 month rule:</strong> 3 months is a minimum (job loss could last 3-6 months). 6 months is standard for most people. 12 months is recommended for freelancers, self-employed, or single-income households with dependents.
            </p>
          </div>
        </>
      }
      right={
        <>
          <ResultCard
            label="Target Fund"
            value={formatGBP(Math.round(target))}
            sublabel={`${monthsTarget} months at ${formatGBP2(monthlyExpenses)}/month`}
            variant="primary"
          />

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/30 hover:shadow-sm transition-all">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Progress</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-[var(--color-text-secondary)]">Current savings</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(savings)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-[var(--color-text-secondary)]">Target</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(Math.round(target))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-[var(--color-text-secondary)]">Shortfall</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(Math.round(shortfall))}</span>
            </div>
            <div className="border-t border-[var(--color-primary)]/10 pt-3">
              <div className="w-full bg-[var(--color-primary)]/10 rounded-full h-3 mb-2">
                <div
                  className="bg-[var(--color-primary)] h-3 rounded-full transition-all"
                  style={{ width: `${Math.min(100, (savings / target) * 100)}%` }}
                />
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] text-right">
                {Math.round((savings / target) * 100)}% funded
              </p>
            </div>
          </div>

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/30 hover:shadow-sm transition-all">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Time to Build</p>
            </div>
            {[
              { months: 3, label: "3-month fund" },
              { months: 6, label: "6-month fund" },
              { months: 12, label: "12-month fund" },
            ].map(({ months, label }) => {
              const t = monthlyExpenses * months;
              const shortfall = Math.max(0, t - savings);
              const mo = monthlySaveRate > 0 ? Math.ceil(shortfall / monthlySaveRate) : 999;
              return (
                <div key={months} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className={`text-sm font-semibold tabular-nums ${months === monthsTarget ? "text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]"}`}>
                    {mo > 120 ? "N/A" : `${mo} months`}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 text-center hover:border-[var(--color-primary)]/30 hover:shadow-sm transition-all">
            <div className="flex items-center justify-center gap-2 mb-3">
              <svg className="w-4 h-4 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">How Long Savings Last</p>
            </div>
            <div className="mb-3">
              <div className="flex justify-between text-xs text-[var(--color-text-secondary)] mb-1.5">
                <span>0</span>
                <span>3mo</span>
                <span>6mo</span>
                <span>12mo</span>
              </div>
              <div className="relative w-full bg-[var(--color-primary)]/10 rounded-full h-5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    currentMonths >= 6 ? 'bg-[var(--color-success)]' :
                    currentMonths >= 3 ? 'bg-[var(--color-warning)]' :
                    currentMonths >= 1 ? 'bg-[var(--color-warning)]' : 'bg-[var(--color-error)]'
                  }`}
                  style={{ width: `${Math.min(100, (currentMonths / 12) * 100)}%` }}
                />
                <div
                  className="absolute top-0 w-0.5 h-5 bg-[var(--color-primary)]/60"
                  style={{ left: `${Math.min(100, (monthsTarget / 12) * 100)}%` }}
                />
              </div>
            </div>
            <p className={`font-serif text-3xl font-bold ${
              currentMonths >= 6 ? 'text-[var(--color-success)]' :
              currentMonths >= 3 ? 'text-[var(--color-warning)]' :
              currentMonths >= 1 ? 'text-[var(--color-warning)]' : 'text-[var(--color-error)]'
            }`}>{currentMonths.toFixed(1)} months</p>
            <p className="text-xs text-[var(--color-text-secondary)] mt-1">of expenses covered by current savings</p>
            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium mt-3 ${
              currentMonths >= 6 ? 'bg-[var(--color-success)]/20 text-[var(--color-success)]' :
              currentMonths >= 3 ? 'bg-[var(--color-warning)]/20 text-[var(--color-warning)]' :
              currentMonths >= 1 ? 'bg-[var(--color-warning)]/20 text-[var(--color-warning)]' : 'bg-[var(--color-error)]/20 text-[var(--color-error)]'
            }`}>
              {currentMonths >= 6 ? (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              ) : currentMonths >= 3 ? (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
              ) : (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              )}
              {currentMonths >= 6 ? 'Well funded' : currentMonths >= 3 ? 'Partially funded' : currentMonths >= 1 ? 'Barely funded' : 'Not funded'}
            </div>
            <div className="flex justify-center gap-3 mt-3">
              {[
                { threshold: 3, label: "3mo", color: "bg-[var(--color-error)]/20" },
                { threshold: 6, label: "6mo", color: "bg-[var(--color-warning)]/20" },
                { threshold: 12, label: "12mo", color: "bg-[var(--color-success)]/20" },
              ].map(({ threshold, label, color }) => (
                <span
                  key={threshold}
                  className={`text-xs px-2 py-1 rounded ${color} ${
                    currentMonths >= threshold ? 'ring-2 ring-[var(--color-primary)]' : 'opacity-40'
                  }`}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
        </>
      }
    />
    </>
  );
}
