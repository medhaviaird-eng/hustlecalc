"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { clampNumber, validateCurrency } from "@/lib/validation";

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function simulateCC(balance: number, apr: number, monthlyPayment: number): { months: number; totalInterest: number; totalPaid: number } {
  // Edge cases: no balance, no payment, or zero APR
  if (balance < 0.01) return { months: 0, totalInterest: 0, totalPaid: 0 };
  if (monthlyPayment <= 0) return { months: 0, totalInterest: 0, totalPaid: Math.round(balance) };
  if (apr <= 0) {
    // No interest — just compute months to pay off
    const months = Math.ceil(balance / monthlyPayment);
    return { months, totalInterest: 0, totalPaid: Math.round(balance) };
  }

  let b = balance;
  let months = 0;
  let totalInterest = 0;
  const monthlyRate = apr / 100 / 12;

  while (b > 0.01 && months < 600) {
    months++;
    const interest = b * monthlyRate;
    totalInterest += interest;
    b += interest;
    b = Math.max(0, b - monthlyPayment);
  }
  return { months, totalInterest: Math.round(totalInterest), totalPaid: Math.round(balance + totalInterest) };
}

interface MultiCardResult {
  months: number;
  totalInterest: number;
  totalPaid: number;
  timeline: { month: number; balance: number; paidOff: boolean }[];
}

function simulateSnowballAvalanche(
  cards: { balance: number; apr: number; minPayment: number }[],
  extraPayment: number,
  strategy: 'snowball' | 'avalanche'
): MultiCardResult {
  const workingCards = cards.map((c, i) => ({ ...c, originalIndex: i, balance: c.balance, originalBalance: c.balance }));
  let month = 0;
  let totalInterest = 0;
  const timeline: { month: number; balance: number; paidOff: boolean }[] = [];
  const MAX_MONTHS = 600;

  // Edge case: no balance, no cards, or no valid minimum payments
  const totalOriginalBalance = cards.reduce((s, c) => s + c.balance, 0);
  const totalMinPayment = cards.reduce((s, c) => s + c.minPayment, 0);
  if (cards.length === 0 || totalOriginalBalance < 0.01 || totalMinPayment <= 0) {
    return { months: 0, totalInterest: 0, totalPaid: Math.round(totalOriginalBalance), timeline: [] };
  }

  while (workingCards.some(c => c.balance > 0.01) && month < MAX_MONTHS) {
    month++;
    // Apply interest to all cards — compute monthly interest BEFORE adding to balance
    for (const card of workingCards) {
      if (card.balance > 0.01) {
        const monthlyInterest = card.balance * (card.apr / 100 / 12);
        card.balance += monthlyInterest;
        totalInterest += monthlyInterest;
      }
    }
    // Apply minimum payments
    for (const card of workingCards) {
      if (card.balance > 0.01) {
        const payment = Math.min(card.balance, card.minPayment);
        card.balance -= payment;
      }
    }
    // Sort by strategy
    const activeCards = workingCards.filter(c => c.balance > 0.01);
    if (strategy === 'snowball') {
      activeCards.sort((a, b) => a.balance - b.balance);
    } else {
      activeCards.sort((a, b) => b.apr - a.apr);
    }
    // Apply extra to priority card
    if (activeCards.length > 0 && extraPayment > 0) {
      const target = activeCards[0];
      target.balance = Math.max(0, target.balance - extraPayment);
      if (target.balance <= 0.01) {
        timeline.push({ month, balance: 0, paidOff: true });
      }
    }
    // Track balance progress for first 12 months
    if (timeline.length < 24 && month <= 12) {
      const totalBalance = workingCards.reduce((s, c) => s + c.balance, 0);
      timeline.push({ month, balance: totalBalance, paidOff: false });
    }
  }

  // Use original balances for totalPaid, not post-simulation balances
  const totalPaid = totalOriginalBalance + Math.round(totalInterest);
  return { months: month, totalInterest: Math.round(totalInterest), totalPaid, timeline };
}

