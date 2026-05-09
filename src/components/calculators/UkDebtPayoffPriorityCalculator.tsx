"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

interface Debt {
  name: string;
  balance: number;
  apr: number;
  minimumPayment: number;
}

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function formatGBP0(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
}

interface PayoffResult {
  strategy: string;
  months: number;
  totalInterest: number;
  totalPaid: number;
  monthlyPayment: number;
  timeline: { month: number; paidOff: string; remainingBalance: number }[];
  order: string[];
}

function simulatePayoff(debts: Debt[], extraMonthly: number, strategy: 'avalanche' | 'snowball'): PayoffResult {
  const originalTotal = debts.reduce((s, d) => s + d.balance, 0);
  let working = debts.map(d => ({ ...d, balance: d.balance, month: 0, paidOff: false }));
  let month = 0;
  let totalInterest = 0;
  const timeline: { month: number; paidOff: string; remainingBalance: number }[] = [];
  const order: string[] = [];
  const MAX_MONTHS = 600;

  while (working.some(d => d.balance > 0.01) && month < MAX_MONTHS) {
    month++;
    let available = extraMonthly;

    // Add minimum payments first
    for (const debt of working) {
      if (debt.balance <= 0.01) continue;
      const interest = debt.balance * (debt.apr / 100 / 12);
      totalInterest += interest;
      debt.balance += interest;
      const minPayment = Math.min(debt.balance, debt.minimumPayment);
      debt.balance -= minPayment;
      available = Math.max(0, available - minPayment); // prevent negative available
      if (debt.balance <= 0.01 && !debt.paidOff) {
        debt.paidOff = true;
        timeline.push({ month, paidOff: debt.name, remainingBalance: 0 });
        order.push(debt.name);
      }
    }

    // Apply extra to target debt based on strategy
    if (available > 0) {
      const sorted = [...working]
        .filter(d => d.balance > 0.01)
        .sort((a, b) =>
          strategy === 'avalanche'
            ? b.apr - a.apr
            : a.balance - b.balance
        );

      if (sorted.length > 0) {
        const target = sorted[0];
        const extraPayment = Math.min(target.balance, available);
        target.balance -= extraPayment;
        if (target.balance <= 0.01 && !target.paidOff) {
          target.paidOff = true;
          timeline.push({ month, paidOff: target.name, remainingBalance: 0 });
          order.push(target.name);
        }
      }
    }
  }

  const remainingBalance = working.reduce((s, d) => s + d.balance, 0);
  const totalMinPayments = debts.reduce((s, d) => s + d.minimumPayment, 0);

  return {
    strategy: strategy === 'avalanche' ? 'Avalanche (highest APR first)' : 'Snowball (smallest balance first)',
    months: month,
    totalInterest: Math.round(totalInterest),
    totalPaid: Math.round(originalTotal + totalInterest - remainingBalance),
    monthlyPayment: totalMinPayments + extraMonthly,
    timeline,
    order,
  };
}

function simulateConsolidation(debts: Debt[], consolidationLoanAmount: number, consolidationApr: number, consolidationTermYears: number): PayoffResult {
  const originalTotal = debts.reduce((s, d) => s + d.balance, 0);
  const monthlyRate = consolidationApr / 100 / 12;
  const totalMonths = consolidationTermYears * 12;

  // Guard against edge cases: zero or negative loan amount
  if (consolidationLoanAmount <= 0 || consolidationApr <= 0 || totalMonths <= 0) {
    return {
      strategy: `Consolidation Loan (invalid)`,
      months: 0,
      totalInterest: 0,
      totalPaid: consolidationLoanAmount,
      monthlyPayment: 0,
      timeline: [],
      order: ['Consolidation Loan'],
    };
  }

  // Calculate monthly payment for consolidation loan using standard amortization formula
  const monthlyPayment = consolidationLoanAmount * (monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) / (Math.pow(1 + monthlyRate, totalMonths) - 1);

  // Calculate total interest over the life of the consolidation loan
  const totalPaid = monthlyPayment * totalMonths;
  const totalInterest = totalPaid - consolidationLoanAmount;

  return {
    strategy: `Consolidation Loan (${consolidationApr}% APR, ${consolidationTermYears}yr)`,
    months: totalMonths,
    totalInterest: Math.round(totalInterest),
    totalPaid: Math.round(totalPaid),
    monthlyPayment: Math.round(monthlyPayment),
    timeline: [],
    order: ['Consolidation Loan'],
  };
}

