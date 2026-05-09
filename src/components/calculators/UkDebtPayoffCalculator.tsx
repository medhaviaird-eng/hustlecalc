"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

interface Debt {
  name: string;
  balance: number;
  apr: number;
}

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function simulatePayoff(debts: Debt[], extraMonthly: number, strategy: 'avalanche' | 'snowball'): {
  months: number;
  totalInterest: number;
  totalPaid: number;
  timeline: { month: number; paidOff: string; balance: number }[];
} {
  const originalTotal = debts.reduce((s, d) => s + d.balance, 0);
  let working = debts.map(d => ({ ...d, balance: d.balance, month: 0, paidOff: false }));
  let month = 0;
  let totalInterest = 0;
  const timeline: { month: number; paidOff: string; balance: number }[] = [];
  const MAX_MONTHS = 600;

  while (working.some(d => d.balance > 0.01) && month < MAX_MONTHS) {
    month++;
    let available = extraMonthly;

    // Sort by strategy
    const sorted = [...working]
      .filter(d => d.balance > 0.01)
      .sort((a, b) =>
        strategy === 'avalanche'
          ? b.apr - a.apr
          : a.balance - b.balance
      );

    for (const debt of sorted) {
      if (debt.balance <= 0.01) continue;
      const interest = debt.balance * (debt.apr / 100 / 12);
      totalInterest += interest;
      debt.balance += interest;
      const payment = Math.min(debt.balance, available > 0 ? available : 0);
      if (payment > 0) {
        debt.balance -= payment;
        available -= payment;
      }
      if (debt.balance <= 0.01 && !debt.paidOff) {
        debt.paidOff = true;
        timeline.push({ month, paidOff: debt.name, balance: 0 });
      }
    }
  }

  const remainingBalance = working.reduce((s, d) => s + d.balance, 0);
  return {
    months: month,
    totalInterest: Math.round(totalInterest),
    totalPaid: Math.round(originalTotal + totalInterest - remainingBalance),
    timeline,
  };
}

export function UkDebtPayoffCalculator() {
  const [debts, setDebts] = useState<Debt[]>([
    { name: "Credit Card A", balance: 3000, apr: 20 },
    { name: "Credit Card B", balance: 1500, apr: 18 },
    { name: "Personal Loan", balance: 5000, apr: 8 },
  ]);
  const [extraMonthly, setExtraMonthly] = useState(200);

  const avalanche = simulatePayoff(debts, extraMonthly, 'avalanche');
  const snowball = simulatePayoff(debts, extraMonthly, 'snowball');

  const avalancheBetter = avalanche.totalInterest < snowball.totalInterest;

  const updateDebt = (i: number, key: keyof Debt, value: string | number) => {
    setDebts(prev => {
      const next = [...prev];
      if (key === 'name') (next[i] as Debt)[key] = value as string;
      if (key === 'balance') (next[i] as Debt)[key] = Number(value) || 0;
      if (key === 'apr') (next[i] as Debt)[key] = Number(value) || 0;
      return next;
    });
  };

  const addDebt = () => {
    if (debts.length < 6) setDebts([...debts, { name: `Debt ${debts.length + 1}`, balance: 0, apr: 15 }]);
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header */}
      <div className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="w-10 h-10 rounded-full bg-error/10 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-error">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
        </div>
        <div>
          <h2 className="font-serif text-xl text-primary">Debt Payoff Calculator</h2>
          <p className="text-xs text-secondary">Compare avalanche vs snowball strategies to eliminate debt faster</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3 animate-slide-up" style={{ animationDelay: '50ms' }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
                <span className="text-sm font-medium text-primary">Your Debts</span>
              </div>
              <button onClick={addDebt} className="text-xs text-primary underline hover:no-underline hover:bg-primary/5 px-2 py-1 rounded transition-colors" disabled={debts.length >= 6}>
                + Add debt
              </button>
            </div>
            {debts.map((d, i) => (
              <div key={i} className="grid grid-cols-3 gap-2 p-3 bg-surface border border-primary/10 rounded-card hover:bg-primary/5 transition-colors">
                <input
                  value={d.name}
                  onChange={e => updateDebt(i, 'name', e.target.value)}
                  className="px-2 py-1 text-sm border border-primary/20 rounded bg-surface text-primary hover:border-primary/40 transition-colors"
                  placeholder="Name"
                />
                <input
                  type="number"
                  value={d.balance || ''}
                  onChange={e => updateDebt(i, 'balance', e.target.value)}
                  className="px-2 py-1 text-sm border border-primary/20 rounded bg-surface text-primary hover:border-primary/40 transition-colors"
                  placeholder="Balance £"
                />
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    value={d.apr || ''}
                    onChange={e => updateDebt(i, 'apr', e.target.value)}
                    className="w-12 px-2 py-1 text-sm border border-primary/20 rounded bg-surface text-primary hover:border-primary/40 transition-colors"
                    placeholder="APR%"
                  />
                  <span className="text-xs text-secondary">%</span>
                </div>
              </div>
            ))}
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <SliderInput
              label="Extra monthly payment"
              value={extraMonthly}
              onChange={setExtraMonthly}
              min={0}
              max={2000}
              step={10}
              formatValue={(v) => `£${v}/month extra`}
            />
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <ResultCard
              label="Best Strategy"
              value={avalancheBetter ? "Avalanche" : "Snowball"}
              sublabel={`Saves £${Math.abs(avalanche.totalInterest - snowball.totalInterest).toLocaleString()} in interest`}
              variant="primary"
            />
          </div>

          {/* Avalanche results */}
          <div className={`rounded-card border p-5 flex flex-col gap-3 animate-slide-up transition-colors ${avalancheBetter ? "border-green-400 bg-green-50" : "border-primary/20 bg-surface hover:bg-primary/5"}`} style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={avalancheBetter ? "text-green-600" : "text-primary"}>
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              <p className="text-xs uppercase tracking-wider font-medium" style={{ color: avalancheBetter ? "#15803d" : "var(--color-text-primary)" }}>
                Avalanche (highest APR first)
              </p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Months to clear</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{avalanche.months} mo</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Total interest</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(avalanche.totalInterest)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Total paid</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(avalanche.totalPaid)}</span>
            </div>
          </div>

          {/* Snowball results */}
          <div className={`rounded-card border p-5 flex flex-col gap-3 animate-slide-up transition-colors ${!avalancheBetter ? "border-green-400 bg-green-50" : "border-primary/20 bg-surface hover:bg-primary/5"}`} style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={!avalancheBetter ? "text-green-600" : "text-primary"}>
                <circle cx="12" cy="12" r="10" />
                <path d="M8 12h8M12 8v8" />
              </svg>
              <p className="text-xs uppercase tracking-wider font-medium text-primary">
                Snowball (smallest balance first)
              </p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Months to clear</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{snowball.months} mo</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Total interest</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(snowball.totalInterest)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Total paid</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(snowball.totalPaid)}</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <line x1="3" y1="6" x2="3.01" y2="6" />
                <line x1="3" y1="12" x2="3.01" y2="12" />
                <line x1="3" y1="18" x2="3.01" y2="18" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Payoff Order (Avalanche)</p>
            </div>
            <div className="flex flex-col gap-2">
              {[...debts].sort((a, b) => b.apr - a.apr).map((d, i) => (
                <div key={i} className="flex items-center justify-between hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-primary/10 text-xs flex items-center justify-center text-primary font-medium">{i + 1}</span>
                    <span className="text-sm text-secondary">{d.name}</span>
                  </div>
                  <span className="text-sm font-semibold text-primary">{d.apr}% APR</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
