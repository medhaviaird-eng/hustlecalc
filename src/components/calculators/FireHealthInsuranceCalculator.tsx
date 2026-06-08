"use client";

import { useState, useCallback } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

interface FireHealthInsuranceState {
  age: number;
  familySize: number;
  annualIncome: number;
  coverageLevel: "bronze" | "silver" | "gold" | "platinum";
  state: string;
  tobaccoUse: boolean;
}

const INITIAL: FireHealthInsuranceState = {
  age: 35,
  familySize: 2,
  annualIncome: 65000,
  coverageLevel: "silver",
  state: "CA",
  tobaccoUse: false,
};

const BASE_MONTHLY_PREMIUMS: Record<number, Record<string, number>> = {
  30: { bronze: 250, silver: 350, gold: 450, platinum: 580 },
  40: { bronze: 300, silver: 420, gold: 540, platinum: 700 },
  50: { bronze: 380, silver: 530, gold: 680, platinum: 880 },
  65: { bronze: 600, silver: 840, gold: 1080, platinum: 1400 },
};

const STATE_MULTIPLIERS: Record<string, number> = {
  CA: 1.15,
  NY: 1.15,
  MA: 1.15,
  TX: 0.95,
  FL: 0.95,
  default: 1.0,
};

const STATE_OPTIONS = [
  { value: "CA", label: "California" },
  { value: "NY", label: "New York" },
  { value: "MA", label: "Massachusetts" },
  { value: "TX", label: "Texas" },
  { value: "FL", label: "Florida" },
  { value: "other", label: "Other State" },
];

const COVERAGE_OPTIONS = [
  { value: "bronze", label: "Bronze — Low premium, high deductible" },
  { value: "silver", label: "Silver — Balanced (ACA benchmark)" },
  { value: "gold", label: "Gold — High premium, low deductible" },
  { value: "platinum", label: "Platinum — Highest premium, lowest deductible" },
];

function interpolateBasePremium(age: number, coverageLevel: string): number {
  const roundedAge = Math.round(age / 5) * 5;
  const clampedAge = Math.min(65, Math.max(30, roundedAge));
  const lowerAge = Math.floor(clampedAge / 5) * 5;
  const upperAge = lowerAge + 5;

  if (lowerAge < 30) return BASE_MONTHLY_PREMIUMS[30][coverageLevel] ?? 350;
  if (upperAge > 65) return BASE_MONTHLY_PREMIUMS[65][coverageLevel] ?? 840;

  const lower = BASE_MONTHLY_PREMIUMS[lowerAge]?.[coverageLevel] ?? 350;
  const upper = BASE_MONTHLY_PREMIUMS[upperAge]?.[coverageLevel] ?? 700;
  const ratio = (clampedAge - lowerAge) / 5;
  return lower + (upper - lower) * ratio;
}

