"use client";

import { useState, useCallback, useMemo } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { ResultCard } from "@/components/ui/ResultCard";
import { formatCurrency, formatNumber, formatPercent, formatYears } from "@/lib/numberFormat";
import { validateCurrency, validatePercentage, validateAge } from "@/lib/validation";
import { MISC_RATES } from "@/lib/uk-tax-data";

interface HowLongWillMoneyLastInputs {
  currentSavings: number;
  annualWithdrawal: number;
  returnRate: number; // decimal e.g. 0.05
  inflationRate: number; // decimal e.g. 0.03
  lifeExpectancy: number;
  retirementAge: number;
}

const DEFAULTS: HowLongWillMoneyLastInputs = {
  currentSavings: 500000,
  annualWithdrawal: 40000,
  returnRate: 0.05,
  inflationRate: 0.03,
  lifeExpectancy: 85,
  retirementAge: 65,
};

function parseFromSearchParams(): Partial<HowLongWillMoneyLastInputs> {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  return {
    currentSavings: params.has("currentSavings")
      ? validateCurrency(Number(params.get("currentSavings")))
      : undefined,
    annualWithdrawal: params.has("annualWithdrawal")
      ? validateCurrency(Number(params.get("annualWithdrawal")))
      : undefined,
    returnRate: params.has("returnRate")
      ? validatePercentage(Number(params.get("returnRate")))
      : undefined,
    inflationRate: params.has("inflationRate")
      ? validatePercentage(Number(params.get("inflationRate")))
      : undefined,
    lifeExpectancy: params.has("lifeExpectancy")
      ? validateAge(Number(params.get("lifeExpectancy")))
      : undefined,
    retirementAge: params.has("retirementAge")
      ? validateAge(Number(params.get("retirementAge")))
      : undefined,
  };
}

/** Simulates year-by-year withdrawal and returns the year balance goes negative (or max). */
function simulateDepletion(
  initialBalance: number,
  annualWithdrawal: number,
  realReturn: number,
  inflationRate: number,
  maxYears: number
): { yearsLasted: number; runsOutAge: number | null; yearData: { year: number; age: number; balance: number; withdrawal: number }[] } {
  let balance = initialBalance;
  const yearData: { year: number; age: number; balance: number; withdrawal: number }[] = [];
  let yearsLasted = maxYears;

  for (let n = 1; n <= maxYears; n++) {
    const inflationMultiplier = Math.pow(1 + inflationRate, n - 1);
    const withdrawal = annualWithdrawal * inflationMultiplier;
    const newBalance = balance * (1 + realReturn) - withdrawal;
    balance = newBalance;

    yearData.push({
      year: n,
      age: 0, // filled in below
      balance: Math.max(0, balance),
      withdrawal,
    });

    if (balance <= 0 && yearsLasted === maxYears) {
      yearsLasted = n - 1;
    }
  }

  // Fill in ages
  const retirementAge = DEFAULTS.retirementAge;
  yearData.forEach((d) => {
    d.age = retirementAge + d.year;
  });

  const runsOutAge = yearsLasted < maxYears ? retirementAge + yearsLasted : null;

  return { yearsLasted, runsOutAge, yearData };
}

/** Find a withdrawal amount that lasts exactly targetYears. */
function findSustainableWithdrawal(
  initialBalance: number,
  realReturn: number,
  inflationRate: number,
  targetYears: number,
  precision = 100
): number {
  let low = 0;
  let high = initialBalance;
  let result = initialBalance * 0.04; // start with 4% rule

  for (let i = 0; i < precision; i++) {
    const mid = (low + high) / 2;
    const sim = simulateDepletion(initialBalance, mid, realReturn, inflationRate, targetYears);
    if (sim.yearsLasted >= targetYears) {
      result = mid;
      low = mid;
    } else {
      high = mid;
    }
  }
  return Math.round(result / 100) * 100;
}

type RiskLevel = "LOW" | "MODERATE" | "HIGH";

