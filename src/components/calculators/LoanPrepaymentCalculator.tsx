"use client";

import { useState, useCallback, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatCurrency, formatYears, formatPercent } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

interface LoanState {
  originalAmount: number;
  interestRate: number;
  currentBalance: number;
  monthlyPayment: number;
  extraPayment: number;
}

const INITIAL_STATE: LoanState = {
  originalAmount: 300000,
  interestRate: 6.5,
  currentBalance: 280000,
  monthlyPayment: 1900,
  extraPayment: 200,
};

const EXTRA_PRESETS = [100, 200, 500, 1000];

function amortizationPayment(principal: number, annualRate: number, termMonths: number): number {
  if (annualRate === 0) return principal / termMonths;
  const monthlyRate = annualRate / 100 / 12;
  return (
    (principal * monthlyRate * Math.pow(1 + monthlyRate, termMonths)) /
    (Math.pow(1 + monthlyRate, termMonths) - 1)
  );
}

export function LoanPrepaymentCalculator() {
  const [inputs, setInputs] = useState<LoanState>(INITIAL_STATE);

  const update = useCallback(<K extends keyof LoanState>(
    key: K,
    value: LoanState[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  // Monthly rate
  const monthlyRate = inputs.interestRate / 100 / 12;

  // ── Standard amortization (no extra payments) ──────────────────────
  // Find the number of payments on the original schedule
  const standardSchedule = useMemo(() => {
    if (inputs.interestRate === 0) {
      return {
        months: Math.ceil(inputs.currentBalance / inputs.monthlyPayment),
        totalInterest: 0,
        totalPaid: inputs.currentBalance,
      };
    }
    const r = monthlyRate;
    const P = inputs.currentBalance;
    const M = inputs.monthlyPayment;

    // Solve for n: M = P*r*(1+r)^n / ((1+r)^n - 1)
    // => M/P/r = (1+r)^n / ((1+r)^n - 1)
    // => M/P/r - 1 = 1/((1+r)^n - 1)
    // => (M/P/r - 1)^-1 = (1+r)^n - 1
    // => (M/P/r - 1)^-1 + 1 = (1+r)^n
    // => n = log((M/P/r - 1)^-1 + 1) / log(1+r)

    // But we simulate month-by-month for accuracy
    let balance = P;
    let totalInterest = 0;
    let months = 0;
    while (balance > 0.01 && months < 600) {
      months++;
      const interest = balance * r;
      totalInterest += interest;
      balance += interest;
      const payment = Math.min(balance, M);
      balance -= payment;
    }
    return {
      months,
      totalInterest,
      totalPaid: P + totalInterest,
    };
  }, [inputs.currentBalance, inputs.monthlyPayment, monthlyRate, inputs.interestRate]);

  // ── With extra payment ───────────────────────────────────────────────
  const withExtraSchedule = useMemo(() => {
    if (inputs.interestRate === 0) {
      const payment = inputs.monthlyPayment + inputs.extraPayment;
      const months = Math.ceil(inputs.currentBalance / payment);
      return {
        months,
        totalInterest: 0,
        totalPaid: inputs.currentBalance,
        principalPaid: inputs.currentBalance,
        interestPaid: 0,
        monthsSaved: standardSchedule.months - months,
        interestSaved: 0,
      };
    }
    const r = monthlyRate;
    let balance = inputs.currentBalance;
    let totalInterest = 0;
    let principalPaid = 0;
    let months = 0;
    const totalPayment = inputs.monthlyPayment + inputs.extraPayment;

    while (balance > 0.01 && months < 600) {
      months++;
      const interest = balance * r;
      totalInterest += interest;
      balance += interest;
      const actualPayment = Math.min(balance, totalPayment);
      const principalPortion = actualPayment - interest;
      principalPaid += Math.max(0, principalPortion);
      balance -= actualPayment;
    }

    return {
      months,
      totalInterest,
      totalPaid: inputs.currentBalance + totalInterest,
      principalPaid,
      interestPaid: totalInterest,
      monthsSaved: standardSchedule.months - months,
      interestSaved: standardSchedule.totalInterest - totalInterest,
    };
  }, [inputs.currentBalance, inputs.monthlyPayment, inputs.extraPayment, monthlyRate, inputs.interestRate, standardSchedule]);

  const newPayoffDate = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + withExtraSchedule.months);
    return d;
  }, [withExtraSchedule.months]);

  const payoffDateStr = newPayoffDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  // ── Amortization shift: what % of first extra payment goes to principal? ──
  // We simulate just the first extra payment month to show the split
  const amortizationShift = useMemo(() => {
    if (inputs.interestRate === 0) {
      return { principalPercent: 100, interestPercent: 0 };
    }
    // In month 1, how much of the extra $ goes to principal vs interest?
    const firstMonthInterest = inputs.currentBalance * monthlyRate;
    const basePayment = inputs.monthlyPayment;
    const extra = inputs.extraPayment;

    // Base payment covers interest first
    const interestCoveredByBase = Math.min(firstMonthInterest, basePayment);
    const interestLeftover = Math.max(0, firstMonthInterest - basePayment);

    // Extra covers leftover interest + principal
    const extraToInterest = Math.min(extra, interestLeftover);
    const extraToPrincipal = extra - extraToInterest;

    const totalPaidInMonth = basePayment + extra;
    const principalInTotal = totalPaidInMonth - firstMonthInterest;

    if (principalInTotal <= 0) {
      return { principalPercent: 0, interestPercent: 100 };
    }

    return {
      principalPercent: Math.round((principalInTotal / totalPaidInMonth) * 100),
      interestPercent: Math.round((firstMonthInterest / totalPaidInMonth) * 100),
    };
  }, [inputs.currentBalance, inputs.monthlyPayment, inputs.extraPayment, monthlyRate, inputs.interestRate]);

  // ── Invest vs pay off comparison ─────────────────────────────────────
  const investVsPayoff = useMemo(() => {
    const extraMonthly = inputs.extraPayment;
    const monthsSaved = withExtraSchedule.monthsSaved;
    const interestSaved = withExtraSchedule.interestSaved;

    // If you invested the extra monthly at 7% for N months (remaining payoff period)
    // vs the interest you'd save by paying off early
    // Simple comparison: invest the extra monthly at 7% for the months saved
    const monthlyRateInv = 0.07 / 12;
    const investMonths = Math.max(0, monthsSaved);
    // Future value of a series
    const investedValue =
      extraMonthly * ((Math.pow(1 + monthlyRateInv, investMonths) - 1) / monthlyRateInv);

    // Compare: investedValue vs interestSaved
    return {
      investedValue,
      interestSaved,
      investWins: investedValue > interestSaved,
    };
  }, [inputs.extraPayment, withExtraSchedule]);

  const shareUrl = buildShareUrl("/tools/loan-prepayment", {
    originalAmount: inputs.originalAmount,
    interestRate: inputs.interestRate,
    currentBalance: inputs.currentBalance,
    monthlyPayment: inputs.monthlyPayment,
    extraPayment: inputs.extraPayment,
  });

  const handleCopyShare = useCallback(async () => {
    await copyToClipboard(
      `Loan prepayment: save ${withExtraSchedule.monthsSaved} months and ${formatCurrency(withExtraSchedule.interestSaved)} in interest (via GrindStack)`
    );
  }, [withExtraSchedule]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
      {/* ── LEFT: Input panel ─────────────────────────────────────── */}
      <div className="flex flex-col gap-7">
        {/* Loan amount */}
        <InputField
          label="Original loan amount"
          prefix="$"
          value={inputs.originalAmount.toString()}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^0-9.]/g, "");
            update("originalAmount", Number(raw) || 0);
          }}
        />

        {/* Interest rate slider */}
        <SliderInput
          label="Interest rate"
          value={inputs.interestRate}
          onChange={(v) => update("interestRate", v)}
          min={0}
          max={15}
          step={0.1}
          formatValue={(v) => `${v.toFixed(1)}%`}
        />

        {/* Current balance */}
        <InputField
          label="Current balance"
          prefix="$"
          value={inputs.currentBalance.toString()}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^0-9.]/g, "");
            update("currentBalance", Number(raw) || 0);
          }}
          helper="What you still owe on the loan"
        />

        {/* Monthly payment */}
        <InputField
          label="Monthly payment"
          prefix="$"
          value={inputs.monthlyPayment.toString()}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^0-9.]/g, "");
            update("monthlyPayment", Number(raw) || 0);
          }}
          helper="Your regular monthly payment"
        />

        {/* Extra payment slider */}
        <SliderInput
          label="Extra monthly payment"
          value={inputs.extraPayment}
          onChange={(v) => update("extraPayment", v)}
          min={0}
          max={2000}
          step={50}
          formatValue={(v) => formatCurrency(v)}
          helper="Additional amount above your regular payment"
        />

        {/* Quick preset buttons */}
        <div>
          <p className="text-xs font-medium text-secondary mb-2">Quick amounts</p>
          <div className="flex flex-wrap gap-2">
            {EXTRA_PRESETS.map((preset) => (
              <button
                key={preset}
                onClick={() => update("extraPayment", preset)}
                className={`inline-flex items-center justify-center rounded-full px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
                  inputs.extraPayment === preset
                    ? "bg-primary text-white"
                    : "border border-primary/30 text-primary hover:bg-primary/5"
                }`}
              >
                {formatCurrency(preset)}
              </button>
            ))}
          </div>
        </div>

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
              Shares all inputs via URL
            </p>
          )}
        </div>
      </div>

      {/* ── RIGHT: Results panel ───────────────────────────────────── */}
      <div className="lg:sticky lg:top-8 flex flex-col gap-4">
        {/* Months saved — primary */}
        <ResultCard
          label="Months Saved"
          value={withExtraSchedule.monthsSaved.toString()}
          sublabel={`New payoff in ${formatYears(withExtraSchedule.months / 12)}`}
          variant="primary"
        />

        {/* Interest saved — primary */}
        <ResultCard
          label="Interest Saved"
          value={formatCurrency(withExtraSchedule.interestSaved)}
          sublabel="vs. standard amortization"
          variant="primary"
        />

        {/* New payoff date — neutral */}
        <ResultCard
          label="Debt-Free By"
          value={payoffDateStr}
          sublabel={`${withExtraSchedule.months} monthly payments remaining`}
          variant="neutral"
        />

        {/* Amortization shift */}
        <div className="rounded-card border border-accent/30 bg-accent/5 p-5">
          <p className="text-xs uppercase tracking-wider text-accent font-medium mb-2">
            Extra Payment Breakdown
          </p>
          <p className="text-sm text-secondary mb-3">
            Of your extra payment, how much hits principal vs interest?
          </p>
          <div className="flex items-center gap-3">
            {/* Principal bar */}
            <div className="flex-1 flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-secondary">Principal</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {amortizationShift.principalPercent}%
                </span>
              </div>
              <div className="h-2 bg-primary/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-300"
                  style={{ width: `${amortizationShift.principalPercent}%` }}
                />
              </div>
            </div>
            {/* Interest bar */}
            <div className="flex-1 flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-secondary">Interest</span>
                <span className="text-sm font-semibold text-warning tabular-nums">
                  {amortizationShift.interestPercent}%
                </span>
              </div>
              <div className="h-2 bg-warning/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-warning rounded-full transition-all duration-300"
                  style={{ width: `${amortizationShift.interestPercent}%` }}
                />
              </div>
            </div>
          </div>
          <p className="text-xs text-secondary mt-3">
            Early payments are mostly interest. Extra payments jump straight to principal.
          </p>
        </div>

        {/* Invest vs pay off */}
        <div className="rounded-card border border-primary/20 bg-surface p-5">
          <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">
            Pay Off vs Invest
          </p>
          <p className="text-sm text-secondary mb-3">
            If you invested your extra payment instead at 7% return...
          </p>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-secondary">Invested value after {investVsPayoff.investedValue > 0 ? withExtraSchedule.monthsSaved : 0} mo.</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatCurrency(investVsPayoff.investedValue)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-secondary">Interest saved by paying off</span>
              <span className="text-sm font-semibold text-accent tabular-nums">
                {formatCurrency(investVsPayoff.interestSaved)}
              </span>
            </div>
          </div>
          <div className="border-t border-primary/10 mt-3 pt-3">
            <p className="text-xs text-secondary leading-relaxed">
              {investVsPayoff.investWins ? (
                <>
                  <span className="text-primary font-medium">
                    Investing slightly outperforms
                  </span>{" "}
                  paying off early at a 7% return assumption. This assumes consistent market
                  returns — actual results vary. Debt payoff is a guaranteed return equal to
                  your loan rate.
                </>
              ) : (
                <>
                  <span className="text-accent font-medium">
                    Paying off early wins
                  </span>{" "}
                  — your loan rate ({inputs.interestRate}%) likely exceeds typical investing
                  returns, making prepayment the better guaranteed move.
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
