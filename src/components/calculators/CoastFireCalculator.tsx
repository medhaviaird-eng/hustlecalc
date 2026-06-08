"use client";

import { useState, useCallback } from "react";
import { Card } from "@/components/ui/Card";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { ResultCard } from "@/components/ui/ResultCard";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent, formatYears, formatNumber } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";
import { validateAge, validateCurrency, validatePercentage } from "@/lib/validation";

interface CoastFireInputs {
  currentAge: number;
  targetRetirementAge: number;
  currentBalance: number;
  annualExpenses: number;
  annualReturn: number;
  monthlySavings: number;
}

const INITIAL: CoastFireInputs = {
  currentAge: 30,
  targetRetirementAge: 55,
  currentBalance: 40000,
  annualExpenses: 50000,
  annualReturn: 7,
  monthlySavings: 500,
};

function parseFromSearchParams(): Partial<CoastFireInputs> {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  return {
    currentAge: params.has("currentAge") ? validateAge(Number(params.get("currentAge"))) : undefined,
    targetRetirementAge: params.has("targetRetirementAge")
      ? validateAge(Number(params.get("targetRetirementAge")))
      : undefined,
    currentBalance: params.has("currentBalance")
      ? validateCurrency(Number(params.get("currentBalance")))
      : undefined,
    annualExpenses: params.has("annualExpenses")
      ? validateCurrency(Number(params.get("annualExpenses")))
      : undefined,
    annualReturn: params.has("annualReturn")
      ? validatePercentage(Number(params.get("annualReturn")))
      : undefined,
    monthlySavings: params.has("monthlySavings")
      ? validateCurrency(Number(params.get("monthlySavings")))
      : undefined,
  };
}

function computeYearsUntilCoast(
  startBalance: number,
  coastNumber: number,
  monthlySavings: number,
  annualReturn: number
): number | null {
  if (startBalance >= coastNumber) return 0;
  if (monthlySavings <= 0) return null;

  let balance = startBalance;
  const monthlyRate = annualReturn / 100 / 12;
  let months = 0;

  while (balance < coastNumber && months < 1200) {
    balance = balance * (1 + monthlyRate) + monthlySavings;
    months++;
  }

  return months >= 1200 ? null : months / 12;
}

