"use client";

import { useState, useCallback } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

type RaiseMode = "$" | "%";
type FilingStatus = "single" | "married_jointly" | "head_of_household";

const FEDERAL_BRACKETS: Record<FilingStatus, { max: number; rate: number }[]> = {
  single: [
    { max: 11600, rate: 0.10 },
    { max: 47150, rate: 0.12 },
    { max: 100525, rate: 0.22 },
    { max: 191950, rate: 0.24 },
    { max: 243725, rate: 0.32 },
    { max: 609350, rate: 0.35 },
    { max: Infinity, rate: 0.37 },
  ],
  married_jointly: [
    { max: 23200, rate: 0.10 },
    { max: 94300, rate: 0.12 },
    { max: 201050, rate: 0.22 },
    { max: 383900, rate: 0.24 },
    { max: 487450, rate: 0.32 },
    { max: 731200, rate: 0.35 },
    { max: Infinity, rate: 0.37 },
  ],
  head_of_household: [
    { max: 16550, rate: 0.10 },
    { max: 63100, rate: 0.12 },
    { max: 100500, rate: 0.22 },
    { max: 191950, rate: 0.24 },
    { max: 243700, rate: 0.32 },
    { max: 609350, rate: 0.35 },
    { max: Infinity, rate: 0.37 },
  ],
};

function getMarginalRate(newIncome: number, filingStatus: FilingStatus): number {
  const brackets = FEDERAL_BRACKETS[filingStatus];
  for (const bracket of brackets) {
    if (newIncome <= bracket.max) return bracket.rate;
  }
  return brackets[brackets.length - 1].rate;
}

const EQUIVALENCY_ITEMS = [
  { label: "Dinners out", monthlyCost: 150 },
  { label: "Streaming subscriptions", monthlyCost: 50 },
  { label: "Gym membership", monthlyCost: 60 },
  { label: "Groceries (weekly)", monthlyCost: 200 },
  { label: "Gas (monthly)", monthlyCost: 120 },
];

interface PayRaiseState {
  currentSalary: number;
  raiseAmount: number;
  raiseMode: RaiseMode;
  filingStatus: FilingStatus;
  stateRate: number;
  healthInsuranceChange: number;
  contribution401kChange: number;
}

const INITIAL_STATE: PayRaiseState = {
  currentSalary: 75000,
  raiseAmount: 5000,
  raiseMode: "$",
  filingStatus: "single",
  stateRate: 5,
  healthInsuranceChange: 0,
  contribution401kChange: 0,
};

