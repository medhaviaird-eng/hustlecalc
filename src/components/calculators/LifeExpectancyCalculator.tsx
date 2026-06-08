"use client";

import React, { useState, useCallback, useEffect, useMemo } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { ResultCard } from "@/components/ui/ResultCard";
import { formatNumber, formatPercent, formatYears } from "@/lib/numberFormat";
import { buildShareUrl } from "@/lib/sharing";
import { validateAge, clampNumber } from "@/lib/validation";

type Sex = "Male" | "Female" | "Intersex";
type FamilyHistory =
  | "No major issues"
  | "Parent/grandparent had heart disease or cancer"
  | "Parent died before 65"
  | "Multiple family members with serious illness";
type PersonalHealth = "Excellent" | "Good" | "Fair" | "Poor";
type ExerciseFrequency = "Daily" | "3-5 times per week" | "1-2 times per week" | "Rarely or never";

const VALID_SEX: Sex[] = ["Male", "Female", "Intersex"];
const VALID_FAMILY_HISTORY: FamilyHistory[] = [
  "No major issues",
  "Parent/grandparent had heart disease or cancer",
  "Parent died before 65",
  "Multiple family members with serious illness",
];
const VALID_HEALTH: PersonalHealth[] = ["Excellent", "Good", "Fair", "Poor"];
const VALID_EXERCISE: ExerciseFrequency[] = ["Daily", "3-5 times per week", "1-2 times per week", "Rarely or never"];

function validateEnum<T extends string>(value: string | null, validValues: T[]): T | undefined {
  if (!value) return undefined;
  return validValues.includes(value as T) ? (value as T) : undefined;
}

interface LifeExpectancyInputs {
  currentAge: number;
  biologicalSex: Sex;
  familyHistory: FamilyHistory;
  personalHealth: PersonalHealth;
  bmi: number;
  exerciseFrequency: ExerciseFrequency;
  retirementAge?: number;
}

const DEFAULTS: LifeExpectancyInputs = {
  currentAge: 35,
  biologicalSex: "Male",
  familyHistory: "No major issues",
  personalHealth: "Good",
  bmi: 25,
  exerciseFrequency: "3-5 times per week",
  retirementAge: 65,
};

function parseFromSearchParams(): Partial<LifeExpectancyInputs> {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  return {
    currentAge: params.has("currentAge") ? validateAge(Number(params.get("currentAge"))) : undefined,
    biologicalSex: validateEnum(params.get("biologicalSex"), VALID_SEX),
    familyHistory: validateEnum(params.get("familyHistory"), VALID_FAMILY_HISTORY),
    personalHealth: validateEnum(params.get("personalHealth"), VALID_HEALTH),
    bmi: params.has("bmi") ? clampNumber(Number(params.get("bmi")), 15, 45) : undefined,
    exerciseFrequency: validateEnum(params.get("exerciseFrequency"), VALID_EXERCISE),
    retirementAge: params.has("retirementAge") ? validateAge(Number(params.get("retirementAge"))) : undefined,
  };
}

const SEX_OPTIONS = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
  { value: "Intersex", label: "Intersex" },
];

const FAMILY_OPTIONS: { value: FamilyHistory; label: string }[] = [
  { value: "No major issues", label: "No major issues" },
  { value: "Parent/grandparent had heart disease or cancer", label: "Parent/grandparent had heart disease or cancer" },
  { value: "Parent died before 65", label: "Parent died before 65" },
  { value: "Multiple family members with serious illness", label: "Multiple family members with serious illness" },
];

const HEALTH_OPTIONS: { value: PersonalHealth; label: string }[] = [
  { value: "Excellent", label: "Excellent (exercise daily, non-smoker)" },
  { value: "Good", label: "Good (exercise weekly, non-smoker)" },
  { value: "Fair", label: "Fair (some exercise)" },
  { value: "Poor", label: "Poor (sedentary, smoker or former smoker)" },
];

