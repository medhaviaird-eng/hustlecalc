"use client";

import { useState, useCallback, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { Card } from "@/components/ui/Card";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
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
    .map((d) => {
      // Parse and validate numeric fields, defaulting to 0 for invalid values
      const balance = parseFloat(d.balance);
      const rate = parseFloat(d.rate);
      const minPayment = parseFloat(d.minPayment);
      return {
        name: d.name || `Debt ${d.id}`,
        // Only include valid positive numbers, clamp extreme values to prevent overflow
        balance: Number.isNaN(balance) ? 0 : Math.min(Math.max(0, balance), 1_000_000_000),
        rate: Number.isNaN(rate) ? 0 : Math.min(Math.max(0, rate), 100),
        minPayment: Number.isNaN(minPayment) ? 0 : Math.min(Math.max(0, minPayment), 1_000_000_000),
      };
    })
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
  const [showWhatIf, setShowWhatIf] = useState(false);
  const [whatIfExtra, setWhatIfExtra] = useState(300);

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

  const whatIfAvalanche = useMemo(
    () => simulatePayoff(parsedDebts, whatIfExtra, "rate"),
    [parsedDebts, whatIfExtra]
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

  // Sanitize debt names before encoding to prevent URL injection and parsing errors
  const shareUrl = buildShareUrl("/tools/debt-snowball-vs-avalanche", {
    debts: debts
      .map((d) => {
        // Remove characters that break URL param parsing: ~, |, &, =, ?, #
        const safeName = String(d.name).replace(/[~|&=?#]/g, "").slice(0, 50);
        return `${safeName}|${d.balance}|${d.rate}|${d.minPayment}`;
      })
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

  // ── Render ──────────────────────────────────────────────────────────────────
  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-error)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-error)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-error)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83"/>
            <circle cx="12" cy="12" r="4"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Debt</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Debt Snowball vs Avalanche</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Compare debt payoff strategies and see which saves you more money</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <>
      <Card className="space-y-6">
        <h2 className="font-serif text-xl text-[var(--color-text-primary)]">Your Debts</h2>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Add all your debts with the current balance, interest rate, and minimum monthly payment.
        </p>

        {/* Debt rows */}
        <div className="flex flex-col gap-4">
          {debts.map((debt, idx) => (
            <div
              key={debt.id}
              className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 transition-all duration-200 hover:border-[var(--color-primary)]/30 hover:shadow-md hover:shadow-[var(--color-primary)]/5"
            >
              {/* Row header */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                  Debt {idx + 1}
                </span>
                {debts.length > 1 && (
                  <button type="button"
                    onClick={() => removeDebt(debt.id)}
                    className="text-xs text-[var(--color-error)]/70 hover:text-[var(--color-error)] transition-colors font-medium px-2 py-0.5 rounded hover:bg-[var(--color-error)]/5"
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
                onChange={function(val) { updateDebt(debt.id, "name", val); }}
                placeholder="e.g. Credit Card"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <InputField
                  label="Balance"
                  prefix="$"
                  value={debt.balance}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9.]/g, "");
                    updateDebt(debt.id, "balance", raw);
                  }}
                />
                <InputField
                  label="Interest rate"
                  suffix="%"
                  value={debt.rate}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9.]/g, "");
                    updateDebt(debt.id, "rate", raw);
                  }}
                />
                <InputField
                  label="Min payment"
                  prefix="$"
                  value={debt.minPayment}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9.]/g, "");
                    updateDebt(debt.id, "minPayment", raw);
                  }}
                />
              </div>
            </div>
          ))}

          {/* Add debt button */}
          <button type="button"
            onClick={addDebt}
            className="inline-flex items-center justify-center gap-2 text-sm font-medium text-[var(--color-text-primary)] border border-dashed border-[var(--color-primary)]/40 rounded-card px-4 py-3 hover:border-[var(--color-primary)]/70 hover:bg-[var(--color-primary)]/5 transition-all duration-200 active:scale-[0.98]"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="transition-transform duration-200 group-hover:rotate-90">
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
          onChange={(v) => {
            const raw = v.replace(/[^0-9.]/g, "");
            setExtraPayment(Number(raw) || 0);
          }}
          helper="Additional amount available each month to put toward debt"
        />
      </Card>

      {/* What-if scenario analysis */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">What-if Analysis</p>
          <button type="button"
            onClick={() => setShowWhatIf(!showWhatIf)}
            className="text-xs text-[var(--color-text-primary)]/70 hover:text-[var(--color-text-primary)] underline transition-colors"
          >
            {showWhatIf ? 'Hide' : 'Show'}
          </button>
        </div>
        {showWhatIf && (
          <div className="space-y-3">
            <InputField
              label="What if extra payment was"
              prefix="$"
              value={whatIfExtra.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9.]/g, "");
                setWhatIfExtra(Number(raw) || 0);
              }}
            />
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-[var(--color-primary)]/5 rounded p-3">
                <p className="text-xs text-[var(--color-text-secondary)]">Current plan</p>
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">{formatYears(avalanche.totalMonths / 12)}</p>
                <p className="text-xs text-[var(--color-text-secondary)]">{formatCurrency(avalanche.totalInterest)} interest</p>
              </div>
              <div className="bg-[var(--color-accent)]/10 rounded p-3">
                <p className="text-xs text-[var(--color-text-secondary)]">With extra payment</p>
                <p className="text-sm font-semibold text-[var(--color-accent)]">{formatYears(whatIfAvalanche.totalMonths / 12)}</p>
                <p className="text-xs text-[var(--color-text-secondary)]">{formatCurrency(whatIfAvalanche.totalInterest)} interest</p>
              </div>
            </div>
            {whatIfAvalanche.totalInterest < avalanche.totalInterest && (
              <p className="text-xs text-[var(--color-accent)] font-medium">
                Increasing extra payment to {formatCurrency(whatIfExtra)}/month saves {formatCurrency(avalanche.totalInterest - whatIfAvalanche.totalInterest)} in interest and clears debt {avalanche.totalMonths - whatIfAvalanche.totalMonths} months sooner.
              </p>
            )}
          </div>
        )}
      </Card>
    </>
  );

  const right = (
    <>
      {/* Side-by-side comparison cards */}
      <div className="grid grid-cols-2 gap-3">
        {/* Snowball card */}
        <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 text-center transition-all duration-200 hover:border-[var(--color-primary)]/30 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 hover:-translate-y-0.5">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
            Snowball
          </p>
          <p className="font-serif text-2xl text-[var(--color-text-primary)] leading-tight mb-1">
            {formatYears(snowballYears)}
          </p>
          <p className="text-xs text-[var(--color-text-secondary)]">
            {payoffDateStr(snowball.payoffDate)}
          </p>
          <div className="border-t border-[var(--color-primary)]/10 mt-3 pt-3">
            <p className="text-xs text-[var(--color-text-secondary)] mb-1">Total interest</p>
            <p className="text-sm font-semibold text-[var(--color-error)] tabular-nums">
              {formatCurrency(snowball.totalInterest)}
            </p>
          </div>
        </div>

        {/* Avalanche card */}
        <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-surface)] p-5 text-center transition-all duration-200 hover:border-[var(--color-accent)]/50 hover:shadow-lg hover:shadow-[var(--color-accent)]/5 hover:-translate-y-0.5">
          <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium mb-2">
            Avalanche
          </p>
          <p className="font-serif text-2xl text-[var(--color-text-primary)] leading-tight mb-1">
            {formatYears(avalancheYears)}
          </p>
          <p className="text-xs text-[var(--color-text-secondary)]">
            {payoffDateStr(avalanche.payoffDate)}
          </p>
          <div className="border-t border-[var(--color-accent)]/20 mt-3 pt-3">
            <p className="text-xs text-[var(--color-text-secondary)] mb-1">Total interest</p>
            <p className="text-sm font-semibold text-[var(--color-accent)] tabular-nums">
              {formatCurrency(avalanche.totalInterest)}
            </p>
          </div>
        </div>
      </div>

      {/* Winner card */}
      {avalancheWins && interestSaved > 0 && (
        <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-5 transition-all duration-200 hover:shadow-lg hover:shadow-[var(--color-accent)]/5">
          <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium mb-2">
            Avalanche Wins
          </p>
          <p className="font-serif text-xl text-[var(--color-text-primary)] leading-tight mb-1">
            {formatCurrency(interestSaved)} saved
          </p>
          {monthsSaved > 0 && (
            <p className="text-sm text-[var(--color-text-secondary)]">
              and {monthsSaved} month{monthsSaved !== 1 ? "s" : ""} faster payoff
            </p>
          )}
          {monthsSaved === 0 && snowballFaster && (
            <p className="text-sm text-[var(--color-text-secondary)]">
              Same time to debt-free, but less interest overall
            </p>
          )}
          {!avalancheWins && snowballFaster && interestSaved === 0 && (
            <p className="text-sm text-[var(--color-text-secondary)]">
              Snowball gets you debt-free faster
            </p>
          )}
          <p className="text-xs text-[var(--color-text-secondary)] mt-2">
            Avalanche targets highest-interest debt first, minimizing total cost.
          </p>
        </div>
      )}

      {avalancheWins && interestSaved === 0 && (
        <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 transition-all duration-200 hover:border-[var(--color-primary)]/30 hover:shadow-md hover:shadow-[var(--color-primary)]/5">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
            Result
          </p>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Both methods yield the same result with these inputs.
          </p>
        </div>
      )}

      {!avalancheWins && (
        <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-5 transition-all duration-200 hover:border-[var(--color-primary)]/30 hover:shadow-md hover:shadow-[var(--color-primary)]/5">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
            Snowball Wins
          </p>
          <p className="font-serif text-xl text-[var(--color-text-primary)] leading-tight">
            Debt-free {snowball.totalMonths - avalanche.totalMonths} month
            {(snowball.totalMonths - avalanche.totalMonths) !== 1 ? "s" : ""} sooner
          </p>
          <p className="text-xs text-[var(--color-text-secondary)] mt-2">
            Rare but possible when similar interest rates produce faster small-balance wins.
          </p>
        </div>
      )}

      {/* Interest comparison table */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 transition-all duration-200 hover:border-[var(--color-primary)]/30 hover:shadow-md hover:shadow-[var(--color-primary)]/5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-4">
          Interest Comparison
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--color-text-secondary)]">Snowball total interest</span>
            <span className="text-sm font-semibold text-[var(--color-error)] tabular-nums">
              {formatCurrency(snowball.totalInterest)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--color-text-secondary)]">Avalanche total interest</span>
            <span className="text-sm font-semibold text-[var(--color-accent)] tabular-nums">
              {formatCurrency(avalanche.totalInterest)}
            </span>
          </div>
          {interestSaved > 0 && (
            <>
              <div className="border-t border-[var(--color-primary)]/10" />
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[var(--color-text-primary)]">
                  {avalancheWins ? "Avalanche saves" : "Snowball saves"}
                </span>
                <span className="text-sm font-bold text-[var(--color-accent)] tabular-nums">
                  {formatCurrency(avalancheWins ? interestSaved : 0)}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Payoff timeline — snowball */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 transition-all duration-200 hover:border-[var(--color-primary)]/30 hover:shadow-md hover:shadow-[var(--color-primary)]/5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">
          Snowball Timeline (first 12 months)
        </p>
        {snowballMonths.length === 0 ? (
          <p className="text-xs text-[var(--color-text-secondary)]">Enter debts to see timeline</p>
        ) : (
          <div className="flex flex-col gap-2">
            {snowballMonths.map((event, idx) => (
              <div
                key={event.month}
                className="flex items-start gap-3 py-1.5 px-2 rounded transition-colors hover:bg-[var(--color-primary)]/5"
              >
                <span className="text-xs text-[var(--color-text-secondary)] tabular-nums min-w-[60px]">
                  Mo. {event.month}
                </span>
                <span className="text-xs font-medium text-[var(--color-text-primary)]">
                  {event.debtName}
                </span>
                {event.paidOff && (
                  <span className="text-xs text-[var(--color-success)] font-medium ml-auto">
                    Paid off
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payoff timeline — avalanche */}
      <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-surface)] p-5 transition-all duration-200 hover:border-[var(--color-accent)]/50 hover:shadow-md hover:shadow-[var(--color-accent)]/5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium mb-3">
          Avalanche Timeline (first 12 months)
        </p>
        {avalancheMonths.length === 0 ? (
          <p className="text-xs text-[var(--color-text-secondary)]">Enter debts to see timeline</p>
        ) : (
          <div className="flex flex-col gap-2">
            {avalancheMonths.map((event, idx) => (
              <div
                key={event.month}
                className="flex items-start gap-3 py-1.5 px-2 rounded transition-colors hover:bg-[var(--color-accent)]/5"
              >
                <span className="text-xs text-[var(--color-text-secondary)] tabular-nums min-w-[60px]">
                  Mo. {event.month}
                </span>
                <span className="text-xs font-medium text-[var(--color-text-primary)]">
                  {event.debtName}
                </span>
                {event.paidOff && (
                  <span className="text-xs text-[var(--color-success)] font-medium ml-auto">
                    Paid off
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );

  const resultsSummary = `Snowball: ${formatYears(snowballYears)} (${formatCurrency(snowball.totalInterest)} interest) | Avalanche: ${formatYears(avalancheYears)} (${formatCurrency(avalanche.totalInterest)} interest) | ${avalancheWins ? "Avalanche" : "Snowball"} saves ${formatCurrency(interestSaved)}`;

  return (
    <>
      <CalculatorActions calculatorName="Debt Snowball vs Avalanche Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
