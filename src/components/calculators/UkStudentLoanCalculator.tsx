"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { STUDENT_LOAN_THRESHOLDS, STUDENT_LOAN_REPAYMENT_RATE } from "@/lib/uk-tax-data";

const PLAN_OPTIONS: { value: string; label: string }[] = [
  { value: "none", label: "No student loan" },
  { value: "plan2", label: "Plan 2 (post-2012 England, Wales, EU)" },
  { value: "plan1", label: "Plan 1 (pre-2012 England, NI, Scotland, EU)" },
  { value: "plan4", label: "Plan 4 (Scotland)" },
  { value: "postgraduate", label: "Postgraduate loan" },
];

type PlanValue = typeof PLAN_OPTIONS[number]["value"];

const REPAYMENT_YEARS = 30;
const MAX_SALARY_GROWTH = 0.08; // 8% max annual growth cap to prevent runaway calculations
// Reasonable per-year salary cap to prevent unrealistically high projected salaries over 30-year horizon
// Even senior doctors/executives rarely exceed £250k; this prevents projections like £500k+ at year 20+
const MAX_PROJECTED_SALARY = 250000;

interface ScenarioInputs {
  grossAnnual: number;
  loanAmount: number;
  plan: PlanValue;
  salaryGrowth: number;
}

function calculateRepayment(scenario: ScenarioInputs) {
  const { grossAnnual, loanAmount, plan, salaryGrowth } = scenario;

  // Guard against invalid inputs
  const validGross = Number.isFinite(grossAnnual) ? Math.max(0, grossAnnual) : 0;
  const validLoan = Number.isFinite(loanAmount) ? Math.max(0, loanAmount) : 0;
  const validGrowth = Number.isFinite(salaryGrowth) ? Math.max(0, Math.min(salaryGrowth, MAX_SALARY_GROWTH * 100)) : 0;

  // Handle "none" plan — no thresholds apply, no repayments
  if (plan === "none" || validLoan === 0) {
    return {
      threshold: 0,
      annualRepayment: 0,
      monthlyRepayment: 0,
      yearsToRepay: 0,
      totalPaid: 0,
      forgiven: false,
      finalBalance: 0,
      yearlyData: [] as { year: number; balance: number }[],
    };
  }

  const threshold = STUDENT_LOAN_THRESHOLDS[plan as keyof typeof STUDENT_LOAN_THRESHOLDS] ?? 25000;

  // Annual repayment: 9% of income above threshold
  const annualRepayment = Math.max(0, validGross - threshold) * STUDENT_LOAN_REPAYMENT_RATE;
  const monthlyRepayment = annualRepayment / 12;

  let balance = validLoan;
  let totalPaid = 0;
  const yearlyData: { year: number; balance: number }[] = [];

  for (let year = 1; year <= REPAYMENT_YEARS; year++) {
    // Cap compounded salary at MAX_PROJECTED_SALARY to prevent unrealistic long-term projections
    const compoundedSalary = validGross * Math.pow(1 + validGrowth / 100, year - 1);
    const projectedGross = Math.min(compoundedSalary, MAX_PROJECTED_SALARY);
    const repayment = Math.max(0, projectedGross - threshold) * STUDENT_LOAN_REPAYMENT_RATE;
    const actualRepayment = Math.min(repayment, balance); // Can't repay more than outstanding
    balance = Math.max(0, balance - actualRepayment);
    totalPaid += actualRepayment;
    yearlyData.push({ year, balance });
    if (balance <= 0) break;
  }

  return {
    threshold,
    annualRepayment,
    monthlyRepayment,
    yearsToRepay: yearlyData.length,
    totalPaid,
    forgiven: balance > 0,
    finalBalance: balance,
    yearlyData,
  };
}

