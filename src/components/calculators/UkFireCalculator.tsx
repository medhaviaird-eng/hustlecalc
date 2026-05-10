"use client";

import { useState, useMemo, useCallback } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { ISA_LIMITS, STATE_PENSION } from "@/lib/uk-tax-data";
import { formatPercent } from "@/lib/numberFormat";
import { validateCurrency } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";

interface FireInputs {
  currentAge: number;
  currentSavings: number;
  monthlyContribution: number;
  annualExpenses: number;
  targetRetirementAge: number;
  withdrawalRate: number;
  isaBalance: number;
  pensionBalance: number;
  otherInvestments: number;
  salary: number;
  employerPensionPct: number;
  statePensionAge: number;
  annualSalaryGrowth: number;
  investmentReturn: number;
  inflationRate: number;
}

const DEFAULTS: FireInputs = {
  currentAge: 30,
  currentSavings: 30000,
  monthlyContribution: 1000,
  annualExpenses: 30000,
  targetRetirementAge: 55,
  withdrawalRate: 0.04,
  isaBalance: 15000,
  pensionBalance: 20000,
  otherInvestments: 5000,
  salary: 50000,
  employerPensionPct: 5,
  statePensionAge: 67,
  annualSalaryGrowth: 0.03,
  investmentReturn: 0.06,
  inflationRate: 0.025,
};

function computeStatePensionAge(yearOfBirth: number): number {
  if (yearOfBirth >= 1978) return 68;
  if (yearOfBirth >= 1960) return 67;
  if (yearOfBirth >= 1954) return 66;
  return 66;
}

function projectFire(
  currentAge: number,
  targetRetirementAge: number,
  currentSavings: number,
  isaBalance: number,
  pensionBalance: number,
  otherInvestments: number,
  monthlyContribution: number,
  annualExpenses: number,
  withdrawalRate: number,
  employerPensionPct: number,
  salary: number,
  annualSalaryGrowth: number,
  investmentReturn: number,
  inflationRate: number,
  statePensionAge: number
) {
  const statePensionWeekly = STATE_PENSION.fullNewStatePension;
  const statePensionAnnual = statePensionWeekly * 52;
  const isaAnnualAllowance = ISA_LIMITS.stocksAndShares;

  const fiNumber = annualExpenses / Math.max(0.001, withdrawalRate);
  const results: Array<{
    age: number; year: number; totalAssets: number; isa: number;
    pension: number; other: number; passiveIncome: number; phase: string;
  }> = [];

  let isa = isaBalance;
  let pension = pensionBalance;
  let other = otherInvestments;
  let monthlyInc = monthlyContribution;
  let currentSalary = salary;

  for (let age = currentAge; age <= 100; age++) {
    const year = age - currentAge;
    const totalAssets = isa + pension + other;
    const passiveIncome = totalAssets * Math.max(0.001, withdrawalRate);
    const fiNumCurrent = annualExpenses * Math.pow(1 + Math.max(0, inflationRate), year);

    let phase = "accumulation";
    if (age >= targetRetirementAge) phase = "early_retirement";
    if (age >= statePensionAge) phase = "state_pension";

    results.push({ age, year, totalAssets, isa, pension, other, passiveIncome, phase });

    if (age === 100) break;

    isa = isa * (1 + investmentReturn);
    pension = pension * (1 + investmentReturn);
    other = other * (1 + investmentReturn);

    const employerContrib = currentSalary * employerPensionPct;

    if (age < targetRetirementAge) {
      const annualContrib = monthlyInc * 12;
      const totalAnnualInvested = annualContrib + employerContrib;
      const pensionPortion = Math.min(totalAnnualInvested, 60000);
      const isaPortion = Math.max(0, totalAnnualInvested - pensionPortion);

      pension += pensionPortion;
      isa += isaPortion;

      currentSalary = currentSalary * (1 + annualSalaryGrowth);
      monthlyInc = monthlyInc * (1 + annualSalaryGrowth);
    } else {
      const needed = fiNumCurrent;
      let remaining = needed;

      const fromIsa = Math.min(isa, remaining);
      isa -= fromIsa;
      remaining -= fromIsa;

      const fromOther = Math.min(other, remaining);
      other -= fromOther;
      remaining -= fromOther;

      if (age >= 55) {
        const fromPension = Math.min(pension, remaining);
        pension -= fromPension;
        remaining -= fromPension;
      }

      if (age >= statePensionAge) {
        Math.min(statePensionAnnual, Math.max(0, remaining));
      }

      currentSalary = 0;
      monthlyInc = 0;
    }
  }

  return { fiNumber, results, statePensionAnnual };
}

