"use client";

import { useState, useCallback, useMemo } from "react";
import { Card } from "@/components/ui/Card";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent, formatYears, formatNumber } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

interface CompoundInterestState {
  initialInvestment: number;
  monthlyContribution: number;
  annualRate: number;
  compoundingFrequency: "monthly" | "quarterly" | "annually";
  years: number;
  reinvestEarnings: boolean;
}

const INITIAL_STATE: CompoundInterestState = {
  initialInvestment: 10000,
  monthlyContribution: 500,
  annualRate: 7,
  compoundingFrequency: "monthly",
  years: 20,
  reinvestEarnings: true,
};

const compoundingOptions = [
  { value: "monthly", label: "Monthly (12x/year)" },
  { value: "quarterly", label: "Quarterly (4x/year)" },
  { value: "annually", label: "Annually (1x/year)" },
];

export function CompoundInterestCalculator() {
  const [inputs, setInputs] = useState<CompoundInterestState>(INITIAL_STATE);

  const update = useCallback(<K extends keyof CompoundInterestState>(
    key: K,
    value: CompoundInterestState[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  // Calculate compound interest with contributions
  const results = useMemo(() => {
    const { initialInvestment, monthlyContribution, annualRate, compoundingFrequency, years, reinvestEarnings } = inputs;
    const n = compoundingFrequency === "monthly" ? 12 : compoundingFrequency === "quarterly" ? 4 : 1;
    const r = annualRate / 100;
    const periodicRate = r / n;

    let balance = initialInvestment;
    let totalContributed = initialInvestment;
    let totalInterest = 0;

    // Monthly breakdown for accurate contribution timing
    const monthlyRate = r / 12;
    const monthlyBalances: number[] = [balance];
    const contributionBalances: number[] = [initialInvestment];
    const interestBalances: number[] = [0];

    for (let month = 1; month <= years * 12; month++) {
      const monthInterest = balance * monthlyRate;
      balance += monthInterest;
      totalInterest += monthInterest;

      if (monthlyContribution > 0) {
        balance += monthlyContribution;
        totalContributed += monthlyContribution;
      }

      // Record yearly snapshots
      if (month % 12 === 0) {
        monthlyBalances.push(balance);
        contributionBalances.push(totalContributed);
        interestBalances.push(totalInterest);
      }
    }

    const earnedAmount = reinvestEarnings ? balance : balance - initialInvestment - monthlyContribution * years * 12;
    const finalBalance = balance;
    const effectiveEarnings = finalBalance - totalContributed;

    return {
      finalBalance,
      totalContributed,
      totalInterest: effectiveEarnings,
      initialBalance: initialInvestment,
      percentGrowth: ((finalBalance - totalContributed) / totalContributed) * 100,
      monthlyBalances,
      contributionBalances,
      interestBalances,
      yearlyBreakdown: monthlyBalances.slice(1).map((bal, i) => ({
        year: i + 1,
        balance: bal,
        contributed: contributionBalances[i + 1],
        interest: interestBalances[i + 1],
      })),
    };
  }, [inputs]);

  const shareUrl = buildShareUrl("/tools/compound-interest", {
    initialInvestment: inputs.initialInvestment,
    monthlyContribution: inputs.monthlyContribution,
    annualRate: inputs.annualRate,
    compoundingFrequency: inputs.compoundingFrequency,
    years: inputs.years,
    reinvestEarnings: inputs.reinvestEarnings,
  });

  const handleCopyShare = useCallback(async () => {
    await copyToClipboard(
      `My compound interest: ${formatCurrency(inputs.initialInvestment)} growing to ${formatCurrency(results.finalBalance)} in ${inputs.years} years (via GrindStack)`
    );
  }, [inputs.initialInvestment, inputs.years, results.finalBalance]);

  const handleCopyResult = useCallback(async () => {
    await copyToClipboard(
      `Compound Interest Result: ${formatCurrency(results.finalBalance)} — ${formatCurrency(results.totalContributed)} contributed, ${formatCurrency(results.totalInterest)} earned (via GrindStack)`
    );
  }, [results]);

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-emerald)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-success)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-emerald)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M3 3v18h18" />
            <path d="M18 9l-5 5-4-4-3 3" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Savings</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Compound Interest Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">See how your money grows over time with compound interest</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <>
      <Card className="space-y-6">
        <InputField
          label="Initial investment"
          prefix="$"
          value={inputs.initialInvestment.toString()}
          onChange={(v) => {
            const raw = v.replace(/[^0-9.]/g, "");
            update("initialInvestment", Number(raw) || 0);
          }}
          helper="Starting amount you have to invest"
        />

        <SliderInput
          label="Monthly contribution"
          value={inputs.monthlyContribution}
          onChange={(v) => update("monthlyContribution", v)}
          min={0}
          max={5000}
          step={50}
          formatValue={(v) => formatCurrency(v)}
          helper="Amount added each month"
        />

        <SliderInput
          label="Annual interest rate"
          value={inputs.annualRate}
          onChange={(v) => update("annualRate", v)}
          min={0}
          max={20}
          step={0.1}
          formatValue={(v) => `${v.toFixed(1)}%`}
          helper="Expected average annual return"
        />

        <SelectField
          label="Compounding frequency"
          value={inputs.compoundingFrequency}
          onChange={(v) => update("compoundingFrequency", (v.target as HTMLSelectElement).value as CompoundInterestState["compoundingFrequency"])}
          options={compoundingOptions}
          helper="How often interest is calculated and added"
        />

        <SliderInput
          label="Time period"
          value={inputs.years}
          onChange={(v) => update("years", v)}
          min={1}
          max={50}
          step={1}
          formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
        />

        <div className="flex items-center justify-between gap-4 p-4 rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)]">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium text-[var(--color-text-primary)]">Reinvest earnings</span>
            <span className="text-xs text-[var(--color-text-secondary)]">Keep interest in the account to compound</span>
          </div>
          <button type="button"
            role="switch"
            aria-checked={inputs.reinvestEarnings}
            onClick={() => update("reinvestEarnings", !inputs.reinvestEarnings)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              inputs.reinvestEarnings ? "bg-[var(--color-primary)]" : "bg-[var(--color-primary)]/20"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-[var(--color-surface)] transition-transform shadow-sm ${
                inputs.reinvestEarnings ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="pt-2">
          <button type="button"
            onClick={handleCopyShare}
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)] border border-[var(--color-primary)]/30 rounded-full px-4 py-2 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/5 transition-all duration-200"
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
            <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">
              Shares all {Object.keys(inputs).length} inputs via URL
            </p>
          )}
        </div>
      </Card>
    </>
  );

  const right = (
    <>
      <ResultCard
        label="Final Balance"
        value={formatCurrency(results.finalBalance)}
        sublabel="Total after compound growth"
        variant="primary"
        onClick={handleCopyResult}
      />

      <Card className="flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Growth Breakdown
        </p>

        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Your contributions</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatCurrency(results.totalContributed)}
          </span>
        </div>

        <div className="border-t border-[var(--color-primary)]/10" />

        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Interest earned</span>
          <span className="text-sm font-semibold text-[var(--color-accent)] tabular-nums">
            {formatCurrency(results.totalInterest)}
          </span>
        </div>

        <div className="border-t border-[var(--color-primary)]/10" />

        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Total growth</span>
          <span className="text-sm font-semibold text-[var(--color-accent)] tabular-nums">
            {formatPercent(results.percentGrowth / 100, 1)}
          </span>
        </div>

        <div className="border-t border-[var(--color-primary)]/10" />

        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Interest from reinvesting</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatPercent(results.totalInterest / results.finalBalance, 1)} of balance
          </span>
        </div>
      </Card>

      <Card className="border-l-4 border-l-accent bg-[var(--color-accent)]/5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium mb-2">
          Compounding Power
        </p>
        <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
          With {inputs.compoundingFrequency} compounding and {inputs.reinvestEarnings ? "reinvested" : "withdrawn"} earnings,
          your money doubles approximately every{" "}
          <span className="font-semibold text-[var(--color-text-primary)]">
            {Math.round(72 / inputs.annualRate)} years
          </span>
          {inputs.annualRate === 0 && " (enter an interest rate to see)"}
        </p>
      </Card>
    </>
  );

  const resultsSummary = `Final Balance: ${formatCurrency(results.finalBalance)}, Total Contributed: ${formatCurrency(results.totalContributed)}, Interest Earned: ${formatCurrency(results.totalInterest)}`;

  return (
    <>
      <CalculatorActions calculatorName="Compound Interest Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}