export function PayRaiseImpactCalculator() {
  const [inputs, setInputs] = useState<PayRaiseState>(INITIAL_STATE);

  const update = (key: keyof PayRaiseState, value: PayRaiseState[keyof PayRaiseState]) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const { currentSalary, raiseAmount, raiseMode, filingStatus, stateRate,
    healthInsuranceChange, contribution401kChange } = inputs;

  const raiseDollars = raiseMode === "%"
    ? (raiseAmount / 100) * currentSalary
    : raiseAmount;

  const newSalary = currentSalary + raiseDollars;
  const marginalFederalRate = getMarginalRate(newSalary, filingStatus);
  const federalTaxOnRaise = raiseDollars * marginalFederalRate;
  const stateTaxOnRaise = raiseDollars * (stateRate / 100);
  const totalTaxOnRaise = federalTaxOnRaise + stateTaxOnRaise;
  const afterTaxRaise = raiseDollars - totalTaxOnRaise;
  const monthlyTakeHomeIncrease = afterTaxRaise / 12 - healthInsuranceChange;
  const annualNetValue = afterTaxRaise - healthInsuranceChange * 12;
  const nominalMonthly = raiseDollars / 12;
  const taxDragMonthly = nominalMonthly - monthlyTakeHomeIncrease;

  const equivalencies = EQUIVALENCY_ITEMS.map((item) => ({
    ...item,
    monthsAfforded: monthlyTakeHomeIncrease > 0
      ? monthlyTakeHomeIncrease / item.monthlyCost
      : 0,
  }));

  const bracketLabel = `${(marginalFederalRate * 100).toFixed(0)}% bracket`;

  const shareUrl = buildShareUrl("/tools/pay-raise-impact", inputs);

  const handleCopyShare = useCallback(async () => {
    await copyToClipboard(
      `My ${formatCurrency(raiseDollars)} raise nets ${formatCurrency(monthlyTakeHomeIncrease)}/mo after taxes — via GrindStack`
    );
  }, [raiseDollars, monthlyTakeHomeIncrease]);

  const resultsSummary = `Your ${formatCurrency(raiseDollars)} raise nets ${formatCurrency(monthlyTakeHomeIncrease)}/mo after taxes`;

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-teal-10)] border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-teal-10)] rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-teal)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <line x1="12" y1="1" x2="12" y2="23" />
            <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Income</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Pay Raise Impact Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">See the real impact of a pay raise after taxes</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <div className="flex flex-col gap-7">
      {/* ── Section 1: Income ── */}
      <div className="animate-slide-up">
        <InputField
          label="Current annual salary"
          prefix="$"
          value={currentSalary > 0 ? currentSalary.toString() : ""}
          onChange={(val) => {
            const raw = val.replace(/[^0-9.]/g, "");
            update("currentSalary", Number(raw) || 0);
          }}
          helper="Your gross salary before any deductions"
        />
      </div>

      {/* Raise amount with mode toggle */}
      <div className="animate-slide-up flex flex-col gap-2 rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
        <span className="text-sm font-medium text-[var(--color-text-primary)]">Raise amount</span>
        <div className="flex gap-2 mb-1.5">
          {(["$", "%"] as RaiseMode[]).map((mode) => (
            <button type="button"
              key={mode}
              onClick={() => update("raiseMode", mode)}
              className={`flex-1 h-10 rounded-input border text-sm font-medium transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${
                raiseMode === mode
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-text-primary)]"
                  : "border-[var(--color-primary)]/20 text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]/40"
              }`}
            >
              {mode === "$" ? "Dollar amount ($)" : "Percentage (%)"}
            </button>
          ))}
        </div>
        <InputField
          label={raiseMode === "$" ? "Raise amount" : "Raise percentage"}
          prefix={raiseMode === "$" ? "$" : undefined}
          suffix={raiseMode === "%" ? "%" : undefined}
          value={raiseAmount > 0 ? raiseAmount.toString() : ""}
          onChange={(val) => {
            const raw = val.replace(/[^0-9.]/g, "");
            update("raiseAmount", Number(raw) || 0);
          }}
          helper={
            raiseMode === "%"
              ? `${raiseAmount}% of ${formatCurrency(currentSalary)} = ${formatCurrency(raiseDollars)}`
              : undefined
          }
        />
      </div>

      {/* ── Section divider ── */}
      <div className="flex items-center gap-3 animate-slide-up">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
        <span className="text-xs text-[var(--color-text-secondary)]/60 uppercase tracking-widest">Taxes</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
      </div>

      <div className="animate-slide-up">
        <SelectField
          label="Federal tax filing status"
          options={[
            { value: "single", label: "Single" },
            { value: "married_jointly", label: "Married Filing Jointly" },
            { value: "head_of_household", label: "Head of Household" },
          ]}
          value={filingStatus}
          onChange={(e) => update("filingStatus", e.target.value as FilingStatus)}
          helper="Determines your federal marginal bracket"
        />
      </div>

      <div className="animate-slide-up">
        <SliderInput
          label="State income tax rate"
          value={stateRate}
          onChange={(v) => update("stateRate", v)}
          min={0}
          max={10}
          step={0.5}
          formatValue={(v) => `${v.toFixed(1)}%`}
          helper="Your state&apos;s marginal income tax rate"
        />
      </div>

      {/* ── Section divider ── */}
      <div className="flex items-center gap-3 animate-slide-up">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
        <span className="text-xs text-[var(--color-text-secondary)]/60 uppercase tracking-widest">Deductions</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
      </div>

      <div className="animate-slide-up">
        <InputField
          label="Health insurance cost change (per month)"
          prefix="$"
          value={healthInsuranceChange.toString()}
          onChange={(val) => {
            const raw = val.replace(/[^0-9.-]/g, "");
            update("healthInsuranceChange", Number(raw) || 0);
          }}
          helper="Enter a negative number if a raise reduces subsidies (e.g. -100)"
        />
      </div>

      <div className="animate-slide-up">
        <InputField
          label="401(k) contribution change (per month)"
          prefix="$"
          value={contribution401kChange.toString()}
          onChange={(val) => {
            const raw = val.replace(/[^0-9.]/g, "");
            update("contribution401kChange", Number(raw) || 0);
          }}
          helper="Increasing 401k reduces taxable income but not take-home pay"
        />
      </div>

      <div className="pt-2 animate-slide-up">
        <button type="button"
          onClick={handleCopyShare}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)] border border-[var(--color-primary)]/30 rounded-full px-4 py-2 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/5 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 shadow-sm hover:shadow-md"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M10 4L6 8M6 8L10 12M6 8H2a1 1 0 01-1-1V3a1 1 0 011-1h9a1 1 0 011 1v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Share results
        </button>
        {shareUrl && (
          <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">Shares all inputs via URL</p>
        )}
      </div>
    </div>
  );

  const right = (
    <div className="flex flex-col gap-4">
      <div className="animate-slide-up">
        <ResultCard
          label="Actual Monthly Take-Home Increase"
          value={formatCurrency(monthlyTakeHomeIncrease)}
          sublabel={`${formatCurrency(raiseDollars)}/yr raise after taxes`}
          variant="primary"
        />
      </div>

      <div className="animate-slide-up">
        <ResultCard
          label="Nominal vs Real Monthly"
          value={formatCurrency(nominalMonthly)}
          sublabel={`Actual: ${formatCurrency(monthlyTakeHomeIncrease)}/mo — ${formatCurrency(taxDragMonthly)} lost to taxes`}
          variant="accent"
        />
      </div>

      <div className="animate-slide-up">
        <ResultCard
          label="Annual Net Value of Raise"
          value={formatCurrency(annualNetValue)}
          sublabel="After federal + state tax, before health/401k changes"
          variant="neutral"
        />
      </div>

      {/* Marginal bracket visualization */}
      <div className="animate-slide-up rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Marginal Tax Bracket</p>
        <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
          Your new salary of <span className="font-semibold text-[var(--color-text-primary)]">{formatCurrency(newSalary)}</span>{" "}
          puts you in the <span className="font-semibold text-[var(--color-text-primary)]">{bracketLabel}</span> for federal taxes.
        </p>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <div className="flex-1 h-6 bg-[var(--color-primary)]/10 rounded overflow-hidden">
              <div
                className="h-full bg-[var(--color-primary)]/30 rounded transition-all duration-500"
                style={{ width: `${(marginalFederalRate / 0.37) * 100}%` }}
              />
            </div>
            <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums w-12 text-right">
              {formatPercent(marginalFederalRate)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-xs text-[var(--color-text-secondary)]">0%</span>
            <span className="text-xs text-[var(--color-text-secondary)]">37%</span>
          </div>
        </div>
        <div className="rounded-input bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 p-3 flex flex-col gap-2">
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-secondary)]">Federal tax on raise</span>
            <span className="font-medium text-[var(--color-text-primary)] tabular-nums">{formatCurrency(federalTaxOnRaise)}/yr</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-secondary)]">State tax on raise</span>
            <span className="font-medium text-[var(--color-text-primary)] tabular-nums">{formatCurrency(stateTaxOnRaise)}/yr</span>
          </div>
          <div className="border-t border-[var(--color-primary)]/20 pt-2 flex justify-between text-sm font-semibold">
            <span className="text-[var(--color-text-primary)]">Total tax eaten by raise</span>
            <span className="text-[var(--color-error)] tabular-nums">{formatCurrency(totalTaxOnRaise)}/yr</span>
          </div>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)]/70 leading-relaxed">
          This is the marginal rate applied only to the raise portion, not your full income.
        </p>
      </div>

      {/* What your raise buys */}
      <div className="animate-slide-up rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">What Your Raise Actually Buys</p>
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">After taxes, your raise is equivalent to:</p>
        <div className="flex flex-col gap-2">
          {equivalencies.map((item) => (
            <div key={item.label} className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-text-secondary)]">{item.label}</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                {monthlyTakeHomeIncrease > 0 ? `${item.monthsAfforded.toFixed(1)} mo` : "—"}
              </span>
            </div>
          ))}
        </div>
        {monthlyTakeHomeIncrease <= 0 && (
          <p className="text-xs text-[var(--color-error)] leading-relaxed">
            Your raise is entirely consumed by taxes and health insurance changes — no net take-home gain.
          </p>
        )}
      </div>

      {/* Raise summary table */}
      <div className="animate-slide-up rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Raise Summary</p>
        <table className="w-full text-sm">
          <tbody className="divide-y divide-primary/5">
            <tr>
              <td className="py-2 text-[var(--color-text-secondary)]">Raise amount</td>
              <td className="py-2 text-right font-medium text-[var(--color-text-primary)] tabular-nums">+{formatCurrency(raiseDollars)}/yr</td>
            </tr>
            <tr>
              <td className="py-2 text-[var(--color-text-secondary)]">Federal tax on raise</td>
              <td className="py-2 text-right font-medium text-[var(--color-warning)] tabular-nums">-{formatCurrency(federalTaxOnRaise)}/yr</td>
            </tr>
            <tr>
              <td className="py-2 text-[var(--color-text-secondary)]">State tax on raise</td>
              <td className="py-2 text-right font-medium text-[var(--color-warning)] tabular-nums">-{formatCurrency(stateTaxOnRaise)}/yr</td>
            </tr>
            {healthInsuranceChange !== 0 && (
              <tr>
                <td className="py-2 text-[var(--color-text-secondary)]">Health insurance change</td>
                <td className={`py-2 text-right font-medium tabular-nums ${healthInsuranceChange > 0 ? "text-[var(--color-error)]" : "text-[var(--color-success)]"}`}>
                  {healthInsuranceChange > 0 ? "-" : "+"}{formatCurrency(Math.abs(healthInsuranceChange))}/mo
                </td>
              </tr>
            )}
            {contribution401kChange > 0 && (
              <tr>
                <td className="py-2 text-[var(--color-text-secondary)]">401(k) contribution increase</td>
                <td className="py-2 text-right font-medium text-[var(--color-success)] tabular-nums">+{formatCurrency(contribution401kChange)}/mo pre-tax</td>
              </tr>
            )}
            <tr className="border-t border-[var(--color-primary)]/20">
              <td className="pt-2 font-semibold text-[var(--color-text-primary)]">Net annual value</td>
              <td className="pt-2 text-right font-bold text-[var(--color-text-primary)] tabular-nums">{formatCurrency(annualNetValue)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <>
      <CalculatorActions calculatorName="Pay Raise Impact Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} calculatorSlug="pay-raise-impact" />
    </>
  );
}