export function HowLongWillMoneyLast() {
  const [inputs, setInputs] = useState<HowLongWillMoneyLastInputs>(() => {
    const url = parseFromSearchParams();
    return { ...DEFAULTS, ...url };
  });

  const set = useCallback(
    <K extends keyof HowLongWillMoneyLastInputs>(key: K, value: HowLongWillMoneyLastInputs[K]) => {
      setInputs((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // -- Calculations -------------------------------------------------------------
  const { realReturn, yearsLasted, runsOutAge, yearData, riskLevel, safeWithdrawal, suggestedWithdrawal, suggestedYears } =
    useMemo(() => {
      const { currentSavings, annualWithdrawal, returnRate, inflationRate, lifeExpectancy, retirementAge } =
        inputs;

      const realReturn = (1 + returnRate) / (1 + inflationRate) - 1;
      const retirementYears = lifeExpectancy - retirementAge;

      const sim = simulateDepletion(
        currentSavings,
        annualWithdrawal,
        realReturn,
        inflationRate,
        retirementYears
      );

      // Risk assessment
      const neededYears = retirementYears;
      let risk: RiskLevel;
      if (sim.yearsLasted >= neededYears) {
        risk = "LOW";
      } else if (sim.yearsLasted >= neededYears * 0.8) {
        risk = "MODERATE";
      } else {
        risk = "HIGH";
      }

      // Safe withdrawal at 4%
      const safe = currentSavings * MISC_RATES.safeWithdrawalRate;

      // Suggest a withdrawal that lasts the full retirement
      const suggested = findSustainableWithdrawal(
        currentSavings,
        realReturn,
        inflationRate,
        retirementYears
      );

      return {
        realReturn,
        yearsLasted: sim.yearsLasted,
        runsOutAge: sim.runsOutAge,
        yearData: sim.yearData,
        riskLevel: risk,
        safeWithdrawal: safe,
        suggestedWithdrawal: suggested,
        suggestedYears: retirementYears,
      };
    }, [inputs]);

  const retirementYears = inputs.lifeExpectancy - inputs.retirementAge;

  // Risk badge colours
  const riskColour: Record<RiskLevel, string> = {
    LOW: "bg-[var(--color-success)]/10 text-[var(--color-success)]",
    MODERATE: "bg-[var(--color-warning)]/10 text-[var(--color-warning)]",
    HIGH: "bg-[var(--color-error)]/10 text-[var(--color-error)]",
  };

  const riskLabel: Record<RiskLevel, string> = {
    LOW: "Low Risk — on track",
    MODERATE: "Moderate Risk — close margin",
    HIGH: "High Risk — may outlive savings",
  };

  // Determine chart slice
  const displayYears = yearData.slice(0, Math.min(yearData.length, 30));

  const resultsSummary = `Savings: ${formatCurrency(inputs.currentSavings)} | Withdrawal: ${formatCurrency(inputs.annualWithdrawal)}/yr | Return: ${formatPercent(inputs.returnRate)} | Inflation: ${formatPercent(inputs.inflationRate)} | ${runsOutAge !== null ? `Runs out at ${runsOutAge}` : `Lasts ${formatYears(yearsLasted)}`}`;

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Retirement</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">How Long Will Money Last</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">See how long your savings will last in retirement</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <div className="space-y-5">
      <div>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">Savings &amp; Withdrawal</p>
        <div className="space-y-4">
          <InputField
            label="Current savings / portfolio"
            prefix="$"
            value={inputs.currentSavings}
            onChange={(v) => set("currentSavings", Number(v))}
            min={0}
          />
          <InputField
            label="Annual withdrawal amount"
            prefix="$"
            value={inputs.annualWithdrawal}
            onChange={(v) => set("annualWithdrawal", Number(v))}
            min={0}
          />
        </div>
      </div>

      <div>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">Rates &amp; Timeline</p>
        <div className="space-y-4">
          <SliderInput
            label="Expected investment return"
            value={inputs.returnRate * 100}
            onChange={(v) => set("returnRate", v / 100)}
            min={0}
            max={12}
            step={0.5}
            formatValue={(v) => `${v}%`}
            helper="Long-term stock market average: ~7–10% nominal"
          />
          <SliderInput
            label="Expected inflation rate"
            value={inputs.inflationRate * 100}
            onChange={(v) => set("inflationRate", v / 100)}
            min={0}
            max={6}
            step={0.5}
            formatValue={(v) => `${v}%`}
            helper="Historical US average: ~3%"
          />
        </div>
      </div>

      <div>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">Personal Details</p>
        <div className="space-y-4">
          <InputField
            label="Life expectancy"
            suffix="yrs"
            value={inputs.lifeExpectancy}
            onChange={(v) => set("lifeExpectancy", Number(v))}
            min={50}
            max={120}
          />
          <InputField
            label="Retirement age"
            suffix="yrs"
            value={inputs.retirementAge}
            onChange={(v) => set("retirementAge", Number(v))}
            min={30}
            max={90}
          />
        </div>
      </div>
    </div>
  );

  const right = (
    <div className="space-y-5">
      {runsOutAge !== null ? (
        <ResultCard
          label="Money Runs Out At Age"
          value={`${runsOutAge}`}
          sublabel={`After ${formatYears(yearsLasted)} of withdrawals`}
          variant="primary"
        />
      ) : (
        <ResultCard
          label="Your Money Lasts"
          value={formatYears(yearsLasted)}
          sublabel={`Covers your full ${formatYears(retirementYears)} retirement`}
          variant="primary"
        />
      )}

      <div className={`rounded-card p-5 text-center border ${riskColour[riskLevel]}`}>
        <p className="text-xs uppercase tracking-wider mb-2 opacity-80">Risk Assessment</p>
        <p className="font-serif text-3xl font-bold mb-1">{riskLevel} RISK</p>
        <p className="text-sm opacity-80">{riskLabel[riskLevel]}</p>
      </div>

      <ResultCard
        label="Real Return Rate"
        value={formatPercent(realReturn)}
        sublabel={`${formatPercent(inputs.returnRate)} nominal − ${formatPercent(inputs.inflationRate)} inflation`}
        variant="neutral"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ResultCard
          label="Safe Withdrawal (4% Rule)"
          value={formatCurrency(safeWithdrawal)}
          sublabel={`4% of ${formatCurrency(inputs.currentSavings)} — the classic baseline`}
          variant="accent"
        />
        {suggestedWithdrawal < inputs.annualWithdrawal && runsOutAge !== null ? (
          <ResultCard
            label="Suggested Annual Withdrawal"
            value={formatCurrency(suggestedWithdrawal)}
            sublabel={`Withdraw ${formatCurrency(suggestedWithdrawal)}/yr to last ${formatYears(suggestedYears)}`}
            variant="accent"
          />
        ) : (
          <ResultCard
            label="Years of Retirement Covered"
            value={`${yearsLasted} / ${retirementYears}`}
            sublabel={yearsLasted >= retirementYears ? "Fully covered" : `${formatYears(retirementYears - yearsLasted)} short`}
            variant="neutral"
          />
        )}
      </div>

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 space-y-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Year-by-Year Depletion</p>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Inflation-adjusted withdrawals from a <strong>{formatCurrency(inputs.currentSavings)}</strong> portfolio at{" "}
          <strong>{formatPercent(inputs.returnRate)}</strong> return and <strong>{formatPercent(inputs.inflationRate)}</strong> inflation.
        </p>
        <div className="overflow-x-auto rounded-card border border-[var(--color-primary)]/10">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-primary)]/15">
                <th className="text-left py-2 pr-4 font-semibold text-[var(--color-text-primary)] text-xs uppercase tracking-wide">Year</th>
                <th className="text-left py-2 pr-4 font-semibold text-[var(--color-text-primary)] text-xs uppercase tracking-wide">Age</th>
                <th className="text-right py-2 pr-4 font-semibold text-[var(--color-text-primary)] text-xs uppercase tracking-wide">Withdrawal</th>
                <th className="text-right py-2 font-semibold text-[var(--color-text-primary)] text-xs uppercase tracking-wide">Balance</th>
              </tr>
            </thead>
            <tbody>
              {displayYears.map((row) => (
                <tr
                  key={row.year}
                  className={`border-b border-[var(--color-primary)]/8 ${
                    row.balance <= 0 ? "bg-[var(--color-error)]/10 text-[var(--color-error)]" : row.year === 1 ? "bg-[var(--color-primary)]/5" : ""
                  }`}
                >
                  <td className="py-2 pr-4 text-[var(--color-text-secondary)]">{row.year}</td>
                  <td className="py-2 pr-4 text-[var(--color-text-secondary)]">{row.age}</td>
                  <td className="py-2 pr-4 text-right text-[var(--color-text-primary)]">{formatCurrency(row.withdrawal)}</td>
                  <td
                    className={`py-2 text-right font-medium ${
                      row.balance <= 0 ? "text-[var(--color-error)]" : "text-[var(--color-text-primary)]"
                    }`}
                  >
                    {row.balance <= 0 ? "Depleted" : formatCurrency(row.balance)}
                  </td>
                </tr>
              ))}
              {yearData.length > 30 && (
                <tr>
                  <td colSpan={4} className="py-2 text-center text-xs text-[var(--color-text-secondary)]">
                    Showing first 30 of {yearData.length} years
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-4 space-y-2">
        <div className="flex items-start gap-3">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="flex-shrink-0 mt-0.5" aria-hidden="true">
            <circle cx="9" cy="9" r="7.5" stroke="var(--color-text-[var(--color-text-secondary)])" strokeWidth="1.25" />
            <path d="M9 5v4M9 11v1" stroke="var(--color-text-[var(--color-text-secondary)])" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <div className="space-y-1.5">
            <p className="font-semibold text-[var(--color-text-primary)] text-sm">Important Disclaimer</p>
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              This calculator uses simplified assumptions and does not account for taxes, Social
              Security, pensions, healthcare costs, sequence-of-returns risk, or market volatility.
              It is a planning estimator only, not financial advice. Results are illustrative and
              should not be relied upon for retirement decisions. Consult a qualified financial
              planner or advisor for personalised retirement planning.
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <CalculatorActions calculatorName="How Long Will Money Last Calculator" resultsSummary={resultsSummary} />
      {header}
      <CalculatorShell
        header={
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Retirement</p>
          </div>
        }
        left={left}
        right={right}
      />
    </>
  );
}
