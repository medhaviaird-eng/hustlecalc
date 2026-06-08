"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { CalculatorActions } from "@/components/CalculatorActions";

interface Debt {
  name: string;
  balance: number;
  apr: number;
}

function simulatePayoff(debts: Debt[], extraMonthly: number, strategy: 'avalanche' | 'snowball'): {
  months: number;
  totalInterest: number;
  totalPaid: number;
  order: Debt[];
} {
  const workingDebts = debts.map(d => ({ ...d }));
  let months = 0;
  let totalInterest = 0;
  const order: Debt[] = [];

  while (workingDebts.some(d => d.balance > 0) && months < 600) {
    months++;
    let available = extraMonthly;

    // Pay minimum on all
    for (const debt of workingDebts) {
      if (debt.balance <= 0) continue;
      const interest = debt.balance * (debt.apr / 100 / 12);
      totalInterest += interest;
      debt.balance += interest;
    }

    // Apply extra to target debt
    let target: Debt | null = null;
    if (strategy === 'avalanche') {
      target = workingDebts.filter(d => d.balance > 0).sort((a, b) => b.apr - a.apr)[0] || null;
    } else {
      target = workingDebts.filter(d => d.balance > 0).sort((a, b) => a.balance - b.balance)[0] || null;
    }

    if (target) {
      const payment = Math.min(target.balance, available);
      target.balance -= payment;
      available -= payment;
      if (target.balance <= 0.01) {
        target.balance = 0;
        if (!order.includes(target)) order.push(target);
      }
    }

    // Apply leftover to remaining debts (same strategy order)
    if (available > 0) {
      const remaining = workingDebts.filter(d => d.balance > 0);
      for (const debt of remaining) {
        if (available <= 0) break;
        const payment = Math.min(debt.balance, available);
        debt.balance -= payment;
        available -= payment;
        if (debt.balance <= 0.01 && !order.includes(debt)) {
          debt.balance = 0;
          order.push(debt);
        }
      }
    }
  }

  const totalPaid = debts.reduce((sum, d) => sum + d.balance, 0) + totalInterest;
  return { months, totalInterest, totalPaid, order };
}

