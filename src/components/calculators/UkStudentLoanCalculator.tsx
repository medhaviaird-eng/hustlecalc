"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

const PLAN_OPTIONS = [
  { value: "none", label: "No student loan" },
  { value: "plan2", label: "Plan 2 (post-2012 England, Wales, EU)" },
  { value: "plan1", label: "Plan 1 (pre-2012 England, NI, Scotland, EU)" },
  { value: "plan4", label: "Plan 4 (Scotland)" },
  { value: "postgraduate", label: "Postgraduate loan" },
];

const THRESHOLDS: Record<string, number> = {
  plan1: 22015,
  plan2: 25000,
  plan4: 26944,
  postgraduate: 21000,
};

const REPAYMENT_YEARS = 30;

export function UkStudentLoanCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(35000);
  const [loanAmount, setLoanAmount] = useState(45000);
  const [plan, setPlan] = useState<string>("plan2");
  const [salaryGrowth, setSalaryGrowth] = useState(3);

  if (plan === "none") {
    return (
      <div className="flex flex-col gap-6 max-w-xl">
        <div className="bg-green-50 border border-green-300 rounded-card p-4">
          <p className="text-sm text-green-800 font-medium">No student loan selected</p>
          <p className="text-xs text-green-700 mt-1">Select a plan above to see repayment estimates.</p>
        </div>
        <SelectField
          label="Student loan plan"
          value={plan}
          onChange={(e) => setPlan(e.target.value)}
          options={PLAN_OPTIONS}
        />
      </div>
    );
  }

  const threshold = THRESHOLDS[plan] ?? 25000;
  const annualRepayment = Math.max(0, grossAnnual - threshold) * 0.09;
  const monthlyRepayment = annualRepayment / 12;

  // Simulate 30-year repayment with salary growth
  let balance = loanAmount;
  let totalPaid = 0;
  const yearlyData: { year: number; balance: number }[] = [];

  for (let year = 1; year <= REPAYMENT_YEARS; year++) {
    const projectedGross = grossAnnual * Math.pow(1 + salaryGrowth / 100, year - 1);
    const repayment = Math.max(0, projectedGross - threshold) * 0.09;
    balance = Math.max(0, balance - repayment);
    totalPaid += repayment;
    yearlyData.push({ year, balance });
    if (balance <= 0) break;
  }

  const yearsToRepay = yearlyData.length;
  const forgiven = balance > 0;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <SelectField
            label="Student loan plan"
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
            options={PLAN_OPTIONS}
          />

          <InputField
            label="Starting salary"
            prefix="£"
            value={grossAnnual.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
            helper="Your current or expected starting salary"
          />

          <InputField
            label="Total loan amount"
            prefix="£"
            value={loanAmount.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setLoanAmount(Number(raw) || 0);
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
            helper={`Repayment threshold: £${threshold.toLocaleString()}/yr — 9% above this`}
          />
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Monthly Repayment"
            value={formatGBP(Math.round(monthlyRepayment))}
            sublabel={`9% of income above £${threshold.toLocaleString()}/yr`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Repayment Summary</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Annual repayment</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(annualRepayment))}/yr
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Years to repay</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {yearsToRepay < 30 ? `${yearsToRepay} years` : "Up to 30 years"}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total paid</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(totalPaid))}
              </span>
            </div>
            {forgiven && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Forgiven (30yr)</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  {formatGBP(Math.round(balance))}
                </span>
              </div>
            )}
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">
              Total Cost of Loan
            </p>
            <p className="font-serif text-2xl text-primary leading-tight">
              {formatGBP(Math.round(loanAmount + totalPaid - loanAmount))}
            </p>
            <p className="text-xs text-secondary mt-1">
              You paid {formatGBP(Math.round(totalPaid))} in repayments on a {formatGBP(loanAmount)} loan
            </p>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">
              Repayment Timeline
            </p>
            <div className="flex flex-col gap-1.5">
              {yearlyData
                .filter((_, i) => i % 5 === 0 || i === yearlyData.length - 1)
                .map((d) => (
                  <div key={d.year} className="flex items-center justify-between gap-3">
                    <span className="text-xs text-secondary">Year {d.year}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-primary/10 rounded-full h-1.5">
                        <div
                          className="bg-primary h-1.5 rounded-full"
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