const EXERCISE_OPTIONS: { value: ExerciseFrequency; label: string }[] = [
  { value: "Daily", label: "Daily" },
  { value: "3-5 times per week", label: "3–5 times per week" },
  { value: "1-2 times per week", label: "1–2 times per week" },
  { value: "Rarely or never", label: "Rarely or never" },
];

export function LifeExpectancyCalculator() {
  const [inputs, setInputs] = useState<LifeExpectancyInputs>(() => {
    const url = parseFromSearchParams();
    return { ...DEFAULTS, ...url };
  });

  useEffect(() => {
    const url = buildShareUrl("/tools/life-expectancy", inputs);
    window.history.replaceState(null, "", url);
  }, [inputs]);

  const set = useCallback(
    <K extends keyof LifeExpectancyInputs>(key: K, value: LifeExpectancyInputs[K]) => {
      setInputs((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // -- Calculations -------------------------------------------------------------

  const { estimatedLE, lowEstimate, highEstimate, yearsInRetirement, adjustments } =
    useMemo(() => {
      const { biologicalSex, familyHistory, personalHealth, bmi, exerciseFrequency, currentAge, retirementAge } =
        inputs;

      // Base life expectancy (UK ONS 2024-26 averages)
      // Source: ONS Life Expectancy tables, 2024-26
      const baseLE = biologicalSex === "Male" ? 81 : biologicalSex === "Female" ? 87 : 82;

      // Family history adjustment
      const familyAdj =
        familyHistory === "No major issues"
          ? 0
          : familyHistory === "Parent/grandparent had heart disease or cancer"
          ? -3
          : familyHistory === "Parent died before 65"
          ? -6
          : -8;

      // Health adjustment
      const healthAdj =
        personalHealth === "Excellent"
          ? 3
          : personalHealth === "Good"
          ? 0
          : personalHealth === "Fair"
          ? -3
          : -7;

      // BMI adjustment
      const bmiAdj = bmi < 18.5 ? -1 : bmi < 25 ? 0 : bmi < 30 ? -2 : -4;

      // Exercise adjustment
      const exerciseAdj =
        exerciseFrequency === "Daily"
          ? 3
          : exerciseFrequency === "3-5 times per week"
          ? 2
          : exerciseFrequency === "1-2 times per week"
          ? 0
          : -3;

      const estimated = Math.max(50, Math.round(baseLE + familyAdj + healthAdj + bmiAdj + exerciseAdj));
      const low = Math.max(50, estimated - 8);
      const high = estimated + 8;

      const yrsRetirement =
        retirementAge && retirementAge >= currentAge
          ? Math.max(0, estimated - retirementAge)
          : null;

      const adjustments = [
        { label: "Biological sex", value: biologicalSex === "Male" ? "+0 yrs" : biologicalSex === "Female" ? "+6 yrs" : "+1 yr" },
        { label: "Family history", value: familyAdj === 0 ? "No impact" : `${familyAdj} yrs` },
        { label: "Personal health", value: healthAdj === 0 ? "No impact" : healthAdj > 0 ? `+${healthAdj} yrs` : `${healthAdj} yrs` },
        { label: "BMI", value: bmiAdj === 0 ? "No impact" : `${bmiAdj} yrs` },
        { label: "Exercise", value: exerciseAdj === 0 ? "No impact" : exerciseAdj > 0 ? `+${exerciseAdj} yrs` : `${exerciseAdj} yrs` },
      ];

      return { estimatedLE: estimated, lowEstimate: low, highEstimate: high, yearsInRetirement: yrsRetirement, adjustments };
    }, [inputs]);

  // -- Range bar ----------------------------------------------------------------
  const barMin = Math.max(50, estimatedLE - 20);
  const barMax = estimatedLE + 20;
  const lowPct = ((lowEstimate - barMin) / (barMax - barMin)) * 100;
  const highPct = ((highEstimate - barMin) / (barMax - barMin)) * 100;
  const estimatePct = ((estimatedLE - barMin) / (barMax - barMin)) * 100;

  // -- Header -------------------------------------------------------------------
  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-rose)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-rose)]10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-rose)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Health</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Life Expectancy Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Estimate your life expectancy based on health factors</p>
        </div>
      </div>
    </div>
  );

  // -- Left (inputs) ------------------------------------------------------------
  const left = (
    <>
      {/* Disclaimer banner */}
      <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4 flex items-start gap-3">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="flex-shrink-0 mt-0.5 text-[var(--color-warning)]" aria-hidden="true">
          <path d="M9 2L16 15H2L9 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9 7v4M9 13.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <p className="text-sm text-[var(--color-warning)] leading-relaxed">
          <strong>Estimate only — not medical advice.</strong> This calculator uses simplified
          actuarial factors and does not constitute personalised health or longevity guidance.
          Consult a qualified medical or financial professional for individualised advice.
        </p>
      </div>

      {/* Input section */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-2xl p-6 space-y-6">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)]">Your Details</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <InputField
            label="Current age"
            suffix="yrs"
            value={inputs.currentAge}
            onChange={(v) => set("currentAge", Number(v))}
            min={18}
            max={90}
          />
          <SelectField
            label="Biological sex at birth"
            options={SEX_OPTIONS}
            value={inputs.biologicalSex}
            onChange={(e) => set("biologicalSex", e.target.value as Sex)}
          />
          <SelectField
            label="Family history"
            options={FAMILY_OPTIONS}
            value={inputs.familyHistory}
            onChange={(e) => set("familyHistory", e.target.value as FamilyHistory)}
            helper="Select the option that best describes your family health history"
          />
          <SelectField
            label="Personal health"
            options={HEALTH_OPTIONS}
            value={inputs.personalHealth}
            onChange={(e) => set("personalHealth", e.target.value as PersonalHealth)}
          />
          <InputField
            label="BMI"
            suffix=""
            value={inputs.bmi}
            onChange={(v) => set("bmi", Number(v))}
            min={15}
            max={45}
            helper="Healthy range: 18.5–24.9"
          />
          <SelectField
            label="Exercise frequency"
            options={EXERCISE_OPTIONS}
            value={inputs.exerciseFrequency}
            onChange={(e) => set("exerciseFrequency", e.target.value as ExerciseFrequency)}
          />
          <InputField
            label="Expected retirement age (optional)"
            suffix="yrs"
            value={inputs.retirementAge ?? ""}
            onChange={(v) => set("retirementAge", v === "" ? undefined : Number(v))}
            helper="Used to estimate years in retirement"
          />
        </div>
      </div>
    </>
  );

  // -- Right (results) ----------------------------------------------------------
  const right = (
    <>
      {/* Main results */}
      <ResultCard
        label="Estimated Life Expectancy"
        value={`${estimatedLE} yrs`}
        sublabel={`Range: ${lowEstimate}–${highEstimate} years`}
        variant="primary"
        className="w-full"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {yearsInRetirement !== null ? (
          <ResultCard
            label="Years in Retirement"
            value={`${yearsInRetirement} yrs`}
            sublabel={`Based on retirement at age ${inputs.retirementAge}`}
            variant="accent"
          />
        ) : (
          <ResultCard
            label="Years in Retirement"
            value="—"
            sublabel="Enter your expected retirement age above"
            variant="neutral"
          />
        )}
        <ResultCard
          label="Low Estimate"
          value={`${lowEstimate} yrs`}
          sublabel="Pessimistic scenario (-8 yrs)"
          variant="neutral"
        />
      </div>

      {/* Years to milestones */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-2xl p-6 space-y-5">
        <div>
          <h3 className="font-serif text-lg text-[var(--color-text-primary)] mb-1">Years to Key Milestones</h3>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Based on your estimated life expectancy of <strong>{estimatedLE} years</strong>, see when
            you might reach important financial and life milestones.
          </p>
        </div>

        {/* Milestone timeline */}
        <div className="relative">
          {/* Timeline track */}
          <div className="relative h-2 bg-[var(--color-primary)]/10 rounded-full overflow-hidden">
            <div
              className="absolute top-0 left-0 h-full bg-[var(--color-primary)]/40 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, ((inputs.currentAge) / estimatedLE) * 100)}%` }}
            />
            {/* Current age marker */}
            <div
              className="absolute top-1/2 w-4 h-4 bg-[var(--color-primary)] rounded-full shadow -translate-y-1/2 -translate-x-2"
              style={{ left: `${((inputs.currentAge) / estimatedLE) * 100}%` }}
              title={`You are here: age ${inputs.currentAge}`}
            />
            {/* Life expectancy marker */}
            <div
              className="absolute top-1/2 w-4 h-4 bg-[var(--color-accent)] rounded-full shadow -translate-y-1/2 -translate-x-2"
              style={{ left: "100%" }}
              title={`End of estimate: age ${estimatedLE}`}
            />
          </div>

          {/* Milestones */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
            {[
              {
                label: "Retirement",
                age: inputs.retirementAge && inputs.retirementAge >= inputs.currentAge ? inputs.retirementAge : null,
                icon: "✈️",
                desc: inputs.retirementAge ? `Age ${inputs.retirementAge}` : "Enter retirement age",
                highlight: true,
              },
              {
                label: "State Pension Age (UK)",
                age: (() => {
                  const currentYear = new Date().getFullYear();
                  const birthYear = currentYear - inputs.currentAge;
                  if (birthYear >= 1978) return 68;
                  if (birthYear >= 1977) return 67;
                  if (birthYear >= 1960) return 66;
                  return 65;
                })(),
                icon: "🏛️",
                desc: "UK State Pension",
                highlight: false,
              },
              {
                label: "Life Expectancy",
                age: estimatedLE,
                icon: "⏳",
                desc: `Central estimate`,
                highlight: false,
              },
            ].map((milestone) => {
              const yearsAway = milestone.age && milestone.age > inputs.currentAge
                ? milestone.age - inputs.currentAge
                : milestone.age !== null && milestone.age <= inputs.currentAge
                ? 0
                : null;
              return (
                <div key={milestone.label} className="flex flex-col items-center text-center">
                  <div className="text-2xl mb-1">{milestone.icon}</div>
                  <p className="text-xs font-semibold text-[var(--color-text-primary)]">{milestone.label}</p>
                  <p className="font-serif text-xl text-[var(--color-text-primary)] mt-1">
                    {milestone.age !== null ? `Age ${milestone.age}` : "—"}
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">{milestone.desc}</p>
                  {yearsAway !== null && yearsAway > 0 && (
                    <p className="text-xs font-medium text-[var(--color-accent)] mt-1">
                      {yearsAway} {yearsAway === 1 ? "year" : "years"} away
                    </p>
                  )}
                  {yearsAway === 0 && milestone.highlight && (
                    <p className="text-xs font-medium text-[var(--color-success)] mt-1">You are here</p>
                  )}
                  {milestone.age !== null && milestone.age <= inputs.currentAge && (
                    <p className="text-xs font-medium text-[var(--color-text-secondary)] mt-1">Reached</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Timeline legend */}
          <div className="flex items-center justify-center gap-6 mt-4 text-xs text-[var(--color-text-secondary)]">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-[var(--color-primary)] rounded-full" />
              <span>You are here</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-[var(--color-accent)] rounded-full" />
              <span>End of estimate</span>
            </div>
          </div>
        </div>
      </div>

      {/* Range bar */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-2xl p-6 space-y-4">
        <h3 className="font-serif text-lg text-[var(--color-text-primary)]">Life Expectancy Range</h3>
        <div className="relative">
          {/* Track */}
          <div className="relative h-4 bg-[var(--color-primary)]/10 rounded-full overflow-hidden">
            {/* Range fill */}
            <div
              className="absolute top-0 h-full bg-[var(--color-primary)]/30 rounded-full transition-all duration-300"
              style={{ left: `${lowPct}%`, width: `${highPct - lowPct}%` }}
            />
            {/* Estimate marker */}
            <div
              className="absolute top-1/2 w-3 h-3 bg-[var(--color-primary)] rounded-full shadow-md -translate-y-1/2 -translate-x-1.5"
              style={{ left: `${estimatePct}%` }}
              title={`${estimatedLE} years`}
            />
          </div>
          {/* Labels */}
          <div className="flex justify-between mt-2">
            <span className="text-xs text-[var(--color-text-secondary)]">{barMin} yrs</span>
            <span className="text-xs text-[var(--color-text-secondary)] font-medium">You are here at {inputs.currentAge}</span>
            <span className="text-xs text-[var(--color-text-secondary)]">{barMax} yrs</span>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs text-[var(--color-text-secondary)]">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 bg-[var(--color-primary)]/30 rounded-full" />
            <span>Estimated range</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 bg-[var(--color-primary)] rounded-full" />
            <span>Central estimate</span>
          </div>
        </div>
      </div>

      {/* Key factors */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-2xl p-6 space-y-3">
        <h3 className="font-serif text-lg text-[var(--color-text-primary)]">Factors Affecting Your Estimate</h3>
        <p className="text-sm text-[var(--color-text-secondary)]">
          How each factor adjusts your base life expectancy of{" "}
          <strong>{inputs.biologicalSex === "Male" ? "81" : inputs.biologicalSex === "Female" ? "87" : "82"} years</strong>:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {adjustments.map((adj) => (
            <div
              key={adj.label}
              className="flex items-center justify-between bg-[var(--color-primary)]/5 rounded-[6px] px-4 py-2.5"
            >
              <span className="text-sm text-[var(--color-text-primary)]">{adj.label}</span>
              <span
                className={`text-sm font-semibold ${
                  adj.value === "No impact" || adj.value === "+0 yrs"
                    ? "text-[var(--color-text-secondary)]"
                    : adj.value.startsWith("+")
                    ? "text-[var(--color-success)]"
                    : "text-[var(--color-error)]"
                }`}
              >
                {adj.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Disclaimer card */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-2xl p-6 space-y-2">
        <div className="flex items-start gap-3">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="flex-shrink-0 mt-0.5" aria-hidden="true">
            <circle cx="9" cy="9" r="7.5" stroke="var(--color-text-[var(--color-text-secondary)])" strokeWidth="1.25" />
            <path d="M9 5v4M9 11v1" stroke="var(--color-text-[var(--color-text-secondary)])" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <div className="space-y-1.5">
            <p className="font-semibold text-[var(--color-text-primary)] text-sm">Important Disclaimer</p>
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              This estimate is based on simplified actuarial averages and population-level health
              research. It does not account for individual medical conditions, genetics, access to
              healthcare, socioeconomic factors, or other personal circumstances. This tool is for
              planning purposes only and does not constitute medical, financial, or longevity advice.
              Please consult a qualified healthcare or financial professional for personalised guidance.
            </p>
          </div>
        </div>
      </div>
    </>
  );

  const resultsSummary = `Life Expectancy: ${estimatedLE} yrs (Range: ${lowEstimate}–${highEstimate}) | Years in Retirement: ${yearsInRetirement !== null ? yearsInRetirement : "—"} | Sex: ${inputs.biologicalSex} | BMI: ${inputs.bmi} | Health: ${inputs.personalHealth}`;

  return (
    <>
      <CalculatorActions calculatorName="Life Expectancy Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={header}
        left={left}
        right={right}
        headerDelay={0}
        leftStartDelay={0}
        leftDelayStep={50}
        rightStartDelay={0}
        rightDelayStep={50}
      />
    </>
  );
}
