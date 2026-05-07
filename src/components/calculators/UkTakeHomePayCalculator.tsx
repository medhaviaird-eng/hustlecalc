"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import {
  computeFullUkTaxBreakdown,
  formatGBP,
  formatGBP2,
  type Country,
  type StudentLoanPlan,
  type UkTaxInput,
} from "@/lib/uk-tax-engine";

const COUNTRY_OPTIONS = [
  { value: "england", label: "England & Wales" },
  { value: "scotland", label: "Scotland" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

const STUDENT_LOAN_OPTIONS = [
  { value: "none", label: "No student loan" },
  { value: "plan2", label: "Plan 2 (post-2012 England & EU)" },
  { value: "plan1", label: "Plan 1 (pre-2012 England, NI, Scotland, EU)" },
  { value: "plan4", label: "Plan 4 (Scotland)" },
  { value: "postgraduate", label: "Postgraduate loan" },
];

const INITIAL = {
  grossAnnual: 35000,
  country: "england" as Country,
  studentLoanPlan: "none" as StudentLoanPlan,
  pensionContributionAnnual: 0,
};

export function UkTakeHomePayCalculator() {
  const [inputs, setInputs] = useState(INITIAL);

  const update = <K extends keyof typeof INITIAL>(
    key: K,
    value: (typeof INITIAL)[K]
  ) => setInputs((prev) => ({ ...prev, [key]: value }));

  const result = computeFullUkTaxBreakdown({
    grossAnnual: inputs.grossAnnual,
    country: inputs.country,
    studentLoanPlan: inputs.studentLoanPlan,
    pensionContributionAnnual: inputs.pensionContributionAnnual,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={inputs.grossAnnual > 0 ? inputs.grossAnnual.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              update("grossAnnual", Number(raw) || 0);
            }}
            helper="Your total annual salary before any deductions"
          />

          <SelectField
            label="Country"
            value={inputs.country}
            onChange={(e) => update("country", e.target.value as Country)}
            options={COUNTRY_OPTIONS}
          />

          <SelectField
            label="Student loan plan"
            value={inputs.studentLoanPlan}
            onChange={(e) => update("studentLoanPlan", e.target.value as StudentLoanPlan)}
            options={STUDENT_LOAN_OPTIONS}
          />

          <SliderInput
            label="Pension contribution (annual)"
            value={inputs.pensionContributionAnnual}
            onChange={(v) => update("pensionContributionAnnual", v)}
            min={0}
            max={60000}
            step={500}
            formatValue={(v) => `£${v.toLocaleString()}`}
            helper={
              inputs.pensionContributionAnnual > 0
                ? `Relief at source: basic rate saves £${Math.round(inputs.pensionContributionAnnual * 0.2).toLocaleString()}/yr`
                : "Relief at source: pension provider claims 20% basic rate relief for you"
            }
          />

          {inputs.studentLoanPlan !== "none" && (
            <div className="bg-primary/5 border border-primary/20 rounded-card p-4">
              <p className="text-xs text-primary font-medium mb-1">Student loan repayment rate</p>
              <p className="text-xs text-secondary leading-relaxed">
                Repaying 9% of income above £
                {inputs.studentLoanPlan === "plan2"
                  ? "25,000"
                  : inputs.studentLoanPlan === "plan1"
                  ? "22,015"
                  : inputs.studentLoanPlan === "plan4"
                  ? "26,944"
                  : "21,000"}
                /yr. Written off after 30 years (Plan 2) or when income drops.
              </p>
            </div>
          )}
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Monthly Take-Home"
            value={formatGBP2(result.netMonthly)}
            sublabel={`From £${(result.grossAnnual / 12).toFixed(0)}/month gross`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Annual Breakdown
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Income tax</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                -{formatGBP(result.incomeTax)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">National Insurance</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                -{formatGBP(result.nationalInsurance)}
              </span>
            </div>
            {result.studentLoanRepayment > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Student loan</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  -{formatGBP(result.studentLoanRepayment)}
                </span>
              </div>
            )}
            {inputs.pensionContributionAnnual > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Pension (gross)</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  +£{inputs.pensionContributionAnnual.toLocaleString()}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total deductions</span>
              <span className="text-sm font-bold text-red-600 tabular-nums">
                {formatGBP(result.totalTax)}
              </span>
            </div>
          </div>

          <ResultCard
            label="Weekly Take-Home"
            value={formatGBP2(result.netWeekly)}
            sublabel={`${(result.takeHomePercent * 100).toFixed(1)}% of gross`}
            variant="neutral"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">
              Effective Tax Rate
            </p>
            <p className="font-serif text-3xl md:text-4xl text-primary leading-tight mb-1">
              {(result.effectiveRate * 100).toFixed(1)}%
            </p>
            <p className="text-xs text-secondary">
              {result.effectiveRate < 0.2
                ? "Low effective rate — income below higher rate threshold"
                : result.effectiveRate < 0.3
                ? "Moderate rate — basic rate payer"
                : "Higher rate payer — consider pension/sacrifice options"}
            </p>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-2">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Tax-Free Allowances
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Personal Allowance</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {formatGBP(result.personalAllowance)}/yr
              </span>
            </div>
            <p className="text-xs text-secondary leading-relaxed">
              Tapered if income exceeds £100,000 (£1 per £2 over).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}