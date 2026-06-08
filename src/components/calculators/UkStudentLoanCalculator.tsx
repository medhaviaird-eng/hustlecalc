"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { STUDENT_LOAN_THRESHOLDS, STUDENT_LOAN_REPAYMENT_RATE, POSTGRADUATE_LOAN_REPAYMENT_RATE, STUDENT_LOAN_REPAYMENT_PERIOD, MISC_RATES } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

const PLAN_OPTIONS: { value: string; label: string }[] = [
  { value: "none", label: "No student loan" },
  { value: "plan2", label: "Plan 2 (post-2012 England, Wales, EU)" },
  { value: "plan1", label: "Plan 1 (pre-2012 England, NI, Scotland, EU)" },
  { value: "plan4", label: "Plan 4 (Scotland)" },
  { value: "postgraduate", label: "Postgraduate loan" },
];

type PlanValue = typeof PLAN_OPTIONS[number]["value"];

const REPAYMENT_YEARS = STUDENT_LOAN_REPAYMENT_PERIOD;
const MAX_SALARY_GROWTH = MISC_RATES.salaryGrowthRate;
const MAX_PROJECTED_SALARY = 250000;

interface ScenarioInputs {
  grossAnnual: number;
  loanAmount: number;
  plan: PlanValue;
  salaryGrowth: number;
}