export function CoastFireCalculator() {
  const [inputs, setInputs] = useState<CoastFireInputs>(() => ({
    ...INITIAL,
    ...parseFromSearchParams(),
  }));

  const update = useCallback(<K extends keyof CoastFireInputs>(
    key: K,
    value: CoastFireInputs[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  const fiNumber = inputs.annualExpenses * 25;
  const yearsToRetirement = Math.max(0, inputs.targetRetirementAge - inputs.currentAge);
  const monthlyRate = inputs.annualReturn / 100 / 12;

  // Coast Number: PV needed today so it grows to FI number with no more contributions
  const coastNumber =
    yearsToRetirement > 0
      ? fiNumber / Math.pow(1 + inputs.annualReturn / 100, yearsToRetirement)
      : fiNumber;

  const progressPercent = Math.min(100, (inputs.currentBalance / coastNumber) * 100);

  const yearsUntilCoast = computeYearsUntilCoast(
    inputs.currentBalance,
    coastNumber,
    inputs.monthlySavings,
    inputs.annualReturn
  );

  // Comparison: coast scenario vs. keep saving
  // Coast scenario: just let current balance grow, no more contributions
  let coastBalanceAtRetirement = inputs.currentBalance;
  for (let m = 0; m < yearsToRetirement * 12; m++) {
    coastBalanceAtRetirement *= 1 + monthlyRate;
  }

  // Keep saving scenario: current balance + keep adding monthly savings to retirement
  let keepSavingBalance = inputs.currentBalance;
  for (let m = 0; m < yearsToRetirement * 12; m++) {
    keepSavingBalance = keepSavingBalance * (1 + monthlyRate) + inputs.monthlySavings;
  }

  // Extra benefit of keeping savings vs coasting
  const extraFromSaving = keepSavingBalance - coastBalanceAtRetirement;

  // How much to save monthly to reach coast in a specific number of years (e.g. 5 years from now)
  // If already at coast, null
  const monthlyToReachCoast = (() => {
    if (inputs.currentBalance >= coastNumber) return null;
    if (yearsToRetirement <= 0) return null;
    // Target: reach coast in yearsToRetirement - 2 years (sooner than target retirement)
    const targetYears = Math.max(1, yearsToRetirement - 2);
    const r = monthlyRate;
    const n = targetYears * 12;
    // FV needed = coastNumber; PV = currentBalance; solve for PMT
    // FV = PV*(1+r)^n + PMT*((1+r)^n - 1)/r
    // PMT = (FV - PV*(1+r)^n) * r / ((1+r)^n - 1)
    const factor = Math.pow(1 + r, n);
    const pmt = (coastNumber - inputs.currentBalance * factor) * r / (factor - 1);
    return pmt > 0 ? pmt : null;
  })();

  const shareUrl = buildShareUrl("/tools/coast-fire", {
    currentAge: inputs.currentAge,
    targetRetirementAge: inputs.targetRetirementAge,
    currentBalance: inputs.currentBalance,
    annualExpenses: inputs.annualExpenses,
    annualReturn: inputs.annualReturn,
    monthlySavings: inputs.monthlySavings,
  });

  const handleCopyShare = useCallback(async () => {
    await copyToClipboard(
      `My Coast FIRE number is ${formatCurrency(coastNumber)} — I need that invested by age ${inputs.targetRetirementAge} (via GrindStack)`
    );
  }, [coastNumber, inputs.targetRetirementAge]);

  // ── Render ──────────────────────────────────────────────────────────────────
  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <circle cx="12" cy="12" r="5"/>
            <line x1="12" y1="1" x2="12" y2="3"/>
            <line x1="12" y1="21" x2="12" y2="23"/>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
            <line x1="1" y1="12" x2="3" y2="12"/>
            <line x1="21" y1="12" x2="23" y2="12"/>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Retirement</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Coast FIRE Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate how much you need saved to retire early without more contributions</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <Card className="space-y-6">
      <h2 className="font-serif text-xl text-[var(--color-text-primary)]">Your Retirement Timeline</h2>
      <SliderInput
        label="Current age"
        value={inputs.currentAge}
        onChange={(v) => update("currentAge", v)}
        min={18}
        max={60}
        step={1}
        formatValue={(v) => `${v} year${v !== 1 ? "s" : ""} old`}
      />

      <SliderInput
        label="Target retirement age"
        value={inputs.targetRetirementAge}
        onChange={(v) => update("targetRetirementAge", v)}
        min={35}
        max={80}
        step={1}
        formatValue={(v) => `${v} year${v !== 1 ? "s" : ""} old`}
        helper={`${yearsToRetirement} years away`}
      />

      <InputField
        label="Current investment balance"
        prefix="$"
        value={inputs.currentBalance.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("currentBalance", Number(raw) || 0);
        }}
        helper="Total invested assets today"
      />

      <InputField
        label="Annual expenses"
        prefix="$"
        value={inputs.annualExpenses.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("annualExpenses", Number(raw) || 0);
        }}
        helper="Used to calculate your FI number (× 25)"
      />

      <SliderInput
        label="Expected annual return"
        value={inputs.annualReturn}
        onChange={(v) => update("annualReturn", v)}
        min={4}
        max={10}
        step={0.1}
        formatValue={(v) => `${v}%`}
        helper="Historically, the S&P 500 averages ~10% nominal, ~7% inflation-adjusted"
      />

      <InputField
        label="Monthly savings"
        prefix="$"
        value={inputs.monthlySavings.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("monthlySavings", Number(raw) || 0);
        }}
        helper="Used to calculate your coast timeline — not required for the coast number itself"
      />

      {/* Share button */}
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
            Shares all inputs via URL
          </p>
        )}
      </div>
    </Card>
  );

  const right = (
    <>
      {/* Coast FIRE Number — full width hero card */}
      <ResultCard
        label="Coast FIRE Number"
        value={`${formatCurrency(coastNumber)}`}
        sublabel={`Invested by age ${inputs.targetRetirementAge} — then let compound growth do the rest`}
        variant="primary"
        valueSize="lg"
        className="w-full"
      />

      {/* Progress + Years side by side */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
        {/* Progress to Coast */}
        <ResultCard
          label="Progress to Coast"
          value={formatPercent(progressPercent / 100, 1)}
          sublabel={
            inputs.currentBalance >= coastNumber
              ? "You've hit coast!"
              : `${formatCurrency(coastNumber - inputs.currentBalance)} away`
          }
          variant="accent"
          className="flex flex-col"
        />

        {/* Years until coast */}
        <ResultCard
          label="Years to Hit Coast"
          value={
            yearsUntilCoast !== null
              ? yearsUntilCoast === 0
                ? "Already there!"
                : `~${formatYears(yearsUntilCoast)}`
              : "Adjust savings"
          }
          sublabel={
            yearsUntilCoast !== null && yearsUntilCoast > 0
              ? `At ${formatCurrency(inputs.monthlySavings)}/mo`
              : yearsUntilCoast === 0
              ? "No more savings needed"
              : "Increase monthly savings"
          }
          variant="neutral"
          className="flex flex-col"
        />
      </div>

      {/* Progress bar — shown below the grid */}
      <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-5 text-center">
        <div className="w-full bg-[var(--color-primary)]/10 rounded-full h-3 overflow-hidden mb-3">
          <div
            className="bg-[var(--color-accent)] h-3 rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, progressPercent)}%` }}
          />
        </div>
        <p className="text-xs text-[var(--color-text-secondary)]">
          {formatCurrency(inputs.currentBalance)} / {formatCurrency(coastNumber)} — {formatPercent(progressPercent / 100, 1)} funded
        </p>
      </div>

      {/* Comparison: coast vs keep saving */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:bg-[var(--color-primary)]/5 transition-colors">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Coast vs. Keep Saving
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
            <span className="text-sm text-[var(--color-text-secondary)]">If you coast (no more savings)</span>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
              {formatCurrency(coastBalanceAtRetirement)}
            </span>
          </div>
          <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
            <span className="text-sm text-[var(--color-text-secondary)]">If you keep saving until age {inputs.targetRetirementAge}</span>
            <span className="text-sm font-semibold text-[var(--color-accent)] tabular-nums">
              {formatCurrency(keepSavingBalance)}
            </span>
          </div>
        </div>
        <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Extra from continued savings</span>
          <span className="text-sm font-bold text-[var(--color-accent)] tabular-nums">
            +{formatCurrency(extraFromSaving)}
          </span>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          Coast: you stop contributing and rely on growth. Keep saving: compound growth + continued contributions.
        </p>
      </div>

      {/* Savings advice */}
      {inputs.currentBalance < coastNumber && monthlyToReachCoast !== null && (
        <div className="rounded-card border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/5 p-5 flex flex-col gap-2 hover:bg-[var(--color-primary)]/5 transition-colors">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
            Savings Advice
          </p>
          <p className="text-sm text-[var(--color-text-primary)] leading-relaxed">
            To reach your coast number in roughly {Math.max(1, yearsToRetirement - 2)} years instead of {yearsToRetirement}, you'd need to save{" "}
            <span className="font-semibold text-[var(--color-warning)]">{formatCurrency(monthlyToReachCoast)}/mo</span>.
          </p>
        </div>
      )}
    </>
  );

  const resultsSummary = `Coast FIRE Number: ${formatCurrency(coastNumber)}, Progress: ${formatPercent(progressPercent / 100, 1)}, Years to Coast: ${yearsUntilCoast !== null ? (yearsUntilCoast === 0 ? "Already there!" : formatYears(yearsUntilCoast)) : "Adjust savings"}`;

  return (
    <>
      <CalculatorActions calculatorName="Coast FIRE Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
