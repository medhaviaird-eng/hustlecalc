"use client";

import { useState, useCallback } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent, formatNumber, formatYears } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";
import { validateCurrency, validatePercentage, validatePositiveNumber } from "@/lib/validation";

type WindfallAction =
  | "invest_all"
  | "pay_off_debt"
  | "split"
  | "keep_cash";

const VALID_ACTIONS: WindfallAction[] = ["invest_all", "pay_off_debt", "split", "keep_cash"];

function validateAction(action: string | null): WindfallAction | undefined {
  if (!action) return undefined;
  return VALID_ACTIONS.includes(action as WindfallAction) ? (action as WindfallAction) : undefined;
}

interface WindfallInputs {
  windfallAmount: number;
  currentSavings: number;
  annualIncome: number;
  annualExpenses: number;
  yearsToRetirement: number;
  annualReturn: number;
  action: WindfallAction;
}

const DEFAULTS: WindfallInputs = {
  windfallAmount: 50000,
  currentSavings: 80000,
  annualIncome: 75000,
  annualExpenses: 45000,
  yearsToRetirement: 20,
  annualReturn: 7,
  action: "invest_all",
};

function parseFromSearchParams(): Partial<WindfallInputs> {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  return {
    windfallAmount: params.has("windfallAmount")
      ? validateCurrency(Number(params.get("windfallAmount")))
      : undefined,
    currentSavings: params.has("currentSavings")
      ? validateCurrency(Number(params.get("currentSavings")))
      : undefined,
    annualIncome: params.has("annualIncome")
      ? validateCurrency(Number(params.get("annualIncome")))
      : undefined,
    annualExpenses: params.has("annualExpenses")
      ? validateCurrency(Number(params.get("annualExpenses")))
      : undefined,
    yearsToRetirement: params.has("yearsToRetirement")
      ? validatePositiveNumber(Number(params.get("yearsToRetirement")))
      : undefined,
    annualReturn: params.has("annualReturn")
      ? validatePercentage(Number(params.get("annualReturn")))
      : undefined,
    action: validateAction(params.get("action")),
  };
}

function calcYearsToFI(
  fiNumber: number,
  startingBalance: number,
  annualSavings: number,
  annualReturnRate: number,
  maxYears = 100
): number {
  if (startingBalance >= fiNumber) return 0;
  let balance = startingBalance;
  for (let n = 1; n <= maxYears; n++) {
    balance = balance * (1 + annualReturnRate) + annualSavings;
    if (balance >= fiNumber) return n;
  }
  return -1;
}

function calcBalanceAtYear(
  startingBalance: number,
  annualSavings: number,
  annualReturnRate: number,
  years: number
): number {
  let b = startingBalance;
  for (let i = 0; i < years; i++) {
    b = b * (1 + annualReturnRate) + annualSavings;
  }
  return b;
}

/** Compute FI scenarios for all 4 windfall actions. */
function computeScenarios(inputs: WindfallInputs) {
  const { windfallAmount, currentSavings, annualIncome, annualExpenses, annualReturn } =
    inputs;
  const annualReturnRate = annualReturn / 100;
  const annualSavings = Math.max(0, annualIncome - annualExpenses);
  // Guard against zero/negative expenses — FI number would be meaningless
  const fiNumber = annualExpenses > 0 ? annualExpenses * 25 : 0;

  // --- No windfall ---
  const yearsWithout = calcYearsToFI(fiNumber, currentSavings, annualSavings, annualReturnRate);

  // --- Scenario: Invest all ---
  const investAllStart = currentSavings + windfallAmount;
  const yearsInvestAll = calcYearsToFI(fiNumber, investAllStart, annualSavings, annualReturnRate);
  const balanceAtRetireInvestAll = calcBalanceAtYear(
    investAllStart,
    annualSavings,
    annualReturnRate,
    inputs.yearsToRetirement
  );

  // --- Scenario: Pay off debt first (40% of windfall goes to debt, rest invested) ---
  const debtPayment = windfallAmount * 0.4;
  const investAfterDebt = windfallAmount - debtPayment;
  const investStartDebt = currentSavings + investAfterDebt;
  const yearsPayDebt = calcYearsToFI(fiNumber, investStartDebt, annualSavings, annualReturnRate);
  const balanceAtRetireDebt = calcBalanceAtYear(
    investStartDebt,
    annualSavings,
    annualReturnRate,
    inputs.yearsToRetirement
  );

  // --- Scenario: Split 50/50 ---
  const splitInvested = windfallAmount * 0.5;
  const splitStart = currentSavings + splitInvested;
  const yearsSplit = calcYearsToFI(fiNumber, splitStart, annualSavings, annualReturnRate);
  const balanceAtRetireSplit = calcBalanceAtYear(
    splitStart,
    annualSavings,
    annualReturnRate,
    inputs.yearsToRetirement
  );

  // --- Scenario: Keep as cash (lower return: 4% vs 7%) ---
  const cashReturnRate = 0.04;
  const yearsCash = calcYearsToFI(fiNumber, investAllStart, annualSavings, cashReturnRate);
  const balanceAtRetireCash = calcBalanceAtYear(
    investAllStart,
    annualSavings,
    cashReturnRate,
    inputs.yearsToRetirement
  );

  return {
    fiNumber,
    annualSavings,
    yearsWithout,
    yearsInvestAll,
    yearsPayDebt,
    yearsSplit,
    yearsCash,
    balanceAtRetireInvestAll,
    balanceAtRetireDebt,
    balanceAtRetireSplit,
    balanceAtRetireCash,
    investAllStart,
  };
}