function findFireAge(results: ReturnType<typeof projectFire>["results"], fiNumber: number): number {
  const fireYear = results.findIndex((r) => r.totalAssets >= fiNumber);
  return fireYear >= 0 ? results[fireYear].age : 999;
}

const PHASE_LABEL: Record<string, string> = {
  accumulation: "Saving Phase",
  early_retirement: "ISA Bridge",
  state_pension: "State Pension +",
};

const PHASE_COLOR: Record<string, string> = {
  accumulation: "bg-blue-500",
  early_retirement: "bg-purple-500",
  state_pension: "bg-green-500",
};

export function UkFireCalculator() {
  const [inputs, setInputs] = useState<FireInputs>(DEFAULTS);
  const [showDetail, setShowDetail] = useState(false);

  const update = useCallback(<K extends keyof FireInputs>(key: K, value: FireInputs[K]) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  const statePensionAge = useMemo(
    () => computeStatePensionAge(new Date().getFullYear() - inputs.currentAge),
    [inputs.currentAge]
  );

  const { fiNumber, results, statePensionAnnual } = useMemo(
    () =>
      projectFire(
        inputs.currentAge, inputs.targetRetirementAge, inputs.currentSavings,
        inputs.isaBalance, inputs.pensionBalance, inputs.otherInvestments,
        inputs.monthlyContribution, inputs.annualExpenses, inputs.withdrawalRate,
        inputs.employerPensionPct / 100, inputs.salary, inputs.annualSalaryGrowth,
        inputs.investmentReturn, inputs.inflationRate, statePensionAge
      ),
    [inputs, statePensionAge]
  );

  const fireAge = findFireAge(results, fiNumber);
  const yearsToFire = fireAge - inputs.currentAge;
  const reachedFire = yearsToFire > 0 && yearsToFire < 100;
  const fireUnlikely = yearsToFire >= 100;

  const netWorthAtRetirement = results.find((r) => r.age === inputs.targetRetirementAge)?.totalAssets ?? 0;
  const passiveIncomeAtRetirement = netWorthAtRetirement * inputs.investmentReturn;
  const currentNetworth = inputs.isaBalance + inputs.pensionBalance + inputs.otherInvestments;
  const progressPct = fiNumber > 0 && Number.isFinite(fiNumber) ? Math.min(1, currentNetworth / fiNumber) : 0;

  const milestones = useMemo(() => {
    const ages = [55, 57, 60, 65, statePensionAge, 75, 90];
    return ages
      .filter((a) => a > inputs.currentAge && a <= 100)
      .map((age) => {
        const r = results.find((x) => x.age === age);
        return r ? { age, totalAssets: r.totalAssets, passiveIncome: r.passiveIncome, phase: r.phase } : null;
      })
      .filter(Boolean) as Array<{ age: number; totalAssets: number; passiveIncome: number; phase: string }>;
  }, [results, inputs.currentAge, statePensionAge]);

  const resultsSummary = `Net worth: ${formatGBP(currentNetworth)} | FIRE number: ${formatGBP(Math.round(fiNumber))} | Years to FIRE: ${reachedFire ? "Achieved" : fireUnlikely ? "100+" : `${yearsToFire} years`} | Target age: ${fireAge}`;

  return (
    <>
      <CalculatorActions calculatorName="UK FIRE Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-amber-500/10 border border-primary/15 p-6">
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
            <div className="absolute top-4 right-4 w-2 h-2 bg-amber-500/30 rounded-full" />
            <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center shadow-lg shadow-primary/20">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <path d="M12 2L2 7l10 5 10-5-10-5z" />
                  <path d="M2 17l10 5 10-5" />
                  <path d="M2 12l10 5 10-5" />
                </svg>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-secondary mb-1">Financial Independence</p>
                <h2 className="font-serif text-2xl text-primary mb-1">UK FIRE Calculator</h2>
                <p className="text-sm text-secondary leading-relaxed">Plan your path to financial independence with UK state pension and ISA bridge strategies</p>
              </div>
            </div>
          </div>
        }
        left={
          <>
            {/* Personal Details */}
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0112 0v2"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Personal Details</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InputField
                  label="Current age"
                  suffix="yrs"
                  value={inputs.currentAge.toString()}
                  onChange={(v) => {
                    const n = parseInt(v.replace(/[^0-9]/g, "")) || 18;
                    update("currentAge", Math.max(16, Math.min(80, n)));
                  }}
                />
                <InputField
                  label="Target retirement age"
                  suffix="yrs"
                  value={inputs.targetRetirementAge.toString()}
                  onChange={(v) => {
                    const n = parseInt(v.replace(/[^0-9]/g, "")) || 55;
                    update("targetRetirementAge", Math.max(inputs.currentAge + 1, Math.min(100, n)));
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InputField
                  label="Gross annual salary"
                  prefix="£"
                  value={inputs.salary.toString()}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9]/g, "");
                    update("salary", validateCurrency(parseInt(raw) || 0, 1_000_000));
                  }}
                />
                <InputField
                  label="Annual expenses"
                  prefix="£"
                  value={inputs.annualExpenses.toString()}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9]/g, "");
                    update("annualExpenses", validateCurrency(parseInt(raw) || 0, 1_000_000));
                  }}
                />
              </div>
              <SliderInput
                label="Employer pension contribution"
                value={inputs.employerPensionPct}
                onChange={(v) => update("employerPensionPct", v)}
                min={0}
                max={15}
                step={1}
                formatValue={(v) => `${v}%`}
              />
            </div>

            {/* Current Assets */}
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Current Assets</p>
              </div>
              {[
                { key: "isaBalance" as keyof FireInputs, label: "ISA balance" },
                { key: "pensionBalance" as keyof FireInputs, label: "Pension balance" },
                { key: "otherInvestments" as keyof FireInputs, label: "Other investments" },
                { key: "monthlyContribution" as keyof FireInputs, label: "Monthly contribution" },
              ].map(({ key, label }) => (
                <InputField
                  key={key}
                  label={label}
                  prefix={key !== "monthlyContribution" ? "£" : "£"}
                  value={String(inputs[key])}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9]/g, "");
                    update(key, validateCurrency(parseInt(raw) || 0, key === "monthlyContribution" ? 100_000 : 10_000_000));
                  }}
                />
              ))}
            </div>

            {/* Assumptions */}
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Assumptions</p>
              </div>
              {([
                { key: "investmentReturn" as keyof FireInputs, label: "Annual investment return", min: 1, max: 12, step: 0.5 },
                { key: "inflationRate" as keyof FireInputs, label: "Inflation rate", min: 0, max: 6, step: 0.5 },
                { key: "annualSalaryGrowth" as keyof FireInputs, label: "Annual salary growth", min: 0, max: 8, step: 0.5 },
                { key: "withdrawalRate" as keyof FireInputs, label: "Safe withdrawal rate", min: 2, max: 6, step: 0.25, displayMult: 100 },
              ] as Array<{ key: keyof FireInputs; label: string; min: number; max: number; step: number; displayMult?: number }>).map(({ key, label, min, max, step, displayMult }) => (
                <SliderInput
                  key={key}
                  label={label}
                  value={Math.round(inputs[key] * (displayMult ?? 100))}
                  onChange={(v) => update(key, v / (displayMult ?? 100))}
                  min={min}
                  max={max}
                  step={step}
                  formatValue={(v) => `${v}%`}
                />
              ))}
              <div className="bg-amber-50/80 border border-amber-200/60 rounded-card p-3">
                <p className="text-xs text-amber-800">
                  <strong>UK State Pension Age:</strong> Estimated {statePensionAge} based on your current age. New State Pension is {formatGBP(STATE_PENSION.fullNewStatePension)}/week ({formatGBP(STATE_PENSION.fullNewStatePension * 52)}/year). Pension access is currently age 55 (rising to 57 from April 2028).
                </p>
              </div>
            </div>

            {/* Phase explanation */}
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">UK-Specific FIRE Phases</p>
              </div>
              <div className="space-y-2 text-xs text-secondary">
                {[
                  { color: "bg-blue-500", label: "Accumulation", desc: "Saving and investing. ISA and pension contributions grow tax-efficiently." },
                  { color: "bg-purple-500", label: "ISA Bridge (55-57+)", desc: "Withdraw from ISA first. Pension locked until age 55 (57 from 2028). ISA is tax-free and flexible." },
                  { color: "bg-green-500", label: "State Pension", desc: `From age ${statePensionAge}, receive ${formatGBP(STATE_PENSION.fullNewStatePension)}/week. Top-up private pension withdrawals with state pension.` },
                ].map(({ color, label, desc }) => (
                  <div key={label} className="flex items-start gap-2">
                    <div className={`w-2 h-2 rounded-full ${color} mt-1.5 flex-shrink-0`}/>
                    <p><strong>{label}:</strong> {desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        }
        right={
          <>
            <ResultCard
              label={reachedFire ? "FIRE Achieved" : fireUnlikely ? "FIRE Unlikely" : "Years to FIRE"}
              value={reachedFire ? `Age ${fireAge}` : fireUnlikely ? "100+ yrs" : `${yearsToFire} years`}
              sublabel={
                reachedFire
                  ? `Net worth reaches ${formatGBP(Math.round(fiNumber))} at age ${fireAge}`
                  : `Your FIRE number: ${formatGBP(Math.round(fiNumber))} in today&apos;s money`
              }
              variant={reachedFire ? "accent" : fireUnlikely ? "neutral" : "primary"}
            />

            {/* Key numbers */}
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">FIRE Number</p>
              </div>
              {[
                { label: `Target (expenses / ${Math.round(inputs.withdrawalRate * 100)}%)`, value: formatGBP(Math.round(fiNumber)) },
                { label: "Current net worth", value: formatGBP(currentNetworth) },
                { label: "Progress", value: formatPercent(progressPct) },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">{label}</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">{value}</span>
                </div>
              ))}
              <div className="w-full bg-primary/10 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(100, progressPct * 100)}%` }}
                />
              </div>
            </div>

            {/* Milestone projections */}
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Net Worth Milestones</p>
              </div>
              {milestones.slice(0, 6).map((m) => (
                <div key={m.age} className="flex items-center justify-between gap-3 group hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all duration-200">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${PHASE_COLOR[m.phase] ?? "bg-gray-400"}`} />
                    <span className="text-sm text-secondary">Age {m.age}</span>
                    <span className="text-xs text-secondary/60">({PHASE_LABEL[m.phase] ?? m.phase})</span>
                  </div>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(m.totalAssets))}</span>
                </div>
              ))}
            </div>

            {/* Passive income at retirement */}
            <div className="rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/5 via-surface to-accent/0 p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>
                <p className="text-xs uppercase tracking-wider text-accent font-medium">Passive Income at Retirement</p>
              </div>
              {[
                { label: `Projected net worth at ${inputs.targetRetirementAge}`, value: formatGBP(Math.round(netWorthAtRetirement)) },
                { label: `Passive income (${Math.round(inputs.investmentReturn * 100)}%)`, value: `${formatGBP(Math.round(passiveIncomeAtRetirement))}/yr`, color: "text-green-700" },
                { label: `State pension (from ${statePensionAge})`, value: `${formatGBP(Math.round(statePensionAnnual))}/yr`, color: "text-green-700" },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">{label}</span>
                  <span className={`text-sm font-semibold tabular-nums ${color || "text-primary"}`}>{value}</span>
                </div>
              ))}
              <div className="border-t border-accent/20 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Total retirement income</span>
                <span className="text-sm font-bold text-green-700 tabular-nums">
                  {formatGBP(Math.round(passiveIncomeAtRetirement + (inputs.targetRetirementAge >= statePensionAge ? statePensionAnnual : 0)))}/yr
                </span>
              </div>
            </div>

            {/* ISA bridge */}
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><path d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">ISA Bridge Strategy</p>
              </div>
              {[
                { label: "ISA accessible", value: "Age 18+ (anytime)" },
                { label: "Pension accessible", value: "Age 55 (57 from 2028)" },
                { label: "State pension age", value: `Age ${statePensionAge}` },
                { label: "25% tax-free pension lump", value: formatGBP(Math.round(netWorthAtRetirement * 0.25)), color: "text-green-700" },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">{label}</span>
                  <span className={`text-sm font-semibold tabular-nums ${color || "text-primary"}`}>{value}</span>
                </div>
              ))}
            </div>
          </>
        }
      />

      {/* Detailed year-by-year table */}
      {showDetail && (
        <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-6 hover:border-primary/30 hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Year-by-Year Projection</p>
            </div>
            <span className="text-xs text-secondary">Inflation-adjusted expenses target: {formatGBP(Math.round(fiNumber))}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-primary/10">
                  <th className="text-left py-2 px-3 text-secondary font-medium">Age</th>
                  <th className="text-right py-2 px-3 text-secondary font-medium">ISA</th>
                  <th className="text-right py-2 px-3 text-secondary font-medium">Pension</th>
                  <th className="text-right py-2 px-3 text-secondary font-medium">Other</th>
                  <th className="text-right py-2 px-3 text-secondary font-medium">Total</th>
                  <th className="text-right py-2 px-3 text-secondary font-medium">Passive</th>
                  <th className="text-left py-2 px-3 text-secondary font-medium">Phase</th>
                </tr>
              </thead>
              <tbody>
                {results.filter((_, i) => i % 5 === 0 || i === results.length - 1).map((r) => (
                  <tr key={r.age} className="border-b border-primary/5 hover:bg-primary/5 transition-colors">
                    <td className="py-2 px-3 text-primary font-medium">{r.age}</td>
                    <td className="text-right py-2 px-3 text-primary tabular-nums">{formatGBP(Math.round(r.isa))}</td>
                    <td className="text-right py-2 px-3 text-primary tabular-nums">{formatGBP(Math.round(r.pension))}</td>
                    <td className="text-right py-2 px-3 text-primary tabular-nums">{formatGBP(Math.round(r.other))}</td>
                    <td className="text-right py-2 px-3 font-semibold text-primary tabular-nums">{formatGBP(Math.round(r.totalAssets))}</td>
                    <td className="text-right py-2 px-3 text-green-700 tabular-nums">{formatGBP(Math.round(r.passiveIncome))}</td>
                    <td className="py-2 px-3">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-white text-xs ${PHASE_COLOR[r.phase] ?? "bg-gray-400"}`}>
                        {PHASE_LABEL[r.phase] ?? r.phase}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex justify-center">
        <button
          onClick={() => setShowDetail(!showDetail)}
          className="inline-flex items-center gap-2 text-sm text-primary font-medium border border-primary/20 bg-surface px-5 py-2.5 rounded-full hover:border-primary/40 hover:bg-primary/5 hover:shadow-md active:scale-95 transition-all duration-200"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`transition-transform duration-300 ${showDetail ? "rotate-90" : ""}`}>
            <path d="M9 18l6-6-6-6"/>
          </svg>
          {showDetail ? "Hide Details" : "Show Year-by-Year Detail"}
        </button>
      </div>
    </>
  );
}