export function UkCreditCardPayoffCalculator() {
  const [balance, setBalance] = useState(3000);
  const [apr, setApr] = useState(20);
  const [fixedPayment, setFixedPayment] = useState(100);
  const [showWhatIf, setShowWhatIf] = useState(false);
  const [whatIfPayment, setWhatIfPayment] = useState(150);
  const [showSnowballAvalanche, setShowSnowballAvalanche] = useState(false);
  const [extraSnowballPayment, setExtraSnowballPayment] = useState(50);

  const minPaymentPercent = 0.02;
  const minPaymentFloor = 25;
  const minPayment = Math.max(balance * minPaymentPercent, minPaymentFloor);

  const minimumResult = simulateCC(balance, apr, minPayment);
  const fixedResult = simulateCC(balance, apr, fixedPayment);
  const transferApr = 0;
  const transferResult = simulateCC(balance, transferApr, fixedPayment);
  const whatIfResult = simulateCC(balance, apr, whatIfPayment);

  const transferFee = balance * 0.03;
  const transferSavings = Math.max(0, minimumResult.totalInterest - transferFee);

  // Snowball vs Avalanche simulation
  const multiCardResults = useMemo(() => {
    if (!showSnowballAvalanche) return null;
    const card1Balance = balance * 0.6;
    const card2Balance = balance * 0.4;
    const card2Apr = Math.max(apr - 3, 5);

    const cards = [
      { balance: card1Balance, apr, minPayment: Math.max(card1Balance * minPaymentPercent, minPaymentFloor) },
      { balance: card2Balance, apr: card2Apr, minPayment: Math.max(card2Balance * minPaymentPercent, minPaymentFloor) },
    ];

    const snowball = simulateSnowballAvalanche(cards, extraSnowballPayment, 'snowball');
    const avalanche = simulateSnowballAvalanche(cards, extraSnowballPayment, 'avalanche');

    return { snowball, avalanche }
  }, [balance, apr, minPaymentPercent, minPaymentFloor, showSnowballAvalanche, extraSnowballPayment]);

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-accent/5 border border-primary/15 p-6 animate-fade-in-up">
        <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-bl from-accent/10 to-transparent rounded-bl-full opacity-60" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-gradient-to-tr from-primary/10 to-transparent rounded-tr-full opacity-40" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg shadow-primary/20 flex-shrink-0">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="M7 15h4M13 15h2M17 15h1M7 11h4M13 11h2M17 11h1" />
            </svg>
          </div>
          <div>
            <h2 className="font-serif text-2xl md:text-3xl text-primary leading-tight">Credit Card Payoff Calculator</h2>
            <p className="text-sm text-secondary mt-1">Compare payoff strategies and save on interest</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
          <InputField
            label="Credit card balance"
            prefix="£"
            value={balance.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9.]/g, "");
              const parsed = Number(raw) || 0;
              // Validate using validateCurrency with max £1,000,000 to prevent overflow and DoS
              setBalance(validateCurrency(parsed, 1_000_000));
            }}
          />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <SliderInput
            label="Card APR"
            value={apr}
            onChange={(v) => setApr(clampNumber(v, 0, 100))}
            min={0}
            max={40}
            step={0.5}
            formatValue={(v) => `${v}%`}
          />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
          <SliderInput
            label="Monthly payment"
            value={fixedPayment}
            onChange={(v) => setFixedPayment(clampNumber(v, minPayment, Math.min(balance * 2, 50_000)))}
            min={minPayment}
            max={Math.min(balance * 2, 50_000)}
            step={5}
            formatValue={(v) => `£${v}/month`}
            helper={`Minimum payment: ${formatGBP2(minPayment)} (2% or £25 whichever is higher)`}
          />
          </div>

          <div className="bg-amber-50 border border-amber-300 rounded-card p-4 animate-slide-up hover:bg-amber-100/50 transition-colors" style={{ animationDelay: '200ms' }}>
            <p className="text-xs text-amber-800">
              <strong>Balance transfer tip:</strong> A 0% balance transfer (3% fee = {formatGBP(Math.round(transferFee))}) vs {formatGBP(minimumResult.totalInterest)} interest with minimums means you could save {formatGBP(Math.round(transferSavings))}.
            </p>
          </div>

          {/* What-if scenario analysis */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 animate-slide-up" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs uppercase tracking-wider text-primary font-medium">What-if Analysis</p>
              <button
                onClick={() => setShowWhatIf(!showWhatIf)}
                className="text-xs text-primary hover:text-primary/80 underline"
              >
                {showWhatIf ? 'Hide' : 'Show'}
              </button>
            </div>
            {showWhatIf && (
              <div className="space-y-3">
                <SliderInput
                  label="What if you paid"
                  value={whatIfPayment}
                  onChange={(v) => setWhatIfPayment(clampNumber(v, fixedPayment, Math.min(balance, 50_000)))}
                  min={fixedPayment}
                  max={Math.min(balance, 50_000)}
                  step={10}
                  formatValue={(v) => `£${v}/month`}
                />
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="bg-primary/5 rounded p-3">
                    <p className="text-xs text-secondary">Current plan</p>
                    <p className="text-sm font-semibold text-primary">{fixedResult.months} months</p>
                    <p className="text-xs text-secondary">{formatGBP(fixedResult.totalInterest)} interest</p>
                  </div>
                  <div className="bg-accent/10 rounded p-3">
                    <p className="text-xs text-secondary">With extra payment</p>
                    <p className="text-sm font-semibold text-accent">{whatIfResult.months} months</p>
                    <p className="text-xs text-secondary">{formatGBP(whatIfResult.totalInterest)} interest</p>
                  </div>
                </div>
                {whatIfResult.months < fixedResult.months && (
                  <p className="text-xs text-accent font-medium">
                    Paying {formatGBP(whatIfPayment - fixedPayment)}/month extra saves {formatGBP(fixedResult.totalInterest - whatIfResult.totalInterest)} in interest and clears debt {fixedResult.months - whatIfResult.months} months sooner.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Snowball vs Avalanche Comparison Section */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 animate-slide-up" style={{ animationDelay: '300ms' }}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Snowball vs Avalanche</p>
              </div>
              <button
                onClick={() => setShowSnowballAvalanche(!showSnowballAvalanche)}
                className={`text-xs px-3 py-1 rounded-full transition-colors ${showSnowballAvalanche ? 'bg-primary text-white' : 'bg-primary/10 text-primary hover:bg-primary/20'}`}
              >
                {showSnowballAvalanche ? 'Hide' : 'Show'}
              </button>
            </div>
            {showSnowballAvalanche && multiCardResults && (
              <div className="space-y-4">
                <p className="text-xs text-secondary">
                  Compare two-card payoff with extra monthly payment using different strategies.
                </p>
                <SliderInput
                  label="Extra monthly payment"
                  value={extraSnowballPayment}
                  onChange={(v) => setExtraSnowballPayment(clampNumber(v, 10, 10_000))}
                  min={10}
                  max={10_000}
                  step={10}
                  formatValue={(v) => `£${v}/month`}
                />

                <div className="grid grid-cols-2 gap-3">
                  <div className={`rounded-card border p-4 ${multiCardResults.snowball.totalInterest <= multiCardResults.avalanche.totalInterest ? 'border-green-400 bg-green-50' : 'border-primary/20 bg-surface'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M8 12h8M12 8v8" />
                      </svg>
                      <p className="text-xs font-medium text-primary">Snowball</p>
                    </div>
                    <p className="text-xs text-secondary">Smallest balance first</p>
                    <p className="font-serif text-xl text-primary mt-2">{multiCardResults.snowball.months} mo</p>
                    <p className="text-xs text-secondary">{formatGBP(multiCardResults.snowball.totalInterest)} interest</p>
                  </div>
                  <div className={`rounded-card border p-4 ${multiCardResults.avalanche.totalInterest < multiCardResults.snowball.totalInterest ? 'border-accent/40 bg-accent/5' : 'border-primary/20 bg-surface'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent">
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                      </svg>
                      <p className="text-xs font-medium text-accent">Avalanche</p>
                    </div>
                    <p className="text-xs text-secondary">Highest APR first</p>
                    <p className="font-serif text-xl text-primary mt-2">{multiCardResults.avalanche.months} mo</p>
                    <p className="text-xs text-secondary">{formatGBP(multiCardResults.avalanche.totalInterest)} interest</p>
                  </div>
                </div>

                {multiCardResults.snowball.totalInterest !== multiCardResults.avalanche.totalInterest && (
                  <div className="bg-accent/5 border border-accent/30 rounded-card p-3">
                    <p className="text-xs text-accent font-medium">
                      {multiCardResults.avalanche.totalInterest < multiCardResults.snowball.totalInterest ? 'Avalanche' : 'Snowball'} saves{' '}
                      {formatGBP(Math.abs(multiCardResults.snowball.totalInterest - multiCardResults.avalanche.totalInterest))} in interest
                    </p>
                  </div>
                )}

                {/* Visual bar chart */}
                <div>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">Balance Reduction Timeline (12 months)</p>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <p className="text-xs text-secondary mb-2">Snowball</p>
                      <div className="h-20 bg-primary/5 rounded-lg flex items-end gap-1 p-2">
                        {multiCardResults.snowball.timeline.slice(0, 12).map((t, i) => (
                          <div
                            key={i}
                            className={`flex-1 rounded-sm transition-all ${t.paidOff ? 'bg-green-500' : 'bg-primary/50'}`}
                            style={{ height: `${Math.max(15, ((balance - t.balance) / balance) * 100)}%` }}
                            title={`Month ${t.month}: ${formatGBP2(t.balance)}`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-secondary mt-1">{multiCardResults.snowball.months} months to debt-free</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-secondary mb-2">Avalanche</p>
                      <div className="h-20 bg-accent/5 rounded-lg flex items-end gap-1 p-2">
                        {multiCardResults.avalanche.timeline.slice(0, 12).map((t, i) => (
                          <div
                            key={i}
                            className={`flex-1 rounded-sm transition-all ${t.paidOff ? 'bg-green-500' : 'bg-accent/60'}`}
                            style={{ height: `${Math.max(15, ((balance - t.balance) / balance) * 100)}%` }}
                            title={`Month ${t.month}: ${formatGBP2(t.balance)}`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-secondary mt-1">{multiCardResults.avalanche.months} months to debt-free</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-primary/5 rounded-card p-3">
                    <p className="text-xs font-medium text-primary mb-1">Snowball Strategy</p>
                    <p className="text-xs text-secondary">Pay off smallest balance first for quick wins and motivation.</p>
                  </div>
                  <div className="bg-accent/5 rounded-card p-3">
                    <p className="text-xs font-medium text-accent mb-1">Avalanche Strategy</p>
                    <p className="text-xs text-secondary">Pay off highest APR first to minimize total interest paid.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
          <ResultCard
            label="Time to Clear (fixed payment)"
            value={`${fixedResult.months} months`}
            sublabel={`${(fixedResult.months / 12).toFixed(1)} years`}
            variant="primary"
            className="hover:scale-[1.02] transition-transform duration-200"
          />
          </div>

          {[
            { label: "Only minimums", result: minimumResult, note: `${formatGBP2(minPayment)}/mo`, recommended: false },
            { label: "Fixed payment", result: fixedResult, note: `${formatGBP2(fixedPayment)}/mo`, recommended: true },
            { label: "0% Transfer + fixed", result: transferResult, note: "No interest period", recommended: false },
          ].map(({ label, result, note, recommended }, index) => (
            <div key={label} className={`rounded-xl border p-5 flex flex-col gap-3 animate-fade-in-up hover:scale-[1.02] hover:shadow-lg hover:shadow-primary/10 transition-all duration-200 ${recommended ? "border-primary bg-gradient-to-br from-primary/8 to-surface" : "border-primary/20 bg-surface"}`} style={{ animationDelay: `${150 + index * 50}ms` }}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-primary">{label}</p>
                  <p className="text-xs text-secondary">{note}</p>
                </div>
                {recommended && <span className="text-xs bg-primary text-white px-2 py-0.5 rounded-full">Recommended</span>}
              </div>
              <div className="flex items-start justify-between gap-3 p-2 -mx-2 rounded-lg hover:bg-primary/5 transition-colors">
                <span className="text-sm text-secondary">Total interest</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(result.totalInterest)}</span>
              </div>
              <div className="flex items-start justify-between gap-3 p-2 -mx-2 rounded-lg hover:bg-primary/5 transition-colors">
                <span className="text-sm text-secondary">Total cost</span>
                <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(result.totalPaid)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