export function FireHealthInsuranceCalculator() {
  const [inputs, setInputs] = useState<FireHealthInsuranceState>(INITIAL);

  const update = (key: keyof FireHealthInsuranceState, value: FireHealthInsuranceState[keyof FireHealthInsuranceState]) => {
    setInputs((prev) => ({ ...prev, [key as string]: value }));
  };

  const { age, familySize, annualIncome, coverageLevel, state, tobaccoUse } = inputs;

  const fpl = 15060 + (familySize - 1) * 5140;
  const incomeAsPercentOfFPL = (annualIncome / fpl) * 100;

  const baseMonthlyPerPerson = interpolateBasePremium(age, coverageLevel);
  const familyMultiplier = familySize > 1 ? 1 + (familySize - 1) * 0.65 : 1;
  const baseMonthlyPremium = baseMonthlyPerPerson * familyMultiplier;
  const estimatedMonthlyPremium = tobaccoUse ? baseMonthlyPremium * 1.5 : baseMonthlyPremium;
  const stateMultiplier = STATE_MULTIPLIERS[state] ?? STATE_MULTIPLIERS.default;
  const adjustedMonthlyPremium = estimatedMonthlyPremium * stateMultiplier;
  const annualCost = adjustedMonthlyPremium * 12;

  const baseAnnualExpenses = annualIncome;
  const fireAdjustedAnnualExpenses = baseAnnualExpenses + annualCost;
  const baseFINumber = baseAnnualExpenses * 25;
  const fireAdjustedFINumber = fireAdjustedAnnualExpenses * 25;

  const acaEligible = incomeAsPercentOfFPL <= 400;

  const shareUrl = buildShareUrl("/tools/fire-health-insurance", {
    age: inputs.age,
    familySize: inputs.familySize,
    annualIncome: inputs.annualIncome,
    coverageLevel: inputs.coverageLevel,
    state: inputs.state,
    tobaccoUse: inputs.tobaccoUse,
  });

  const handleCopyShare = useCallback(async () => {
    const text =
      `FIRE health insurance estimate: ${formatCurrency(annualCost)}/yr for ${coverageLevel} coverage. ` +
      `This raises my FIRE target by ${formatCurrency(fireAdjustedFINumber - baseFINumber)}. ` +
      `— via GrindStack FIRE Health Insurance Calculator`;
    await copyToClipboard(text);
  }, [annualCost, coverageLevel, fireAdjustedFINumber, baseFINumber]);

  const resultsSummary = `Annual health insurance cost: ${formatCurrency(annualCost)} (${formatCurrency(adjustedMonthlyPremium)}/month). FIRE-adjusted FI number: ${formatCurrency(fireAdjustedFINumber)} (base: ${formatCurrency(baseFINumber)}). ACA subsidy eligibility: ${acaEligible ? "potentially eligible" : "not currently eligible"}.`;

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-rose)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-rose)]10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-rose)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0016.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 002 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
            <path d="M12 5L9.04 7.96a2.17 2.17 0 000 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 013.08-.07c.83.78.83 2.13-.01 2.98l-2.07 1.95"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Health</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">FIRE Health Insurance Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate health insurance costs in early retirement</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <div className="flex flex-col gap-7">
      {/* ── Section 1: Income & Demographics ── */}
      <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
        <InputField
          label="Annual household income"
          prefix="$"
          value={inputs.annualIncome > 0 ? inputs.annualIncome.toString() : ""}
          onChange={(v) => {
            const raw = v.replace(/[^0-9.]/g, "");
            update("annualIncome", Number(raw) || 0);
          }}
          helper="Used to estimate ACA subsidy eligibility"
        />
      </div>

      <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
        <SliderInput
          label="Current age"
          value={inputs.age}
          onChange={(v) => update("age", v)}
          min={18}
          max={65}
          step={1}
          formatValue={(v) => `${v} year${v !== 1 ? "s" : ""} old`}
          helper="Monthly premiums increase with age under ACA rules"
        />
      </div>

      <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
        <SliderInput
          label="Family size"
          value={inputs.familySize}
          onChange={(v) => update("familySize", v)}
          min={1}
          max={10}
          step={1}
          formatValue={(v) => `${v} ${v === 1 ? "person" : "people"}`}
          helper={`FPL threshold: ${formatCurrency(fpl)} for your family size`}
        />
      </div>

      {/* ── Section divider ── */}
      <div className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: '200ms' }}>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
        <span className="text-xs text-[var(--color-text-secondary)]/60 uppercase tracking-widest">Coverage</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
      </div>

      <div className="animate-slide-up" style={{ animationDelay: '250ms' }}>
        <SelectField
          label="Coverage level desired"
          value={inputs.coverageLevel}
          onChange={(e) =>
            update("coverageLevel", e.target.value as FireHealthInsuranceState["coverageLevel"])
          }
          options={COVERAGE_OPTIONS}
        />
      </div>

      <div className="animate-slide-up" style={{ animationDelay: '300ms' }}>
        <SelectField
          label="State"
          value={inputs.state}
          onChange={(e) => update("state", e.target.value as FireHealthInsuranceState["state"])}
          options={STATE_OPTIONS}
          helper={
            stateMultiplier !== 1.0
              ? `${state === "CA" || state === "NY" || state === "MA" ? "Higher" : "Lower"} than average premiums`
              : "Average premium range"
          }
        />
      </div>

      {/* ── Section divider ── */}
      <div className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: '350ms' }}>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
        <span className="text-xs text-[var(--color-text-secondary)]/60 uppercase tracking-widest">Lifestyle</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
      </div>

      {/* Tobacco use toggle */}
      <div className="animate-slide-up rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-1.5" style={{ animationDelay: '400ms' }}>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-[var(--color-text-primary)]">Tobacco use</span>
          <button type="button"
            onClick={() => update("tobaccoUse", !inputs.tobaccoUse)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-300 hover:scale-105 active:scale-95 ${
              inputs.tobaccoUse ? "bg-[var(--color-primary)]" : "bg-[var(--color-primary)]/20"
            }`}
            role="switch"
            aria-checked={inputs.tobaccoUse}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-300 ${
                inputs.tobaccoUse ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Tobacco surcharges can add 50% or more to monthly premiums under ACA rules
        </p>
      </div>

      <div className="pt-2 animate-slide-up" style={{ animationDelay: '450ms' }}>
        <button type="button"
          onClick={handleCopyShare}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)] border border-[var(--color-primary)]/30 rounded-full px-4 py-2 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/5 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 shadow-sm hover:shadow-md"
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
          <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">Shares all inputs via URL</p>
        )}
      </div>
    </div>
  );

  const right = (
    <div className="flex flex-col gap-4">
      {/* Primary: Annual Health Insurance Cost */}
      <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
        <ResultCard
          label="Estimated Annual Health Insurance Cost"
          value={formatCurrency(annualCost)}
          sublabel={`${formatCurrency(adjustedMonthlyPremium)}/month for ${familySize}-person household`}
          variant="primary"
        />
      </div>

      {/* FIRE-Adjusted FI Number */}
      <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
        <ResultCard
          label="FIRE-Adjusted FI Number"
          value={formatCurrency(fireAdjustedFINumber)}
          sublabel={`Base FI: ${formatCurrency(baseFINumber)} → add ${formatCurrency(annualCost)}/yr in health costs`}
          variant="accent"
        />
      </div>

      {/* ACA Subsidy Estimate */}
      <div
        className={`animate-slide-up rounded-card p-5 text-center border transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 ${
          acaEligible ? "border-[var(--color-success)]/40 bg-[var(--color-success)]/10" : "border-[var(--color-primary)]/20 bg-[var(--color-surface)]"
        }`}
        style={{ animationDelay: '200ms' }}
      >
        <p
          className={`text-xs uppercase tracking-wider font-medium mb-2 transition-colors duration-300 ${
            acaEligible ? "text-[var(--color-success)]" : "text-[var(--color-text-primary)]"
          }`}
        >
          ACA Subsidy Estimate
        </p>
        {acaEligible ? (
          <>
            <p className="font-serif text-3xl md:text-4xl animate-count-up leading-tight mb-2 text-[var(--color-success)]">
              Potentially Eligible
            </p>
            <p className="text-xs text-[var(--color-success)] leading-relaxed">
              Enroll via your state marketplace to access subsidies. Actual subsidy depends on income, family size, and plan selection.
            </p>
          </>
        ) : (
          <>
            <p className="font-serif text-2xl md:text-3xl animate-count-up leading-tight mb-2 text-[var(--color-text-secondary)]">
              Not Currently Eligible
            </p>
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              Income above 400% FPL. Full market rates apply.
            </p>
          </>
        )}
      </div>

      {/* Monthly cost breakdown */}
      <div className="animate-slide-up rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5" style={{ animationDelay: '250ms' }}>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Monthly Cost Breakdown
        </p>
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Base premium ({coverageLevel})</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatCurrency(baseMonthlyPremium)}/mo
          </span>
        </div>
        {tobaccoUse && (
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm text-[var(--color-text-secondary)]">Tobacco surcharge (50%)</span>
            <span className="text-sm font-semibold text-[var(--color-error)] tabular-nums">
              +{formatCurrency(baseMonthlyPremium * 0.5)}/mo
            </span>
          </div>
        )}
        {stateMultiplier !== 1.0 && (
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm text-[var(--color-text-secondary)]">
              {stateMultiplier > 1 ? "State adjustment (higher)" : "State adjustment (lower)"}
            </span>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
              {stateMultiplier > 1 ? "+" : "−"}
              {formatCurrency(Math.abs(baseMonthlyPremium * (stateMultiplier - 1)))}/mo
            </span>
          </div>
        )}
        <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">Monthly total</span>
          <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
            {formatCurrency(adjustedMonthlyPremium)}/mo
          </span>
        </div>
        <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">Annual total</span>
          <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
            {formatCurrency(annualCost)}/yr
          </span>
        </div>
      </div>

      {/* Why This Matters */}
      <div className="animate-slide-up rounded-card border border-[var(--color-accent)]/30 bg-gradient-to-br from-[var(--color-accent)]/5 to-[var(--color-accent)]/10 p-5 flex flex-col gap-3 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5" style={{ animationDelay: '300ms' }}>
        <div className="flex items-start gap-2">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            className="flex-shrink-0 mt-0.5 text-[var(--color-accent)]"
            aria-hidden="true"
          >
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 4v5M8 10.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium">Why This Matters</p>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          Health insurance is the #1 unexpected expense that derails FIRE plans. When you quit
          your job to pursue early retirement, you lose employer-sponsored coverage and face
          full market rates — often{" "}
          <span className="font-semibold text-[var(--color-text-primary)]">{formatCurrency(annualCost)}/year</span>{" "}
          or more. This tool adjusts your FI number to include the true cost of coverage.
        </p>
        <div className="border-t border-[var(--color-accent)]/10 pt-3 flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs text-[var(--color-text-secondary)]">Base FI number</span>
            <span className="text-xs text-[var(--color-text-secondary)] tabular-nums">{formatCurrency(baseFINumber)}</span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs text-[var(--color-text-secondary)]">Health cost adjustment</span>
            <span className="text-xs text-[var(--color-accent)] font-semibold tabular-nums">
              +{formatCurrency(fireAdjustedFINumber - baseFINumber)}
            </span>
          </div>
          <div className="border-t border-[var(--color-accent)]/10 pt-1.5 flex items-start justify-between gap-3">
            <span className="text-xs font-semibold text-[var(--color-text-primary)]">FIRE-adjusted target</span>
            <span className="text-xs font-bold text-[var(--color-text-primary)] tabular-nums">
              {formatCurrency(fireAdjustedFINumber)}
            </span>
          </div>
        </div>
      </div>

      {/* Estimate disclaimer */}
      <p className="text-xs text-[var(--color-text-secondary)]/70 text-center animate-fade-in" style={{ animationDelay: '400ms' }}>
        All outputs are estimates, not actual insurance quotes. Consult healthcare.gov or your state marketplace for real quotes.
      </p>
    </div>
  );

  return (
    <>
      <CalculatorActions calculatorName="FIRE Health Insurance Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