export function UkStudentLoanCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(35000);
  const [loanAmount, setLoanAmount] = useState(45000);
  const [plan, setPlan] = useState<PlanValue>("plan2");
  const [salaryGrowth, setSalaryGrowth] = useState(3);
  const [showComparison, setShowComparison] = useState(false);

  // Comparison scenario
  const [compareGrossAnnual, setCompareGrossAnnual] = useState(45000);
  const [compareLoanAmount, setCompareLoanAmount] = useState(45000);
  const [comparePlan, setComparePlan] = useState<PlanValue>("plan1");
  const [compareSalaryGrowth, setCompareSalaryGrowth] = useState(3);

  if (plan === "none") {
    return (
      <div className="flex flex-col gap-6 max-w-xl">
        {/* Enhanced empty state with gradient */}
        <div className="relative overflow-hidden rounded-card border border-green-200/60 bg-gradient-to-br from-green-50/50 to-green-100/30 p-6 animate-slide-up">
          <div className="absolute top-0 right-0 w-20 h-20 bg-green-200/30 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-12 h-12 bg-green-200/30 rounded-full translate-y-1/2 -translate-x-1/2" />
          <div className="relative flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center shadow-sm border border-green-200/50">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-700">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
            </div>
            <div>
              <p className="text-sm text-green-800 font-semibold">No student loan selected</p>
              <p className="text-xs text-green-700 mt-0.5">Select a loan plan below to see repayment estimates.</p>
            </div>
          </div>
        </div>
        <div className="animate-slide-up" style={{ animationDelay: '75ms' }}>
          <SelectField
            label="Student loan plan"
            value={plan}
            onChange={(e) => setPlan(e.target.value as PlanValue)}
            options={PLAN_OPTIONS}
          />
        </div>
      </div>
    );
  }

  const currentScenario: ScenarioInputs = { grossAnnual, loanAmount, plan, salaryGrowth };
  const compareScenario: ScenarioInputs = {
    grossAnnual: compareGrossAnnual,
    loanAmount: compareLoanAmount,
    plan: comparePlan,
    salaryGrowth: compareSalaryGrowth,
  };

  const current = calculateRepayment(currentScenario);
  const compare = showComparison ? calculateRepayment(compareScenario) : null;

  return (
    <div className="flex flex-col gap-10">
      {/* Enhanced header with decorative gradient */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/[0.03] to-accent/5 p-6 animate-fade-in-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/8 to-transparent rounded-full -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-gradient-to-tr from-accent/8 to-transparent rounded-full translate-y-1/2 -translate-x-1/4" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-primary/3 rounded-full blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shadow-lg border border-primary/15">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
              <path d="M6 12v5c3 3 9 3 12 0v-5"/>
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary/10 text-xs font-medium text-primary uppercase tracking-wider">Student Finance</span>
            </div>
            <h2 className="font-serif text-2xl md:text-3xl text-primary">Student Loan Calculator</h2>
            <p className="text-sm text-secondary mt-1">Estimate your repayments and total loan cost over time</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between animate-slide-up" style={{ animationDelay: '50ms' }}>
        <div className="flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
          </svg>
          <h3 className="font-sans font-semibold text-base text-primary">Scenario A</h3>
        </div>
        <label className="flex items-center gap-2 text-sm text-secondary cursor-pointer hover:text-primary transition-colors duration-200 group">
          <div className="relative">
            <input
              type="checkbox"
              checked={showComparison}
              onChange={(e) => setShowComparison(e.target.checked)}
              className="rounded border-primary/30 text-primary focus:ring-primary sr-only peer"
            />
            <div className="w-9 h-5 bg-primary/10 rounded-full peer-checked:bg-primary/20 transition-colors duration-200"></div>
            <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-primary/40 rounded-full peer-checked:bg-primary peer-checked:translate-x-4 transition-all duration-200"></div>
          </div>
          <span className="group-hover:text-primary transition-colors duration-200">Compare with Scenario B</span>
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <SelectField
            label="Student loan plan"
            value={plan}
            onChange={(e) => setPlan(e.target.value as PlanValue)}
            options={PLAN_OPTIONS}
          />

          <InputField
            label="Starting salary"
            prefix="£"
            value={grossAnnual.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number.isInteger(Number(raw)) ? Math.max(0, Number(raw)) : grossAnnual);
            }}
            helper="Your current or expected starting salary"
          />

          <InputField
            label="Total loan amount"
            prefix="£"
            value={loanAmount.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setLoanAmount(Number.isInteger(Number(raw)) ? Math.max(0, Number(raw)) : loanAmount);
            }}
            helper="Original loan amount (not outstanding balance)"
          />

          <SliderInput
            label="Expected salary growth"
            value={salaryGrowth}
            onChange={setSalaryGrowth}
            min={0}
            max={8}
            step={0.5}
            formatValue={(v) => `${v}%/yr`}
            helper={`Repayment threshold: £${current.threshold.toLocaleString()}/yr — 9% above this`}
          />

          {showComparison && (
            <div className="border-t border-primary/20 pt-6 mt-2">
              <p className="text-xs uppercase tracking-wider text-secondary font-medium mb-4">Scenario B Settings</p>
              <SelectField
                label="Student loan plan"
                value={comparePlan}
                onChange={(e) => setComparePlan(e.target.value as PlanValue)}
                options={PLAN_OPTIONS}
              />

              <InputField
                label="Starting salary"
                prefix="£"
                value={compareGrossAnnual.toString()}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  setCompareGrossAnnual(Number.isInteger(Number(raw)) ? Math.max(0, Number(raw)) : compareGrossAnnual);
                }}
                helper="Compare with different salary"
              />

              <InputField
                label="Total loan amount"
                prefix="£"
                value={compareLoanAmount.toString()}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  setCompareLoanAmount(Number.isInteger(Number(raw)) ? Math.max(0, Number(raw)) : compareLoanAmount);
                }}
                helper="Compare with different loan amount"
              />

              <SliderInput
                label="Expected salary growth"
                value={compareSalaryGrowth}
                onChange={setCompareSalaryGrowth}
                min={0}
                max={8}
                step={0.5}
                formatValue={(v) => `${v}%/yr`}
                helper={`Threshold: £${compare?.threshold?.toLocaleString() ?? 25000}/yr`}
              />
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '0ms' }}>
            <ResultCard
              label="Monthly Repayment (A)"
              value={formatGBP(Math.round(current.monthlyRepayment))}
              sublabel={`9% of income above £${current.threshold.toLocaleString()}/yr`}
              variant={current.monthlyRepayment > 0 ? "primary" : "accent"}
            />
          </div>

          {showComparison && compare && (
            <div className="animate-slide-up rounded-card border border-accent/40 bg-gradient-to-br from-accent/5 to-accent/10 p-5 hover:shadow-md hover:border-accent/60 transition-all duration-300" style={{ animationDelay: '50ms' }}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Compare (B)</p>
                <span className={`text-sm font-semibold ${compare.monthlyRepayment < current.monthlyRepayment ? 'text-green-600' : compare.monthlyRepayment > current.monthlyRepayment ? 'text-red-600' : 'text-primary'}`}>
                  {formatGBP(Math.round(compare.monthlyRepayment))}/mo
                </span>
              </div>
              <p className="text-xs text-secondary">
                {compare.monthlyRepayment < current.monthlyRepayment
                  ? `${formatGBP(Math.round(current.monthlyRepayment - compare.monthlyRepayment))} less per month`
                  : compare.monthlyRepayment > current.monthlyRepayment
                  ? `${formatGBP(Math.round(compare.monthlyRepayment - current.monthlyRepayment))} more per month`
                  : 'Same as Scenario A'}
              </p>
            </div>
          )}

          <div className="animate-fade-in-up rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/[0.02] to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/30 hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Repayment Summary (A)</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Annual repayment</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(current.annualRepayment))}/yr
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Years to repay</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {current.yearsToRepay < 30 ? `${current.yearsToRepay} years` : "Up to 30 years"}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Total paid</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(current.totalPaid))}
              </span>
            </div>
            {current.forgiven && (
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-secondary">Forgiven (30yr)</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  {formatGBP(Math.round(current.finalBalance))}
                </span>
              </div>
            )}
          </div>

          {showComparison && compare && (
            <div className="animate-slide-up rounded-card border border-accent/20 bg-gradient-to-br from-surface to-accent/5 p-5 flex flex-col gap-3 hover:shadow-md hover:border-accent/40 transition-all duration-300" style={{ animationDelay: '150ms' }}>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Repayment Summary (B)</p>
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-secondary">Total paid</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatGBP(Math.round(compare.totalPaid))}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-secondary">Difference</span>
                <span className={`text-sm font-semibold tabular-nums ${compare.totalPaid < current.totalPaid ? 'text-green-700' : compare.totalPaid > current.totalPaid ? 'text-red-700' : 'text-primary'}`}>
                  {compare.totalPaid < current.totalPaid ? '-' : compare.totalPaid > current.totalPaid ? '+' : ''}
                  {formatGBP(Math.abs(Math.round(compare.totalPaid - current.totalPaid)))}
                </span>
              </div>
            </div>
          )}

          <div className="animate-fade-in-up rounded-xl border border-primary/20 bg-gradient-to-br from-primary/10 via-primary/5 to-accent/5 p-5 text-center hover:shadow-lg hover:border-primary/30 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">
              Total Cost of Loan (A)
            </p>
            <p className="font-serif text-3xl text-primary leading-tight">
              {formatGBP(Math.round(current.totalPaid))}
            </p>
            <div className="w-full h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent my-3" />
            <p className="text-xs text-secondary">
              You paid {formatGBP(Math.round(current.totalPaid))} in repayments on a {formatGBP(loanAmount)} loan
            </p>
          </div>

          <div className="animate-slide-up rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 hover:shadow-md hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '300ms' }}>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">
              Repayment Timeline (A)
            </p>
            <div className="flex flex-col gap-1.5">
              {current.yearlyData
                .filter((_, i) => i % 5 === 0 || i === current.yearlyData.length - 1)
                .map((d) => (
                  <div key={d.year} className="flex items-center justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
                    <span className="text-xs text-secondary">Year {d.year}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-primary/10 rounded-full h-1.5 overflow-hidden group-hover:bg-primary/20 transition-colors duration-200">
                        <div
                          className="bg-primary h-1.5 rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(2, (1 - d.balance / loanAmount) * 100)}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-primary tabular-nums w-16 text-right">
                        {formatGBP(Math.round(d.balance))}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