const ACTION_OPTIONS = [
  { value: "invest_all", label: "Invest all" },
  { value: "pay_off_debt", label: "Pay off debt first" },
  { value: "split", label: "Split 50/50" },
  { value: "keep_cash", label: "Keep as cash emergency fund" },
];

export function WindfallImpactCalculator() {
  const [inputs, setInputs] = useState<WindfallInputs>(() => ({
    ...DEFAULTS,
    ...parseFromSearchParams(),
  }));
  const [shareCopied, setShareCopied] = useState(false);

  const set = useCallback(
    <K extends keyof WindfallInputs>(key: K, value: WindfallInputs[K]) => {
      setInputs((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const scenarios = computeScenarios(inputs);

  function yearsSavedForAction(action: WindfallAction): number {
    let yearsWith: number;
    switch (action) {
      case "invest_all": yearsWith = scenarios.yearsInvestAll; break;
      case "pay_off_debt": yearsWith = scenarios.yearsPayDebt; break;
      case "split": yearsWith = scenarios.yearsSplit; break;
      case "keep_cash": yearsWith = scenarios.yearsCash; break;
    }
    if (scenarios.yearsWithout < 0 || yearsWith < 0) return 0;
    return Math.max(0, scenarios.yearsWithout - yearsWith);
  }

  const primaryYearsSaved = yearsSavedForAction(inputs.action);
  const totalMonthsSaved = Math.round(primaryYearsSaved * 12);
  const savedYearsDisplay = Math.floor(totalMonthsSaved / 12);
  const savedMonthsDisplay = totalMonthsSaved % 12;

  const scenarioOptions = [
    { action: "invest_all" as WindfallAction, label: "Invest all", years: scenarios.yearsInvestAll },
    { action: "pay_off_debt" as WindfallAction, label: "Pay off debt first", years: scenarios.yearsPayDebt },
    { action: "split" as WindfallAction, label: "Split 50/50", years: scenarios.yearsSplit },
    { action: "keep_cash" as WindfallAction, label: "Keep as cash", years: scenarios.yearsCash },
  ];

  const allYears = scenarioOptions.map((o) => o.years).filter((y) => y > 0);
  const bestYears = allYears.length > 0 ? Math.min(...allYears) : -1;

  async function handleShare() {
    const url = buildShareUrl("/tools/windfall-impact", inputs);
    await copyToClipboard(url);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  }

  const getBalanceAtRetire = (action: WindfallAction): number => {
    switch (action) {
      case "invest_all": return scenarios.balanceAtRetireInvestAll;
      case "pay_off_debt": return scenarios.balanceAtRetireDebt;
      case "split": return scenarios.balanceAtRetireSplit;
      case "keep_cash": return scenarios.balanceAtRetireCash;
    }
  };

  const getInvestedAmount = (action: WindfallAction): number => {
    switch (action) {
      case "invest_all": return inputs.windfallAmount;
      case "pay_off_debt": return inputs.windfallAmount * 0.6;
      case "split": return inputs.windfallAmount * 0.5;
      case "keep_cash": return inputs.windfallAmount;
    }
  };

  const yearsWithAction: Record<WindfallAction, number> = {
    invest_all: scenarios.yearsInvestAll,
    pay_off_debt: scenarios.yearsPayDebt,
    split: scenarios.yearsSplit,
    keep_cash: scenarios.yearsCash,
  };
  const yearsWith = yearsWithAction[inputs.action];

  const resultsSummary = savedYearsDisplay > 0
    ? `Saves ${savedYearsDisplay} year${savedYearsDisplay === 1 ? "" : "s"} to FI`
    : savedMonthsDisplay > 0
    ? `Saves ${savedMonthsDisplay} month${savedMonthsDisplay === 1 ? "" : "s"} to FI`
    : "Already FI";

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-emerald)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-success)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-emerald)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20 text-white">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Wealth</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Windfall Impact Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">See how a lump sum affects your financial future</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-2 mb-2">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-[var(--color-text-primary)] flex-shrink-0">
          <path d="M10 2a8 8 0 100 16 8 8 0 000-16z" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M10 6v4l2.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
        <h3 className="font-serif text-xl text-[var(--color-text-primary)]">Your Windfall Details</h3>
      </div>

      <InputField
        label="One-time windfall amount"
        prefix="$"
        value={inputs.windfallAmount}
        onChange={(v) => set("windfallAmount", Number(v.replace(/[^0-9.]/g, "")) || 0)}
        helper="Inheritance, bonus, sale proceeds, lottery — any one-time cash"
      />
      <InputField
        label="Current savings / investments"
        prefix="$"
        value={inputs.currentSavings}
        onChange={(v) => set("currentSavings", Number(v.replace(/[^0-9.]/g, "")) || 0)}
      />
      <InputField
        label="Annual income"
        prefix="$"
        value={inputs.annualIncome}
        onChange={(v) => set("annualIncome", Number(v.replace(/[^0-9.]/g, "")) || 0)}
      />
      <InputField
        label="Annual expenses"
        prefix="$"
        value={inputs.annualExpenses}
        onChange={(v) => set("annualExpenses", Number(v.replace(/[^0-9.]/g, "")) || 0)}
        helper={`Annual savings: ${formatCurrency(scenarios.annualSavings)}`}
      />
      <InputField
        label="Years until retirement (target)"
        suffix="years"
        value={inputs.yearsToRetirement}
        onChange={(v) => set("yearsToRetirement", Number(v.replace(/[^0-9.]/g, "")) || 0)}
        helper={`FI Number: ${formatCurrency(scenarios.fiNumber)} (${formatCurrency(inputs.annualExpenses)}/yr × 25)`}
      />
      <SliderInput
        label="Expected investment return"
        value={inputs.annualReturn}
        onChange={(v) => set("annualReturn", v)}
        min={4}
        max={10}
        step={0.5}
        formatValue={(v) => `${v}%`}
        helper="S&P 500 historical nominal ~10%, inflation-adjusted ~7%"
      />
      <SelectField
        label="What will you do with the windfall?"
        options={ACTION_OPTIONS}
        value={inputs.action}
        onChange={(e) => set("action", e.target.value as WindfallAction)}
      />
    </div>
  );

  const right = (
    <div className="flex flex-col gap-4">
      <div className="animate-fade-in-up rounded-2xl border-2 border-[var(--color-accent)]/40 bg-gradient-to-br from-[var(--color-accent)]/8 to-[var(--color-accent)]/3 p-6 text-center hover:shadow-xl hover:scale-[1.02] hover:border-[var(--color-accent)]/60 transition-all duration-200">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] mb-3">
          Time Saved to Financial Independence
        </p>
        <p className="font-serif text-5xl text-[var(--color-text-primary)] leading-tight mb-3">
          {savedYearsDisplay > 0 ? (
            <>{savedYearsDisplay} {savedYearsDisplay === 1 ? "year" : "years"}</>
          ) : (
            <>
              {savedMonthsDisplay > 0 ? (
                <>{savedMonthsDisplay} {savedMonthsDisplay === 1 ? "month" : "months"}</>
              ) : (
                <span className="text-3xl">Already FI</span>
              )}
            </>
          )}
        </p>
        <p className="text-sm text-[var(--color-text-secondary)] mb-4">
          {savedYearsDisplay > 0 || savedMonthsDisplay > 0
            ? "earlier than without the windfall"
            : "You'd reach FI now with this windfall"}
        </p>
        <button type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)] border border-[var(--color-primary)]/30 rounded-full px-5 py-2.5 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/10 hover:shadow-md active:scale-95 transition-all duration-200"
        >
          {shareCopied ? (
            <>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M10 4L6 8M6 8L10 12M6 8H2a1 1 0 01-1-1V3a1 1 0 011-1h9a1 1 0 011 1v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Share results
            </>
          )}
        </button>
      </div>

      <ResultCard
        label="Your FI Number"
        value={formatCurrency(scenarios.fiNumber)}
        sublabel={`Based on ${formatCurrency(inputs.annualExpenses)}/yr × 25 (4% rule)`}
        variant="neutral"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="animate-fade-in-up rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 hover:shadow-lg hover:scale-[1.02] hover:border-[var(--color-primary)]/30 transition-all duration-200">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)] mb-2">Without Windfall</p>
          <p className="font-serif text-3xl text-[var(--color-text-secondary)] leading-tight mb-1">
            {scenarios.yearsWithout < 0
              ? "Check inputs"
              : scenarios.yearsWithout === 0
              ? "Already FI"
              : `${scenarios.yearsWithout} years`}
          </p>
          <p className="text-sm text-[var(--color-text-secondary)]">to reach {formatCurrency(scenarios.fiNumber)}</p>
        </div>

        <div className="animate-fade-in-up rounded-2xl border-2 border-[var(--color-accent)]/40 bg-gradient-to-br from-[var(--color-accent)]/8 to-[var(--color-accent)]/3 p-5 hover:shadow-xl hover:scale-[1.02] hover:border-[var(--color-accent)]/60 transition-all duration-200">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] mb-2">
            With {formatCurrency(inputs.windfallAmount)}
          </p>
          <p className="font-serif text-3xl text-[var(--color-text-primary)] leading-tight mb-1">
            {yearsWith < 0
              ? "Check inputs"
              : yearsWith === 0
              ? "Already FI"
              : `${yearsWith} years`}
          </p>
          <p className="text-sm text-[var(--color-text-secondary)]">
            using "{ACTION_OPTIONS.find((o) => o.value === inputs.action)?.label}"
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      <CalculatorActions calculatorName="Windfall Impact Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />

      {/* Section divider with gradient line */}
      <div className="relative flex items-center gap-4 py-2">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-accent)]/20 to-transparent" />
        <div className="w-2 h-2 rounded-full bg-[var(--color-accent)]/40" />
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-accent)]/20 to-transparent" />
      </div>

      {/* -- Scenario comparison table -- */}
      <div className="animate-fade-in-up rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-6 hover:shadow-lg hover:border-[var(--color-primary)]/30 transition-all duration-200">
        <div className="flex items-center gap-2 mb-4">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-[var(--color-text-primary)] flex-shrink-0">
            <path d="M3 14v-7l4-2 4 2 4-2v7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="17" cy="6" r="2" fill="currentColor"/>
          </svg>
          <h3 className="font-serif text-xl text-[var(--color-text-primary)]">Scenario Comparison</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-primary)]/10">
                <th className="text-left py-3 pr-4 font-medium text-[var(--color-text-primary)]">Strategy</th>
                <th className="text-center py-3 px-4 font-medium text-[var(--color-text-primary)]">Years to FI</th>
                <th className="text-right py-3 pl-4 font-medium text-[var(--color-text-primary)]">
                  Portfolio at Year {inputs.yearsToRetirement}
                </th>
              </tr>
            </thead>
            <tbody>
              {scenarioOptions.map((opt) => {
                const isBest = opt.years === bestYears && bestYears > 0;
                const isSelected = opt.action === inputs.action;
                const balance = getBalanceAtRetire(opt.action);
                return (
                  <tr
                    key={opt.action}
                    className={`border-b border-[var(--color-primary)]/5 transition-colors hover:bg-[var(--color-primary)]/5 ${isSelected ? "bg-[var(--color-primary)]/5" : ""}`}
                  >
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2">
                        {isSelected && (
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-label="Selected" className="text-[var(--color-accent)] flex-shrink-0">
                            <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                        <span className={isSelected ? "font-semibold text-[var(--color-text-primary)]" : "text-[var(--color-text-primary)]"}>
                          {opt.label}
                        </span>
                        {isBest && (
                          <span className="text-xs bg-[var(--color-accent)]/20 text-[var(--color-accent)] px-2 py-0.5 rounded-full font-medium">
                            Best
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={isBest ? "font-semibold text-[var(--color-accent)]" : "text-[var(--color-text-primary)]"}>
                        {opt.years < 0 ? "Adjust inputs" : opt.years === 0 ? "Already FI" : `${opt.years} yrs`}
                      </span>
                    </td>
                    <td className="py-3.5 pl-4 text-right font-medium text-[var(--color-text-primary)] tabular-nums">
                      {opt.years < 0 ? "—" : formatCurrency(balance)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] mt-3">
          * Portfolio value shown at year {inputs.yearsToRetirement} with annual contributions of{" "}
          {formatCurrency(scenarios.annualSavings)}/yr.
        </p>
      </div>

      {/* -- What your windfall becomes -- */}
      <div className="animate-fade-in-up rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-6 hover:shadow-lg hover:border-[var(--color-primary)]/30 transition-all duration-200">
        <div className="flex items-center gap-2 mb-4">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-[var(--color-text-primary)] flex-shrink-0">
            <path d="M10 18s-7-5.5-7-10a7 7 0 0114 0 7 7 0 01-7 10z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
            <circle cx="10" cy="8" r="3" stroke="currentColor" strokeWidth="1.5"/>
          </svg>
          <h3 className="font-serif text-xl text-[var(--color-text-primary)]">What Your Windfall Becomes</h3>
        </div>
        <p className="text-sm text-[var(--color-text-secondary)] mb-5">
          Your {formatCurrency(inputs.windfallAmount)} grows over {inputs.yearsToRetirement} years
          at {inputs.annualReturn}% annual return:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {scenarioOptions.map((opt) => {
            const isSelected = opt.action === inputs.action;
            const investedAmt = getInvestedAmount(opt.action);
            const returnRate = opt.action === "keep_cash" ? 0.04 : inputs.annualReturn / 100;
            const grownAmt = calcBalanceAtYear(investedAmt, 0, returnRate, inputs.yearsToRetirement);
            const isBest = opt.years === bestYears && bestYears > 0;
            return (
              <div
                key={opt.action}
                className={`rounded-xl p-4 border transition-all duration-200 hover:shadow-md hover:scale-105 ${
                  isSelected
                    ? "border-[var(--color-accent)]/40 bg-gradient-to-br from-[var(--color-accent)]/10 to-[var(--color-accent)]/5"
                    : isBest
                    ? "border-[var(--color-accent)]/20 bg-gradient-to-br from-[var(--color-accent)]/8 to-[var(--color-accent)]/3"
                    : "border-[var(--color-primary)]/10 bg-[var(--color-surface)] hover:border-[var(--color-primary)]/20"
                }`}
              >
                <p className="text-xs text-[var(--color-text-secondary)] mb-1">{opt.label}</p>
                <p className="font-serif text-2xl text-[var(--color-text-primary)] leading-tight mb-1">
                  {formatCurrency(grownAmt)}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">on {formatCurrency(investedAmt)} invested</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* -- Emotional note card -- */}
      {(savedYearsDisplay > 0 || savedMonthsDisplay > 0) ? (
        <div className="animate-fade-in-up rounded-2xl border-2 border-[var(--color-accent)]/30 bg-gradient-to-br from-[var(--color-accent)]/8 to-[var(--color-accent)]/3 p-6 text-center hover:shadow-lg hover:scale-[1.01] hover:border-[var(--color-accent)]/50 transition-all duration-200">
          <p className="font-serif text-xl text-[var(--color-text-primary)] leading-snug">
            A {formatCurrency(inputs.windfallAmount)} windfall saved{" "}
            {savedYearsDisplay > 0
              ? `${savedYearsDisplay} ${savedYearsDisplay === 1 ? "year" : "years"}${savedMonthsDisplay > 0 ? ` ${savedMonthsDisplay} months` : ""}`
              : `${savedMonthsDisplay} ${savedMonthsDisplay === 1 ? "month" : "months"}`}{" "}
            of work — worth celebrating.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-6 text-center hover:shadow-md transition-all duration-200">
          <p className="text-sm text-[var(--color-text-secondary)]">
            With your current trajectory, this windfall may already put you at financial
            independence — or very close.
          </p>
        </div>
      )}
    </div>
  );
}