export function UkDebtPayoffPriorityCalculator() {
  const [debts, setDebts] = useState<Debt[]>([
    { name: "Credit Card A", balance: 3000, apr: 20, minimumPayment: 60 },
    { name: "Credit Card B", balance: 1500, apr: 18, minimumPayment: 30 },
    { name: "Personal Loan", balance: 5000, apr: 8, minimumPayment: 100 },
  ]);

  const [extraMonthly, setExtraMonthly] = useState(200);
  const [consolidationEnabled, setConsolidationEnabled] = useState(false);
  const [consolidationAmount, setConsolidationAmount] = useState(9500);
  const [consolidationApr, setConsolidationApr] = useState(6.5);
  const [consolidationTerm, setConsolidationTerm] = useState(3);

  const totalDebt = debts.reduce((s, d) => s + d.balance, 0);

  const snowball = simulatePayoff(debts, extraMonthly, 'snowball');
  const avalanche = simulatePayoff(debts, extraMonthly, 'avalanche');
  const consolidation = consolidationEnabled
    ? simulateConsolidation(debts, consolidationAmount, consolidationApr, consolidationTerm)
    : null;

  // Find the best strategy
  const strategies = [snowball, avalanche, ...(consolidation ? [consolidation] : [])];
  const bestByInterest = strategies.reduce((best, s) => s.totalInterest < best.totalInterest ? s : best);
  const bestByTime = strategies.reduce((best, s) => s.months < best.months ? s : best);

  const updateDebt = (i: number, key: keyof Debt, value: string | number) => {
    setDebts(prev => {
      const next = [...prev];
      if (key === 'name') (next[i] as Debt)[key] = value as string;
      if (key === 'balance') (next[i] as Debt)[key] = Number(value) || 0;
      if (key === 'apr') (next[i] as Debt)[key] = Number(value) || 0;
      if (key === 'minimumPayment') (next[i] as Debt)[key] = Number(value) || 0;
      return next;
    });
  };

  const addDebt = () => {
    if (debts.length < 6) setDebts([...debts, { name: `Debt ${debts.length + 1}`, balance: 0, apr: 15, minimumPayment: 25 }]);
  };

  const removeDebt = (i: number) => {
    if (debts.length > 1) setDebts(debts.filter((_, idx) => idx !== i));
  };

  const handleConsolidationAmountChange = (value: string) => {
    const raw = value.replace(/[^0-9]/g, "");
    setConsolidationAmount(Number(raw) || 0);
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header */}
      <div className="relative overflow-hidden rounded-2xl border border-error/20 bg-gradient-to-br from-error/5 via-surface to-error/10 p-6 animate-fade-in-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-error/10 to-transparent rounded-full -translate-y-1/2 translate-x-1/4 blur-2xl" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-error/10 to-transparent rounded-full translate-y-1/2 -translate-x-1/4 blur-2xl" />
        <div className="absolute top-6 right-12 w-2 h-2 bg-error/40 rounded-full animate-pulse" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-error to-red-400 flex items-center justify-center shadow-lg shadow-error/20 border border-error/20">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-error font-semibold mb-0.5">Debt Freedom</p>
            <h2 className="font-serif text-2xl text-primary">Debt Payoff Priority Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Compare snowball, avalanche, and consolidation strategies to find your best path to debt freedom</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          {/* Debts Input Section */}
          <div className="flex flex-col gap-3 animate-slide-up" style={{ animationDelay: '50ms' }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
                <span className="text-sm font-medium text-primary">Your Debts</span>
              </div>
              <div className="flex gap-2">
                {debts.length > 1 && (
                  <button
                    onClick={() => removeDebt(debts.length - 1)}
                    className="text-xs text-red-600 underline hover:no-underline hover:bg-red-50 px-2 py-1 rounded transition-colors"
                  >
                    Remove last
                  </button>
                )}
                <button onClick={addDebt} className="text-xs text-primary underline hover:no-underline hover:bg-primary/5 px-2 py-1 rounded transition-colors" disabled={debts.length >= 6}>
                  + Add debt
                </button>
              </div>
            </div>

            <div className="bg-surface border border-primary/10 rounded-card overflow-hidden">
              <div className="grid grid-cols-[1fr_90px_60px_90px_40px] gap-2 p-3 bg-primary/5 text-xs font-medium text-secondary uppercase tracking-wider">
                <span>Name</span>
                <span>Balance</span>
                <span>APR %</span>
                <span>Min Pmt</span>
                <span></span>
              </div>
              {debts.map((d, i) => (
                <div key={i} className="grid grid-cols-[1fr_90px_60px_90px_40px] gap-2 p-3 border-t border-primary/10 hover:bg-primary/5 transition-colors">
                  <input
                    value={d.name}
                    onChange={e => updateDebt(i, 'name', e.target.value)}
                    className="px-2 py-1 text-sm border border-primary/20 rounded bg-surface text-primary hover:border-primary/40 transition-colors"
                    placeholder="Name"
                  />
                  <div className="relative">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-sm text-secondary">£</span>
                    <input
                      type="number"
                      value={d.balance || ''}
                      onChange={e => updateDebt(i, 'balance', e.target.value)}
                      className="w-full pl-6 pr-2 py-1 text-sm border border-primary/20 rounded bg-surface text-primary hover:border-primary/40 transition-colors"
                      placeholder="0"
                    />
                  </div>
                  <div className="flex items-center">
                    <input
                      type="number"
                      value={d.apr || ''}
                      onChange={e => updateDebt(i, 'apr', e.target.value)}
                      className="w-full px-2 py-1 text-sm border border-primary/20 rounded bg-surface text-primary hover:border-primary/40 transition-colors"
                      placeholder="0"
                    />
                    <span className="text-xs text-secondary ml-1">%</span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-sm text-secondary">£</span>
                    <input
                      type="number"
                      value={d.minimumPayment || ''}
                      onChange={e => updateDebt(i, 'minimumPayment', e.target.value)}
                      className="w-full pl-6 pr-2 py-1 text-sm border border-primary/20 rounded bg-surface text-primary hover:border-primary/40 transition-colors"
                      placeholder="0"
                    />
                  </div>
                  <button
                    onClick={() => removeDebt(i)}
                    className="text-secondary hover:text-red-600 transition-colors p-1"
                    aria-label="Remove debt"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-xs text-secondary px-2">
              <span>Total debt: <strong className="text-primary">{formatGBP0(totalDebt)}</strong></span>
              <span>{debts.length} debt{debts.length !== 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* Extra Payment Slider */}
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <SliderInput
              label="Extra monthly payment"
              value={extraMonthly}
              onChange={setExtraMonthly}
              min={0}
              max={2000}
              step={10}
              formatValue={(v) => `£${v}/month extra`}
              helper="Amount above minimum payments to put toward debt each month"
            />
          </div>

          {/* Consolidation Toggle */}
          <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-4" style={{ animationDelay: '125ms' }}>
            <div className="flex items-center gap-3 mb-4">
              <input
                type="checkbox"
                id="consolidationEnabled"
                checked={consolidationEnabled}
                onChange={(e) => setConsolidationEnabled(e.target.checked)}
                className="w-4 h-4 rounded border-primary/30 text-primary focus:ring-primary"
              />
              <label htmlFor="consolidationEnabled" className="text-sm font-medium text-primary">
                Compare with debt consolidation loan
              </label>
            </div>

            {consolidationEnabled && (
              <div className="flex flex-col gap-4 animate-slide-up">
                <InputField
                  label="Consolidation loan amount"
                  prefix="£"
                  value={consolidationAmount.toString()}
                  onChange={handleConsolidationAmountChange}
                  helper="Total amount of new loan to pay off all debts"
                />

                <SliderInput
                  label="Consolidation loan APR"
                  value={consolidationApr}
                  onChange={setConsolidationApr}
                  min={2}
                  max={20}
                  step={0.5}
                  formatValue={(v) => `${v}%`}
                  helper="UK personal loan rates typically range from 3% to 20%"
                />

                <SliderInput
                  label="Consolidation loan term"
                  value={consolidationTerm}
                  onChange={setConsolidationTerm}
                  min={1}
                  max={7}
                  step={1}
                  formatValue={(v) => `${v} year${v !== 1 ? 's' : ''}`}
                  helper="Longer terms reduce monthly payments but increase total interest"
                />
              </div>
            )}
          </div>

          {/* Info Box */}
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-2xl p-4 animate-fade-in-up hover:shadow-md transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Which strategy is best?</strong> Avalanche (highest APR first) saves the most money mathematically. Snowball (smallest balance first) provides psychological wins that keep you motivated. Consolidation can simplify payments but may cost more overall.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {/* Best Strategy Result */}
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label="Best Strategy (Lowest Interest)"
              value={bestByInterest.strategy.split(' (')[0]}
              sublabel={`Saves £${(avalanche.totalInterest - bestByInterest.totalInterest).toLocaleString()} vs worst option`}
              variant="primary"
            />
          </div>

          {/* All Strategies Comparison */}
          <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-fade-in-up hover:border-primary/30 hover:shadow-md transition-all duration-300" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <line x1="18" y1="20" x2="18" y2="10"/>
                <line x1="12" y1="20" x2="12" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="14"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Strategy Comparison</p>
            </div>

            {/* Avalanche */}
            <div className={`rounded-xl p-3 transition-all duration-200 hover:scale-[1.02] ${bestByInterest.strategy.includes('Avalanche') ? 'bg-gradient-to-r from-green-50 to-emerald-50 border border-green-300 shadow-sm' : 'bg-primary/5 border border-transparent hover:border-primary/20'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-primary">Avalanche</span>
                {bestByInterest.strategy.includes('Avalanche') && (
                  <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded-full shadow-sm">Best</span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-secondary">Interest</span>
                  <p className="font-semibold text-primary">{formatGBP0(avalanche.totalInterest)}</p>
                </div>
                <div>
                  <span className="text-secondary">Time</span>
                  <p className="font-semibold text-primary">{avalanche.months}mo</p>
                </div>
                <div>
                  <span className="text-secondary">Monthly</span>
                  <p className="font-semibold text-primary">{formatGBP0(avalanche.monthlyPayment)}</p>
                </div>
              </div>
            </div>

            {/* Snowball */}
            <div className={`rounded-xl p-3 transition-all duration-200 hover:scale-[1.02] ${bestByInterest.strategy.includes('Snowball') ? 'bg-gradient-to-r from-green-50 to-emerald-50 border border-green-300 shadow-sm' : 'bg-primary/5 border border-transparent hover:border-primary/20'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-primary">Snowball</span>
                {bestByInterest.strategy.includes('Snowball') && (
                  <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded-full shadow-sm">Best</span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-secondary">Interest</span>
                  <p className="font-semibold text-primary">{formatGBP0(snowball.totalInterest)}</p>
                </div>
                <div>
                  <span className="text-secondary">Time</span>
                  <p className="font-semibold text-primary">{snowball.months}mo</p>
                </div>
                <div>
                  <span className="text-secondary">Monthly</span>
                  <p className="font-semibold text-primary">{formatGBP0(snowball.monthlyPayment)}</p>
                </div>
              </div>
            </div>

            {/* Consolidation */}
            {consolidation && (
              <div className={`rounded-xl p-3 transition-all duration-200 hover:scale-[1.02] ${bestByInterest.strategy.includes('Consolidation') ? 'bg-gradient-to-r from-green-50 to-emerald-50 border border-green-300 shadow-sm' : 'bg-primary/5 border border-transparent hover:border-primary/20'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-primary">Consolidation</span>
                  {bestByInterest.strategy.includes('Consolidation') && (
                    <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded-full shadow-sm">Best</span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-secondary">Interest</span>
                    <p className="font-semibold text-primary">{formatGBP0(consolidation.totalInterest)}</p>
                  </div>
                  <div>
                    <span className="text-secondary">Time</span>
                    <p className="font-semibold text-primary">{consolidation.months}mo</p>
                  </div>
                  <div>
                    <span className="text-secondary">Monthly</span>
                    <p className="font-semibold text-primary">{formatGBP0(consolidation.monthlyPayment)}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Interest Saved Comparison */}
          <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-fade-in-up hover:border-primary/30 hover:shadow-md transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Interest Analysis</p>
            </div>

            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Avalanche vs Snowball</span>
              <span className={`text-sm font-semibold tabular-nums ${snowball.totalInterest < avalanche.totalInterest ? 'text-green-600' : 'text-primary'}`}>
                {snowball.totalInterest < avalanche.totalInterest ? 'Snowball saves' : 'Avalanche saves'} {formatGBP0(Math.abs(snowball.totalInterest - avalanche.totalInterest))}
              </span>
            </div>

            {consolidation && (
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-secondary">Avalanche vs Consolidation</span>
                <span className={`text-sm font-semibold tabular-nums ${avalanche.totalInterest < consolidation.totalInterest ? 'text-green-600' : 'text-primary'}`}>
                  {avalanche.totalInterest < consolidation.totalInterest ? 'Avalanche saves' : 'Consolidation saves'} {formatGBP0(Math.abs(avalanche.totalInterest - consolidation.totalInterest))}
                </span>
              </div>
            )}

            <div className="border-t border-primary/10 pt-3">
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Total Interest Paid</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-3 rounded-full overflow-hidden bg-primary/10 flex">
                  {strategies.map((s, i) => (
                    <div
                      key={i}
                      className={`h-full ${i === 0 ? 'bg-blue-500' : i === 1 ? 'bg-amber-500' : 'bg-green-500'}`}
                      style={{ width: `${(s.totalInterest / (strategies[strategies.length - 1].totalInterest * 1.5)) * 100}%` }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex justify-between mt-1 text-xs text-secondary">
                <span>Lowest</span>
                <span>Highest</span>
              </div>
            </div>
          </div>

          {/* Payoff Order (Avalanche) */}
          {avalanche.order.length > 0 && (
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 animate-fade-in-up hover:border-primary/30 hover:shadow-md transition-all duration-300" style={{ animationDelay: '200ms' }}>
              <div className="flex items-center gap-2 mb-3">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Avalanche Payoff Order</p>
              </div>
              <div className="flex flex-col gap-2">
                {avalanche.order.map((name, i) => {
                  const debt = debts.find(d => d.name === name);
                  return (
                    <div key={i} className="flex items-center justify-between hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all duration-200">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-accent text-xs flex items-center justify-center text-white font-semibold shadow-sm">{i + 1}</span>
                        <span className="text-sm text-secondary">{name}</span>
                      </div>
                      <span className="text-sm font-semibold text-primary">{debt?.apr}% APR</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Payoff Order (Snowball) */}
          {snowball.order.length > 0 && (
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 animate-fade-in-up hover:border-primary/30 hover:shadow-md transition-all duration-300" style={{ animationDelay: '250ms' }}>
              <div className="flex items-center gap-2 mb-3">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M8 12h8M12 8v8" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Snowball Payoff Order</p>
              </div>
              <div className="flex flex-col gap-2">
                {snowball.order.map((name, i) => {
                  const debt = debts.find(d => d.name === name);
                  return (
                    <div key={i} className="flex items-center justify-between hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all duration-200">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-accent text-xs flex items-center justify-center text-white font-semibold shadow-sm">{i + 1}</span>
                        <span className="text-sm text-secondary">{name}</span>
                      </div>
                      <span className="text-sm font-semibold text-primary">{formatGBP0(debt?.balance || 0)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tips Section */}
      <div className="animate-fade-in-up rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-md transition-all" style={{ animationDelay: '300ms' }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-sm">
            <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          </div>
          <p className="text-xs uppercase tracking-wider text-primary font-medium">Tips for Choosing Your Strategy</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl p-3 hover:from-primary/10 hover:to-primary/15 hover:shadow-md transition-all duration-200 cursor-default">
            <p className="text-xs font-semibold text-primary mb-1">Avalanche Method</p>
            <p className="text-xs text-secondary leading-relaxed">
              Mathematically optimal. Targets highest interest rate first to minimize total interest paid. Best for those who stay motivated by numbers.
            </p>
          </div>
          <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl p-3 hover:from-primary/10 hover:to-primary/15 hover:shadow-md transition-all duration-200 cursor-default">
            <p className="text-xs font-semibold text-primary mb-1">Snowball Method</p>
            <p className="text-xs text-secondary leading-relaxed">
              Psychologically rewarding. Clears smallest debts first for quick wins. Better adherence rates in practice. Best for motivation-focused individuals.
            </p>
          </div>
          <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl p-3 hover:from-primary/10 hover:to-primary/15 hover:shadow-md transition-all duration-200 cursor-default">
            <p className="text-xs font-semibold text-primary mb-1">Consolidation</p>
            <p className="text-xs text-secondary leading-relaxed">
              Simplifies multiple payments into one. Can reduce interest if you qualify for a lower rate. Watch for fees and extended repayment terms.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