function calculateRepayment(scenario: ScenarioInputs) {
  const { grossAnnual, loanAmount, plan, salaryGrowth } = scenario;

  const validGross = Number.isFinite(grossAnnual) ? Math.max(0, grossAnnual) : 0;
  const validLoan = Number.isFinite(loanAmount) ? Math.max(0, loanAmount) : 0;
  const validGrowth = Number.isFinite(salaryGrowth) ? Math.max(0, Math.min(salaryGrowth, MAX_SALARY_GROWTH * 100)) : 0;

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

  const threshold = STUDENT_LOAN_THRESHOLDS[plan as keyof typeof STUDENT_LOAN_THRESHOLDS] ?? STUDENT_LOAN_THRESHOLDS.plan2;
  const repaymentRate = plan === 'postgraduate' ? POSTGRADUATE_LOAN_REPAYMENT_RATE : STUDENT_LOAN_REPAYMENT_RATE;

  const annualRepayment = Math.max(0, validGross - threshold) * repaymentRate;
  const monthlyRepayment = annualRepayment / 12;

  let balance = validLoan;
  let totalPaid = 0;
  const yearlyData: { year: number; balance: number }[] = [];

  for (let year = 1; year <= REPAYMENT_YEARS; year++) {
    const compoundedSalary = validGross * Math.pow(1 + validGrowth / 100, year - 1);
    const projectedGross = Math.min(compoundedSalary, MAX_PROJECTED_SALARY);
    const repayment = Math.max(0, projectedGross - threshold) * repaymentRate;
    const actualRepayment = Math.min(repayment, balance);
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

  const [compareGrossAnnual, setCompareGrossAnnual] = useState(45000);
  const [compareLoanAmount, setCompareLoanAmount] = useState(45000);
  const [comparePlan, setComparePlan] = useState<PlanValue>("plan1");
  const [compareSalaryGrowth, setCompareSalaryGrowth] = useState(3);

  if (plan === "none") {
    return (
      <div className="flex flex-col gap-6 max-w-xl">
        <div className="relative overflow-hidden rounded-card border border-[var(--color-success)]/20 bg-gradient-to-br from-[var(--color-success)]/10 to-[var(--color-success)]/5 p-6">
          <div className="absolute top-0 right-0 w-20 h-20 bg-[var(--color-success)]/20 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-12 h-12 bg-[var(--color-success)]/20 rounded-full translate-y-1/2 -translate-x-1/2" />
          <div className="relative flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--color-success)]/10 flex items-center justify-center shadow-sm border border-[var(--color-success)]/20">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--color-success)]">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
            </div>
            <div>
              <p className="text-sm text-[var(--color-success)] font-semibold">No student loan selected</p>
              <p className="text-xs text-[var(--color-success)]/80 mt-0.5">Select a loan plan below to see repayment estimates.</p>
            </div>
          </div>
        </div>
        <SelectField
          label="Student loan plan"
          value={plan}
          onChange={(e) => setPlan(e.target.value as PlanValue)}
          options={PLAN_OPTIONS}
        />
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

  const currentClient = calculateRepayment(currentScenario);
  const current = currentClient;
  const displayRepaymentRate = plan === 'postgraduate' ? POSTGRADUATE_LOAN_REPAYMENT_RATE : STUDENT_LOAN_REPAYMENT_RATE;
  const compare = showComparison ? calculateRepayment(compareScenario) : null;

  const resultsSummary = `Plan: ${plan}, Salary: ${formatGBP(grossAnnual)}, Loan: ${formatGBP(loanAmount)}, Monthly repayment: ${formatGBP(Math.round(current.monthlyRepayment))}, Total paid: ${formatGBP(Math.round(current.totalPaid))}, Years to repay: ${current.yearsToRepay}`;

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-warning)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
            <path d="M6 12v5c3 3 9 3 12 0v-5"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Student Finance</p>
            <h2 className="font-serif text-2xl text-[var(--color-text-primary)]">Student Loan Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Estimate your repayments and total loan cost over time</p>
        </div>
      </div>
    </div>
  );

  const summaryRowsA = [
    { label: "Annual repayment", value: `${formatGBP(Math.round(current.annualRepayment))}/yr` },
    { label: "Years to repay", value: current.yearsToRepay < 30 ? `${current.yearsToRepay} years` : "Up to 30 years" },
    { label: "Total paid", value: formatGBP(Math.round(current.totalPaid)) },
    ...(current.forgiven ? [{ label: "Forgiven (30yr)", value: formatGBP(Math.round(current.finalBalance)) }] : []),
  ];

  const comparisonSettings = showComparison ? (
    <div className="border-t border-[var(--color-primary)]/20 pt-6 mt-2">
      <p className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)] font-medium mb-4">Scenario B Settings</p>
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
        helper={`Threshold: £${compare?.threshold?.toLocaleString() ?? STUDENT_LOAN_THRESHOLDS.plan2.toLocaleString()}/yr`}
      />
    </div>
  ) : null;

  const compareMonthly = compare ? (
    <div className="rounded-card border border-[var(--color-accent)]/40 bg-gradient-to-br from-[var(--color-accent)]/5 to-[var(--color-accent)]/10 p-5 hover:shadow-md hover:border-[var(--color-accent)]/60 transition-all duration-300">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Compare (B)</p>
        <span className={`text-sm font-semibold ${compare.monthlyRepayment < current.monthlyRepayment ? 'text-[var(--color-success)]' : compare.monthlyRepayment > current.monthlyRepayment ? 'text-[var(--color-error)]' : 'text-[var(--color-text-primary)]'}`}>
          {formatGBP(Math.round(compare.monthlyRepayment))}/mo
        </span>
      </div>
      <p className="text-xs text-[var(--color-text-secondary)]">
        {compare.monthlyRepayment < current.monthlyRepayment
          ? `${formatGBP(Math.round(current.monthlyRepayment - compare.monthlyRepayment))} less per month`
          : compare.monthlyRepayment > current.monthlyRepayment
          ? `${formatGBP(Math.round(compare.monthlyRepayment - current.monthlyRepayment))} more per month`
          : 'Same as Scenario A'}
      </p>
    </div>
  ) : null;

  const compareSummary = compare ? (
    <div className="rounded-card border border-[var(--color-accent)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-accent)]/5 p-5 flex flex-col gap-3 hover:shadow-md hover:border-[var(--color-accent)]/40 transition-all duration-300">
      <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Repayment Summary (B)</p>
      {[
        { label: "Total paid", value: formatGBP(Math.round(compare.totalPaid)) },
        {
          label: "Difference",
          value: `${compare.totalPaid < current.totalPaid ? '-' : compare.totalPaid > current.totalPaid ? '+' : ''}${formatGBP(Math.abs(Math.round(compare.totalPaid - current.totalPaid)))}`,
          className: compare.totalPaid < current.totalPaid ? 'text-[var(--color-success)]' : compare.totalPaid > current.totalPaid ? 'text-[var(--color-error)]' : 'text-[var(--color-text-primary)]',
        },
      ].map((row) => (
        <div key={row.label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg">
          <span className="text-sm text-[var(--color-text-secondary)]">{row.label}</span>
          <span className={`text-sm font-semibold tabular-nums ${row.className ?? 'text-[var(--color-text-primary)]'}`}>{row.value}</span>
        </div>
      ))}
    </div>
  ) : null;

  const timelineData = current.yearlyData.filter((_, i) => i % 5 === 0 || i === current.yearlyData.length - 1);

  return (
    <>
      <CalculatorActions calculatorName="Student Loan" resultsSummary={resultsSummary} />
    <CalculatorShell
      header={header}
      left={
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
              </svg>
              <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)]">Scenario A</h3>
            </div>
            <label className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)] cursor-pointer hover:text-[var(--color-text-primary)] transition-colors duration-200 group">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={showComparison}
                  onChange={(e) => setShowComparison(e.target.checked)}
                  className="rounded border-[var(--color-primary)]/30 text-[var(--color-text-primary)] focus-visible:ring-[var(--color-primary)] sr-only peer"
                />
                <div className="w-9 h-5 bg-[var(--color-primary)]/10 rounded-full peer-checked:bg-[var(--color-primary)]/20 transition-colors duration-200"></div>
                <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-[var(--color-primary)]/40 rounded-full peer-checked:bg-[var(--color-primary)] peer-checked:translate-x-4 transition-all duration-200"></div>
              </div>
              <span className="group-hover:text-[var(--color-text-primary)] transition-colors duration-200">Compare with Scenario B</span>
            </label>
          </div>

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
            helper={`Repayment threshold: £${current.threshold.toLocaleString()}/yr — ${(displayRepaymentRate * 100).toFixed(0)}% above this`}
          />
          {comparisonSettings}
        </>
      }
      right={
        <>
          <ResultCard
            label="Monthly Repayment (A)"
            value={formatGBP(Math.round(current.monthlyRepayment))}
            sublabel={`${(displayRepaymentRate * 100).toFixed(0)}% of income above £${current.threshold.toLocaleString()}/yr`}
            variant={current.monthlyRepayment > 0 ? "primary" : "accent"}
          />
          {compareMonthly}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] via-[var(--color-primary)]/20 to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Repayment Summary (A)</p>
            </div>
            {summaryRowsA.map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-[var(--color-text-secondary)]">{row.label}</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{row.value}</span>
              </div>
            ))}
          </div>
          {compareSummary}
          <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-accent)]/5 p-5 text-center hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.02] transition-all duration-300">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              Total Cost of Loan (A)
            </p>
            <p className="font-serif text-3xl text-[var(--color-text-primary)] leading-tight">
              {formatGBP(Math.round(current.totalPaid))}
            </p>
            <div className="w-full h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent my-3" />
            <p className="text-xs text-[var(--color-text-secondary)]">
              You paid {formatGBP(Math.round(current.totalPaid))} in repayments on a {formatGBP(loanAmount)} loan
            </p>
          </div>
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 hover:shadow-md hover:border-[var(--color-primary)]/30 transition-all duration-300">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">
              Repayment Timeline (A)
            </p>
            <div className="flex flex-col gap-1.5">
              {timelineData.map((d) => (
                <div key={d.year} className="flex items-center justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg">
                  <span className="text-xs text-[var(--color-text-secondary)]">Year {d.year}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 bg-[var(--color-primary)]/10 rounded-full h-1.5 overflow-hidden group-hover:bg-[var(--color-primary)]/20 transition-colors duration-200">
                      <div
                        className="bg-[var(--color-primary)] h-1.5 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(2, loanAmount > 0 ? (1 - d.balance / loanAmount) * 100 : 0)}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-[var(--color-text-primary)] tabular-nums w-16 text-right">
                      {formatGBP(Math.round(d.balance))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      }
    />
    </>
  );
}
