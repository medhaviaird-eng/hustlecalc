"use client";

import { useState, useMemo, useCallback } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { ISA_LIMITS, STATE_PENSION, PENSION_ANNUAL_ALLOWANCE, PENSION_ALLOWANCE_TAPER_THRESHOLD, PENSION_ALLOWANCE_TAPER_MIN } from "@/lib/uk-tax-data";
import { formatCurrency, formatPercent } from "@/lib/numberFormat";
import { validateCurrency, clampNumber } from "@/lib/validation";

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

function computeStatePensionAge(yearOfBirth: number, isMale: boolean): number {
  // UK State Pension age: 66 for those born between Oct 1954 and Oct 1960
  // 67 for those born between Oct 1960 and Oct 1977
  // 68 for those born after Oct 1977 (已开始逐步提高)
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
  // ISA annual allowance (stocks & shares)
  const isaAnnualAllowance = ISA_LIMITS.stocksAndShares;

  const fiNumber = annualExpenses / Math.max(0.001, withdrawalRate);
  const results: Array<{
    age: number;
    year: number;
    totalAssets: number;
    isa: number;
    pension: number;
    other: number;
    networth: number;
    passiveIncome: number;
    phase: string;
  }> = [];

  let isa = isaBalance;
  let pension = pensionBalance;
  let other = otherInvestments;
  let monthlyInc = monthlyContribution;
  let currentSalary = salary;

  for (let age = currentAge; age <= 100; age++) {
    const year = age - currentAge;
    const totalAssets = isa + pension + other;
    // Passive income = safe annual withdrawal from portfolio (not raw investment return)
    const passiveIncome = totalAssets * Math.max(0.001, withdrawalRate);
    const fiNumCurrent = annualExpenses * Math.pow(1 + Math.max(0, inflationRate), year);

    let phase = "accumulation";
    if (age >= targetRetirementAge) phase = "early_retirement";
    if (age >= statePensionAge) phase = "state_pension";

    results.push({
      age,
      year,
      totalAssets,
      isa,
      pension,
      other,
      networth: totalAssets,
      passiveIncome,
      phase,
    });

    if (age === 100) break;

    // Annual growth
    isa = isa * (1 + investmentReturn);
    pension = pension * (1 + investmentReturn);
    other = other * (1 + investmentReturn);

    // Employer pension contribution (goes into pension — can't access until 55/57)
    const employerContrib = currentSalary * employerPensionPct;

    if (age < targetRetirementAge) {
      // Accumulation phase
      // Monthly contribution grows with salary
      const annualContrib = monthlyInc * 12;
      const totalAnnualInvested = annualContrib + employerContrib;

      // ISA: pay into ISA first (tax-free, accessible anytime)
      const isaRemaining = Math.max(0, isaAnnualAllowance - 0); // will track ISA contributions
      // We track how much we can put in ISA vs pension
      // For simplicity, we split: ISA gets whatever is left after pension
      const pensionPortion = Math.min(totalAnnualInvested, PENSION_ANNUAL_ALLOWANCE);
      const isaPortion = Math.max(0, totalAnnualInvested - pensionPortion);

      pension += pensionPortion;
      isa += isaPortion;

      // Update for next year
      currentSalary = currentSalary * (1 + annualSalaryGrowth);
      monthlyInc = monthlyInc * (1 + annualSalaryGrowth);
    } else {
      // Withdrawal phase
      // Withdraw from ISA first (most flexible), then other, then pension
      // Need to cover annualExpenses (inflation-adjusted)
      const needed = fiNumCurrent;
      let remaining = needed;

      // Withdraw from ISA first (tax-free)
      const fromIsa = Math.min(isa, remaining);
      isa -= fromIsa;
      remaining -= fromIsa;

      // Then from other investments
      const fromOther = Math.min(other, remaining);
      other -= fromOther;
      remaining -= fromOther;

      // Finally from pension (25% tax-free lump sum already included in calculation)
      // From age 55 (or 57 from 2028), can access pension
      if (age >= 55) {
        const fromPension = Math.min(pension, remaining);
        pension -= fromPension;
        remaining -= fromPension;
      }

      // Top up from state pension if available
      if (age >= statePensionAge) {
        const statePensionTopUp = Math.min(statePensionAnnual, Math.max(0, remaining));
        // No actual deduction from state pension, just add to available
        // (state pension is paid by government)
      }

      // Keep salary growth 0 in retirement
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

export function UkFireCalculator() {
  const [inputs, setInputs] = useState<FireInputs>(DEFAULTS);
  const [showDetail, setShowDetail] = useState(false);

  const update = useCallback(<K extends keyof FireInputs>(key: K, value: FireInputs[K]) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  const statePensionAge = useMemo(
    () => computeStatePensionAge(new Date().getFullYear() - inputs.currentAge, true),
    [inputs.currentAge]
  );

  const { fiNumber, results, statePensionAnnual } = useMemo(
    () =>
      projectFire(
        inputs.currentAge,
        inputs.targetRetirementAge,
        inputs.currentSavings,
        inputs.isaBalance,
        inputs.pensionBalance,
        inputs.otherInvestments,
        inputs.monthlyContribution,
        inputs.annualExpenses,
        inputs.withdrawalRate,
        inputs.employerPensionPct / 100,
        inputs.salary,
        inputs.annualSalaryGrowth,
        inputs.investmentReturn,
        inputs.inflationRate,
        statePensionAge
      ),
    [inputs, statePensionAge]
  );

  const fireAge = findFireAge(results, fiNumber);
  const yearsToFire = fireAge - inputs.currentAge;
  const reachedFire = yearsToFire > 0 && yearsToFire < 100;
  const fireUnlikely = yearsToFire >= 100;

  // Net worth at retirement age (target)
  const netWorthAtRetirement = results.find((r) => r.age === inputs.targetRetirementAge)?.totalAssets ?? 0;
  const projectedAt55 = results.find((r) => r.age === 55)?.totalAssets ?? 0;
  const projectedAt67 = results.find((r) => r.age === statePensionAge)?.totalAssets ?? 0;
  const passiveIncomeAtRetirement = netWorthAtRetirement * inputs.investmentReturn;

  // ISA bridge: ISA can be used from day 1, pension from 55/57
  const pensionAccessibleAge = 55; // current rules — will be 57 from 2028
  const yearsNeedIsaBridge = Math.max(0, pensionAccessibleAge - inputs.targetRetirementAge);
  const yearsNeedPensionBridge = Math.max(0, statePensionAge - pensionAccessibleAge);

  // Summary milestones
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

  const phaseLabel: Record<string, string> = {
    accumulation: "Saving Phase",
    early_retirement: "ISA Bridge",
    state_pension: "State Pension +",
  };

  const phaseColor: Record<string, string> = {
    accumulation: "bg-blue-500",
    early_retirement: "bg-purple-500",
    state_pension: "bg-green-500",
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-primary/10 p-6 animate-fade-in-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-accent/10 to-primary/5 rounded-full -translate-y-1/2 translate-x-1/4 blur-2xl" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-accent/10 to-primary/5 rounded-full translate-y-1/2 -translate-x-1/4 blur-2xl" />
        <div className="absolute top-4 right-12 w-3 h-3 bg-accent/40 rounded-full animate-pulse" />
        <div className="absolute bottom-6 left-16 w-2 h-2 bg-primary/40 rounded-full animate-pulse" style={{ animationDelay: '500ms' }} />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20 border border-primary/20">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-accent font-semibold mb-0.5">UK Financial Independence</p>
            <h2 className="font-serif text-2xl text-primary">UK FIRE Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Plan your path to financial independence with UK state pension and ISA bridge strategies</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-5">
          {/* Personal Details */}
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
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
          </div>

          {/* Current Assets */}
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Current Assets</p>
              </div>
              <InputField
                label="ISA balance"
                prefix="£"
                value={inputs.isaBalance.toString()}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  update("isaBalance", validateCurrency(parseInt(raw) || 0, 10_000_000));
                }}
              />
              <InputField
                label="Pension balance"
                prefix="£"
                value={inputs.pensionBalance.toString()}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  update("pensionBalance", validateCurrency(parseInt(raw) || 0, 10_000_000));
                }}
              />
              <InputField
                label="Other investments"
                prefix="£"
                value={inputs.otherInvestments.toString()}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  update("otherInvestments", validateCurrency(parseInt(raw) || 0, 10_000_000));
                }}
              />
              <InputField
                label="Monthly contribution"
                prefix="£"
                value={inputs.monthlyContribution.toString()}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  update("monthlyContribution", validateCurrency(parseInt(raw) || 0, 100_000));
                }}
              />
            </div>
          </div>

          {/* Assumptions */}
          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Assumptions</p>
              </div>
              <SliderInput
                label="Annual investment return"
                value={Math.round(inputs.investmentReturn * 100)}
                onChange={(v) => update("investmentReturn", v / 100)}
                min={1}
                max={12}
                step={0.5}
                formatValue={(v) => `${v}%`}
              />
              <SliderInput
                label="Inflation rate"
                value={Math.round(inputs.inflationRate * 100)}
                onChange={(v) => update("inflationRate", v / 100)}
                min={0}
                max={6}
                step={0.5}
                formatValue={(v) => `${v}%`}
              />
              <SliderInput
                label="Annual salary growth"
                value={Math.round(inputs.annualSalaryGrowth * 100)}
                onChange={(v) => update("annualSalaryGrowth", v / 100)}
                min={0}
                max={8}
                step={0.5}
                formatValue={(v) => `${v}%`}
              />
              <SliderInput
                label="Safe withdrawal rate"
                value={Math.round(inputs.withdrawalRate * 100)}
                onChange={(v) => update("withdrawalRate", v / 100)}
                min={2}
                max={6}
                step={0.25}
                formatValue={(v) => `${v}%`}
              />
              <div className="bg-amber-50/80 border border-amber-200/60 rounded-card p-3">
                <p className="text-xs text-amber-800">
                  <strong>UK State Pension Age:</strong> Estimated {statePensionAge} based on your current age. New State Pension is £221.20/week (£11,502/year). Pension access is currently age 55 (rising to 57 from April 2028).
                </p>
              </div>
            </div>
          </div>

          {/* Phase explanation */}
          <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">UK-Specific FIRE Phases</p>
            </div>
            <div className="space-y-2 text-xs text-secondary">
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0"/>
                <p><strong>Accumulation:</strong> Saving and investing. ISA and pension contributions grow tax-efficiently.</p>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-purple-500 mt-1.5 flex-shrink-0"/>
                <p><strong>ISA Bridge (55-57+):</strong> Withdraw from ISA first. Pension locked until age 55 (57 from 2028). ISA is tax-free and flexible.</p>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 mt-1.5 flex-shrink-0"/>
                <p><strong>State Pension:</strong> From age {statePensionAge}, receive £221.20/week. Top-up private pension withdrawals with state pension.</p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {/* Primary result */}
          <div className="animate-fade-in-up" style={{ animationDelay: '0ms' }}>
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
          </div>

          {/* Key numbers */}
          <div className="animate-fade-in-up" style={{ animationDelay: '50ms' }}>
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-md transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">FIRE Number</p>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Target (expenses / {Math.round(inputs.withdrawalRate * 100)}%)</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(fiNumber))}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Current net worth</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatGBP(inputs.isaBalance + inputs.pensionBalance + inputs.otherInvestments)}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Progress</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatPercent(fiNumber > 0 && Number.isFinite(fiNumber) ? Math.min(1, (inputs.isaBalance + inputs.pensionBalance + inputs.otherInvestments) / fiNumber) : 0)}
                </span>
              </div>
              <div className="w-full bg-primary/10 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(100, fiNumber > 0 && Number.isFinite(fiNumber) ? ((inputs.isaBalance + inputs.pensionBalance + inputs.otherInvestments) / fiNumber) * 100 : 0)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Milestone projections */}
          <div className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-md transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Net Worth Milestones</p>
              </div>
              {milestones.slice(0, 6).map((m, i) => (
                <div key={m.age} className="flex items-center justify-between gap-3 group hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all duration-200" style={{ animationDelay: `${i * 30}ms` }}>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${phaseColor[m.phase] ?? "bg-gray-400"}`} />
                    <span className="text-sm text-secondary">Age {m.age}</span>
                    <span className="text-xs text-secondary/60">({phaseLabel[m.phase] ?? m.phase})</span>
                  </div>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(m.totalAssets))}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Passive income at retirement */}
          <div className="animate-fade-in-up" style={{ animationDelay: '150ms' }}>
            <div className="rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/5 via-surface to-accent/0 p-5 flex flex-col gap-3 hover:border-accent/50 hover:shadow-md transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>
                <p className="text-xs uppercase tracking-wider text-accent font-medium">Passive Income at Retirement</p>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Projected net worth at {inputs.targetRetirementAge}</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(netWorthAtRetirement))}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Passive income ({Math.round(inputs.investmentReturn * 100)}%)</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">{formatGBP(Math.round(passiveIncomeAtRetirement))}/yr</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">State pension (from {statePensionAge})</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">{formatGBP(Math.round(statePensionAnnual))}/yr</span>
              </div>
              <div className="border-t border-accent/20 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Total retirement income</span>
                <span className="text-sm font-bold text-green-700 tabular-nums">
                  {formatGBP(Math.round(passiveIncomeAtRetirement + (inputs.targetRetirementAge >= statePensionAge ? statePensionAnnual : 0)))}/yr
                </span>
              </div>
            </div>
          </div>

          {/* ISA bridge */}
          <div className="animate-fade-in-up" style={{ animationDelay: '200ms' }}>
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-md transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><path d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">ISA Bridge Strategy</p>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">ISA accessible</span>
                <span className="text-sm font-semibold text-primary tabular-nums">Age 18+ (anytime)</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Pension accessible</span>
                <span className="text-sm font-semibold text-primary tabular-nums">Age 55 (57 from 2028)</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">State pension age</span>
                <span className="text-sm font-semibold text-primary tabular-nums">Age {statePensionAge}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">25% tax-free pension lump</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">{formatGBP(Math.round(netWorthAtRetirement * 0.25))}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed year-by-year table */}
      {showDetail && (
        <div className="animate-fade-in-up rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-6 hover:border-primary/30 hover:shadow-md transition-all duration-300">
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
                      <span className={`inline-block px-1.5 py-0.5 rounded text-white text-xs ${phaseColor[r.phase] ?? "bg-gray-400"}`}>
                        {phaseLabel[r.phase] ?? r.phase}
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
    </div>
  );
}