export function UkDebtPayoffCalculator() {
  const [debts, setDebts] = useState<Debt[]>([
    { name: "Credit Card", balance: 3000, apr: 19.9 },
    { name: "Car Loan", balance: 8000, apr: 6.9 },
    { name: "Personal Loan", balance: 5000, apr: 11.9 },
  ]);
  const [extraMonthly, setExtraMonthly] = useState(200);

  function addDebt() {
    if (debts.length >= 6) return;
    setDebts(prev => [...prev, { name: "", balance: 0, apr: 0 }]);
  }

  function updateDebt(index: number, field: keyof Debt, value: string | number) {
    setDebts(prev => prev.map((d, i) => {
      if (i !== index) return d;
      if (field === 'name') return { ...d, name: value as string };
      if (field === 'balance') return { ...d, balance: typeof value === 'string' ? parseFloat(value) || 0 : value };
      if (field === 'apr') return { ...d, apr: typeof value === 'string' ? parseFloat(value) || 0 : value };
      return d;
    }));
  }

  const avalanche = simulatePayoff(debts, extraMonthly, 'avalanche');
  const snowball = simulatePayoff(debts, extraMonthly, 'snowball');
  const avalancheBetter = avalanche.totalInterest <= snowball.totalInterest;
  const interestDiff = Math.abs(avalanche.totalInterest - snowball.totalInterest);

  const totalDebt = debts.reduce((sum, d) => sum + d.balance, 0);
  const resultsSummary = `Debts: ${debts.length} totalling ${formatGBP(totalDebt)}, Extra monthly: ${formatGBP(extraMonthly)}, Best strategy: ${avalancheBetter ? "Avalanche" : "Snowball"}`;

  return (
    <>
      <CalculatorActions calculatorName="Debt Payoff" resultsSummary={resultsSummary} />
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
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Debt Freedom</p>
              <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Debt Payoff Calculator</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Compare avalanche vs snowball strategies to eliminate debt faster</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
                <span className="text-sm font-medium text-[var(--color-text-primary)]">Your Debts</span>
              </div>
              <button type="button" onClick={addDebt} className="text-xs text-[var(--color-text-primary)] underline hover:no-underline hover:bg-[var(--color-primary)]/5 px-2 py-1 rounded transition-colors" disabled={debts.length >= 6}>
                + Add debt
              </button>
            </div>
            {debts.map((d, i) => (
              <div key={i} className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-[var(--color-surface)] border border-[var(--color-primary)]/10 rounded-card hover:bg-[var(--color-primary)]/5 transition-colors">
                <input
                  value={d.name}
                  onChange={e => updateDebt(i, 'name', e.target.value)}
                  className="px-2 py-1 text-sm border border-[var(--color-primary)]/20 rounded bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-primary)]/40 transition-colors"
                  placeholder="Name"
                />
                <input
                  type="number"
                  value={d.balance || ''}
                  onChange={e => updateDebt(i, 'balance', e.target.value)}
                  className="px-2 py-1 text-sm border border-[var(--color-primary)]/20 rounded bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-primary)]/40 transition-colors"
                  placeholder="Balance £"
                />
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    value={d.apr || ''}
                    onChange={e => updateDebt(i, 'apr', e.target.value)}
                    className="w-12 px-2 py-1 text-sm border border-[var(--color-primary)]/20 rounded bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-primary)]/40 transition-colors"
                    placeholder="APR%"
                  />
                  <span className="text-xs text-[var(--color-text-secondary)]">%</span>
                </div>
              </div>
            ))}
          </div>

          <SliderInput
            label="Extra monthly payment"
            value={extraMonthly}
            onChange={setExtraMonthly}
            min={0}
            max={2000}
            step={10}
            formatValue={(v) => `£${v}/month extra`}
          />
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Best Strategy"
              value={avalancheBetter ? "Avalanche" : "Snowball"}
              sublabel={`Saves £${interestDiff.toLocaleString()} in interest`}
              variant="primary"
            />
          </div>

          {[
            { label: "Avalanche (highest APR first)", strategy: "avalanche" as const, isBetter: avalancheBetter, result: avalanche },
            { label: "Snowball (smallest balance first)", strategy: "snowball" as const, isBetter: !avalancheBetter, result: snowball },
          ].map(({ label, isBetter, result }) => (
            <div key={label} className={`rounded-card border p-5 flex flex-col gap-3 transition-colors ${isBetter ? "border-[var(--color-success)]/40 bg-[var(--color-success)]/10" : "border-[var(--color-primary)]/20 bg-[var(--color-surface)] hover:bg-[var(--color-primary)]/5"}`}>
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={isBetter ? "text-[var(--color-success)]" : "text-[var(--color-text-primary)]"}>
                  {isBetter ? <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /> : <><circle cx="12" cy="12" r="10" /><path d="M8 12h8M12 8v8" /></>}
                </svg>
                <p className={`text-xs uppercase tracking-wider font-medium ${isBetter ? "text-[var(--color-success)]" : "text-[var(--color-text-primary)]"}`}>
                  {label}
                </p>
              </div>
              {[
                { label: "Months to clear", value: `${result.months} mo` },
                { label: "Total interest", value: formatGBP(result.totalInterest) },
                { label: "Total paid", value: formatGBP(result.totalPaid) },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
                </div>
              ))}
            </div>
          ))}

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 hover:bg-[var(--color-primary)]/5 transition-colors">
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <line x1="3" y1="6" x2="3.01" y2="6" />
                <line x1="3" y1="12" x2="3.01" y2="12" />
                <line x1="3" y1="18" x2="3.01" y2="18" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Payoff Order (Avalanche)</p>
            </div>
            <div className="flex flex-col gap-2">
              {[...debts].sort((a, b) => b.apr - a.apr).map((d, i) => (
                <div key={i} className="flex items-center justify-between hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[var(--color-primary)]/10 text-xs flex items-center justify-center text-[var(--color-text-primary)] font-medium">{i + 1}</span>
                    <span className="text-sm text-[var(--color-text-secondary)]">{d.name}</span>
                  </div>
                  <span className="text-sm font-semibold text-[var(--color-text-primary)]">{d.apr}% APR</span>
                </div>
              ))}
            </div>
          </div>
        </>
      }
    />
    </>
  );
}
