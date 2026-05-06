"use client";

import { useState, useCallback, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { Button } from "@/components/ui/Button";
import { formatCurrency, formatYears } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

interface DebtEntry {
  id: string;
  name: string;
  balance: string;
  rate: string;
  minPayment: string;
}

interface MonthEvent {
  month: number;
  debtName: string;
  paidOff: boolean;
  balanceRemaining: number;
}

interface SimulationResult {
  totalInterest: number;
  totalMonths: number;
  payoffDate: Date;
  schedule: MonthEvent[];
}

function parseDebts(debts: DebtEntry[]) {
  return debts
    .map((d) => ({
      name: d.name || `Debt ${d.id}`,
      balance: Math.max(0, parseFloat(d.balance) || 0),
      rate: Math.max(0, parseFloat(d.rate) || 0),
      minPayment: Math.max(0, parseFloat(d.minPayment) || 0),
    }))
    .filter((d) => d.balance > 0 && d.minPayment > 0);
}

function simulatePayoff(
  debts: ReturnType<typeof parseDebts>,
  extraPayment: number,
  sortKey: "balance" | "rate"
): SimulationResult {
  if (debts.length === 0) {
    return { totalInterest: 0, totalMonths: 0, payoffDate: new Date(), schedule: [] };
  }

  // Clone debts for simulation
  type SimDebt = (typeof debts)[number] & { currentBalance: number };
  let simDebts: SimDebt[] = debts.map((d) => ({ ...d, currentBalance: d.balance }));
  let totalInterest = 0;
  const schedule: MonthEvent[] = [];
  let month = 0;
  const maxMonths = 1200; // 100 years cap

  while (simDebts.some((d) => d.currentBalance > 0.01) && month < maxMonths) {
    month++;

    // Sort by priority each month
    const activeDebts = simDebts.filter((d) => d.currentBalance > 0.01);
    if (sortKey === "balance") {
      activeDebts.sort((a, b) => a.currentBalance - b.currentBalance);
    } else {
      activeDebts.sort((a, b) => b.rate - a.rate);
    }

    let availableExtra = extraPayment;

    // Apply interest to all active debts
    for (const debt of activeDebts) {
      const monthlyRate = debt.rate / 100 / 12;
      const interest = debt.currentBalance * monthlyRate;
      debt.currentBalance += interest;
      totalInterest += interest;
    }

    // Apply minimum payments to all debts
    for (const debt of activeDebts) {
      const payment = Math.min(debt.currentBalance, debt.minPayment);
      debt.currentBalance -= payment;
      if (debt.currentBalance <= 0.01) debt.currentBalance = 0;
    }

    // Recompute active debts after minimums
    const stillActive = activeDebts.filter((d) => d.currentBalance > 0.01);

    // Apply extra payment to priority debt
    if (stillActive.length > 0) {
      const target = stillActive[0];
      const extraNeeded = Math.min(target.currentBalance, availableExtra);
      target.currentBalance -= extraNeeded;
      availableExtra -= extraNeeded;

      if (target.currentBalance <= 0.01) {
        target.currentBalance = 0;
        schedule.push({ month, debtName: target.name, paidOff: true, balanceRemaining: 0 });

        // Roll freed minimum payment to available extra for next iteration
        availableExtra += target.minPayment;
      }
    }

    // Record first 12 months of activity
    if (schedule.length < 24) {
      const lastPaidOff = schedule.filter((s) => s.month === month);
      if (lastPaidOff.length > 0) {
        // Already recorded
      }
      // Track the target debt each month
      const currentTarget = activeDebts.find((d) => d.currentBalance > 0.01);
      if (currentTarget && schedule.filter((s) => s.month === month).length === 0) {
        schedule.push({
          month,
          debtName: currentTarget.name,
          paidOff: false,
          balanceRemaining: currentTarget.currentBalance,
        });
      }
    }
  }

  const payoffDate = new Date();
  payoffDate.setMonth(payoffDate.getMonth() + month);

  return { totalInterest, totalMonths: month, payoffDate, schedule };
}

const INITIAL_DEBTS: DebtEntry[] = [
  { id: "1", name: "Credit Card", balance: "5000", rate: "19.99", minPayment: "150" },
  { id: "2", name: "Car Loan", balance: "12000", rate: "6.5", minPayment: "280" },
  { id: "3", name: "Student Loan", balance: "25000", rate: "5.25", minPayment: "280" },
];

export function DebtSnowballAvalanche() {
  const [debts, setDebts] = useState<DebtEntry[]>(INITIAL_DEBTS);
  const [extraPayment, setExtraPayment] = useState(200);

  const addDebt = useCallback(() => {
    setDebts((prev) => [
      ...prev,
      { id: Date.now().toString(), name: "", balance: "", rate: "", minPayment: "" },
    ]);
  }, []);

  const removeDebt = useCallback((id: string) => {
    setDebts((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const updateDebt = useCallback(
    (id: string, field: keyof DebtEntry, value: string) => {
      setDebts((prev) =>
        prev.map((d) => (d.id === id ? { ...d, [field]: value } : d))
      );
    },
    []
  );

  const parsedDebts = useMemo(() => parseDebts(debts), [debts]);

  const snowball = useMemo(
    () => simulatePayoff(parsedDebts, extraPayment, "balance"),
    [parsedDebts, extraPayment]
  );

  const avalanche = useMemo(
    () => simulatePayoff(parsedDebts, extraPayment, "rate"),
    [parsedDebts, extraPayment]
  );

  const interestSaved =
    snowball.totalInterest > avalanche.totalInterest
      ? snowball.totalInterest - avalanche.totalInterest
      : 0;
  const monthsSaved =
    snowball.totalMonths > avalanche.totalMonths
      ? snowball.totalMonths - avalanche.totalMonths
      : 0;
  const avalancheWins =
    avalanche.totalInterest <= snowball.totalInterest;
  const snowballFaster =
    snowball.totalMonths < avalanche.totalMonths;

  const shareUrl = buildShareUrl("/tools/debt-snowball-vs-avalanche", {
    debts: debts
      .map((d) => `${d.name}|${d.balance}|${d.rate}|${d.minPayment}`)
      .join("~"),
    extraPayment,
  });

  const handleCopyShare = useCallback(async () => {
    await copyToClipboard(
      `Snowball: ${formatYears(snowball.totalMonths / 12)} | Avalanche: ${formatYears(avalanche.totalMonths / 12)} | ${formatCurrency(interestSaved)} saved (via GrindStack)`
    );
  }, [snowball.totalMonths, avalanche.totalMonths, interestSaved]);

  const snowballYears = snowball.totalMonths / 12;
  const avalancheYears = avalanche.totalMonths / 12;

  const payoffDateStr = (date: Date) =>
    date.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  // Build first-12-month timeline entries (unique month events)
  const snowballMonths = snowball.schedule.slice(0, 12);
  const avalancheMonths = avalanche.schedule.slice(0, 12);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
      {/* ── LEFT: Input panel ─────────────────────────────────────── */}
      <div className="flex flex-col gap-7">
        {/* Header */}
        <div>
          <p className="text-xs uppercase tracking-widest text-secondary font-medium mb-2">
            Your Debts
          </p>
          <p className="text-sm text-secondary">
            Add all your debts with the current balance, interest rate, and minimum monthly payment.
          </p>
        </div>

        {/* Debt rows */}
        <div className="flex flex-col gap-4">
          {debts.map((debt, idx) => (
            <div
              key={debt.id}
              className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3"
            >
              {/* Row header */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-secondary">
                  Debt {idx + 1}
                </span>
                {debts.length > 1 && (
                  <button
                    onClick={() => removeDebt(debt.id)}
                    className="text-xs text-error hover:text-error/70 transition-colors font-medium"
                    aria-label={`Remove debt ${idx + 1}`}
                  >
                    Remove
                  </button>
                )}
              </div>

              {/* Name */}
              <InputField
                label="Debt name"
                value={debt.name}
                onChange={(e) => updateDebt(debt.id, "name", e.target.value)}
                placeholder="e.g. Credit Card"
              />

              <div className="grid grid-cols-3 gap-3">
                <InputField
                  label="Balance"
                  prefix="$"
                  value={debt.balance}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^0-9.]/g, "");
                    updateDebt(debt.id, "balance", raw);
                  }}
                />
                <InputField
                  label="Interest rate"
                  suffix="%"
                  value={debt.rate}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^0-9.]/g, "");
                    updateDebt(debt.id, "rate", raw);
                  }}
                />
                <InputField
                  label="Min payment"
                  prefix="$"
                  value={debt.minPayment}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^0-9.]/g, "");
                    updateDebt(debt.id, "minPayment", raw);
                  }}
                />
              </div>
            </div>
          ))}

          {/* Add debt button */}
          <button
            onClick={addDebt}
            className="inline-flex items-center justify-center gap-2 text-sm font-medium text-primary border border-dashed border-primary/40 rounded-card px-4 py-3 hover:border-primary/70 hover:bg-primary/5 transition-all duration-200"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Add another debt
          </button>
        </div>

        {/* Extra monthly payment */}
        <InputField
          label="Extra monthly payment"
          prefix="$"
          value={extraPayment.toString()}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^0-9.]/g, "");
            setExtraPayment(Number(raw) || 0);
          }}
          helper="Additional amount available each month to put toward debt"
        />

        {/* Share button */}
        <div className="pt-2">
          <button
            onClick={handleCopyShare}
            className="inline-flex items-center gap-2 text-sm font-medium text-primary border border-primary/30 rounded-full px-4 py-2 hover:border-primary/60 hover:bg-primary/5 transition-all duration-200"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path
                d="M10 4L6 8M6 8L10 12M6 8H2a1 1 0 01-1-1V3a1 1 0 011-1h9a1 1 0 011 1v4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Share results
          </button>
          {shareUrl && (
            <p className="text-xs text-secondary mt-1.5">
              Shares all debts and extra payment via URL
            </p>
          )}
        </div>
      </div>

      {/* ── RIGHT: Results panel ───────────────────────────────────── */}
      <div className="lg:sticky lg:top-8 flex flex-col gap-4">
        {/* Side-by-side comparison cards */}
        <div className="grid grid-cols-2 gap-3">
          {/* Snowball card */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">
              Snowball
            </p>
            <p className="font-serif text-2xl text-primary leading-tight mb-1">
              {formatYears(snowballYears)}
            </p>
            <p className="text-xs text-secondary">
              {payoffDateStr(snowball.payoffDate)}
            </p>
            <div className="border-t border-primary/10 mt-3 pt-3">
              <p className="text-xs text-secondary mb-1">Total interest</p>
              <p className="text-sm font-semibold text-error tabular-nums">
                {formatCurrency(snowball.totalInterest)}
              </p>
            </div>
          </div>

          {/* Avalanche card */}
          <div className="rounded-card border border-accent/30 bg-surface p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-accent font-medium mb-2">
              Avalanche
            </p>
            <p className="font-serif text-2xl text-primary leading-tight mb-1">
              {formatYears(avalancheYears)}
            </p>
            <p className="text-xs text-secondary">
              {payoffDateStr(avalanche.payoffDate)}
            </p>
            <div className="border-t border-accent/20 mt-3 pt-3">
              <p className="text-xs text-secondary mb-1">Total interest</p>
              <p className="text-sm font-semibold text-accent tabular-nums">
                {formatCurrency(avalanche.totalInterest)}
              </p>
            </div>
          </div>
        </div>

        {/* Winner card */}
        {avalancheWins && interestSaved > 0 && (
          <div className="rounded-card border border-accent/30 bg-accent/5 p-5">
            <p className="text-xs uppercase tracking-wider text-accent font-medium mb-2">
              Avalanche Wins
            </p>
            <p className="font-serif text-xl text-primary leading-tight mb-1">
              {formatCurrency(interestSaved)} saved
            </p>
            {monthsSaved > 0 && (
              <p className="text-sm text-secondary">
                and {monthsSaved} month{monthsSaved !== 1 ? "s" : ""} faster payoff
              </p>
            )}
            {monthsSaved === 0 && snowballFaster && (
              <p className="text-sm text-secondary">
                Same time to debt-free, but less interest overall
              </p>
            )}
            {!avalancheWins && snowballFaster && interestSaved === 0 && (
              <p className="text-sm text-secondary">
                Snowball gets you debt-free faster
              </p>
            )}
            <p className="text-xs text-secondary mt-2">
              Avalanche targets highest-interest debt first, minimizing total cost.
            </p>
          </div>
        )}

        {avalancheWins && interestSaved === 0 && (
          <div className="rounded-card border border-primary/20 bg-surface p-5">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">
              Result
            </p>
            <p className="text-sm text-secondary">
              Both methods yield the same result with these inputs.
            </p>
          </div>
        )}

        {!avalancheWins && (
          <div className="rounded-card border border-primary/20 bg-primary/5 p-5">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">
              Snowball Wins
            </p>
            <p className="font-serif text-xl text-primary leading-tight">
              Debt-free {snowball.totalMonths - avalanche.totalMonths} month
              {(snowball.totalMonths - avalanche.totalMonths) !== 1 ? "s" : ""} sooner
            </p>
            <p className="text-xs text-secondary mt-2">
              Rare but possible when similar interest rates produce faster small-balance wins.
            </p>
          </div>
        )}

        {/* Interest comparison table */}
        <div className="rounded-card border border-primary/20 bg-surface p-5">
          <p className="text-xs uppercase tracking-wider text-primary font-medium mb-4">
            Interest Comparison
          </p>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-secondary">Snowball total interest</span>
              <span className="text-sm font-semibold text-error tabular-nums">
                {formatCurrency(snowball.totalInterest)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-secondary">Avalanche total interest</span>
              <span className="text-sm font-semibold text-accent tabular-nums">
                {formatCurrency(avalanche.totalInterest)}
              </span>
            </div>
            {interestSaved > 0 && (
              <>
                <div className="border-t border-primary/10" />
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-primary">
                    {avalancheWins ? "Avalanche saves" : "Snowball saves"}
                  </span>
                  <span className="text-sm font-bold text-accent tabular-nums">
                    {formatCurrency(avalancheWins ? interestSaved : 0)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Payoff timeline — snowball */}
        <div className="rounded-card border border-primary/20 bg-surface p-5">
          <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">
            Snowball Timeline (first 12 months)
          </p>
          {snowballMonths.length === 0 ? (
            <p className="text-xs text-secondary">Enter debts to see timeline</p>
          ) : (
            <div className="flex flex-col gap-2">
              {snowballMonths.map((event) => (
                <div key={event.month} className="flex items-start gap-3">
                  <span className="text-xs text-secondary tabular-nums min-w-[60px]">
                    Mo. {event.month}
                  </span>
                  <span className="text-xs font-medium text-primary">
                    {event.debtName}
                  </span>
                  {event.paidOff && (
                    <span className="text-xs text-success font-medium ml-auto">
                      Paid off
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Payoff timeline — avalanche */}
        <div className="rounded-card border border-accent/30 bg-surface p-5">
          <p className="text-xs uppercase tracking-wider text-accent font-medium mb-3">
            Avalanche Timeline (first 12 months)
          </p>
          {avalancheMonths.length === 0 ? (
            <p className="text-xs text-secondary">Enter debts to see timeline</p>
          ) : (
            <div className="flex flex-col gap-2">
              {avalancheMonths.map((event) => (
                <div key={event.month} className="flex items-start gap-3">
                  <span className="text-xs text-secondary tabular-nums min-w-[60px]">
                    Mo. {event.month}
                  </span>
                  <span className="text-xs font-medium text-primary">
                    {event.debtName}
                  </span>
                  {event.paidOff && (
                    <span className="text-xs text-success font-medium ml-auto">
                      Paid off
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
