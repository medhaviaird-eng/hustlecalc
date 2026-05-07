// src/components/calculators/UkSalaryHourlyCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";

const COUNTRY_OPTIONS = [
  { value: "england", label: "England & Wales" },
  { value: "scotland", label: "Scotland" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

const INITIAL = {
  grossAnnual: 35000,
  hoursPerWeek: 37.5,
  weeksPerYear: 52,
  includeCommute: false,
  commuteCostPerDay: 4.50,
  country: "england" as Country,
};

export function UkSalaryHourlyCalculator() {
  const [inputs, setInputs] = useState(INITIAL);

  const update = <K extends keyof typeof INITIAL>(
    key: K,
    value: (typeof INITIAL)[K]
  ) => setInputs((prev) => ({ ...prev, [key]: value }));

  const annualHours = inputs.hoursPerWeek * inputs.weeksPerYear;
  const hourlyGross = annualHours > 0 ? inputs.grossAnnual / annualHours : 0;

  const result = computeFullUkTaxBreakdown({
    grossAnnual: inputs.grossAnnual,
    country: inputs.country,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const hourlyNet = result.netAnnual / annualHours;
  const commuteDaysPerYear = inputs.weeksPerYear;
  const commuteCostAnnual = inputs.includeCommute
    ? inputs.commuteCostPerDay * 2 * commuteDaysPerYear
    : 0;
  const hourlyNetAfterCommute = annualHours > 0
    ? (result.netAnnual - commuteCostAnnual) / annualHours
    : 0;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT */}
        <div className="flex flex-col gap-6">
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={inputs.grossAnnual > 0 ? inputs.grossAnnual.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              update("grossAnnual", Number(raw) || 0);
            }}
            helper="Total annual salary before any deductions"
          />

          <SliderInput
            label="Hours per week"
            value={inputs.hoursPerWeek}
            onChange={(v) => update("hoursPerWeek", v)}
            min={5}
            max={60}
            step={0.5}
            formatValue={(v) => `${v} hrs/week`}
          />

          <SliderInput
            label="Weeks worked per year"
            value={inputs.weeksPerYear}
            onChange={(v) => update("weeksPerYear", v)}
            min={1}
            max={52}
            step={1}
            formatValue={(v) => `${v} weeks`}
          />

          <SelectField
            label="Country"
            value={inputs.country}
            onChange={(e) => update("country", e.target.value as Country)}
            options={COUNTRY_OPTIONS}
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-primary">Include commute cost</span>
              <button
                onClick={() => update("includeCommute", !inputs.includeCommute)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
                  inputs.includeCommute ? "bg-primary" : "bg-primary/20"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                    inputs.includeCommute ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
            <p className="text-xs text-secondary">Subtract return commute from your real hourly rate</p>
          </div>

          {inputs.includeCommute && (
            <div className="flex flex-col gap-4 p-4 bg-surface border border-primary/20 rounded-card">
              <SliderInput
                label="Return commute cost"
                value={inputs.commuteCostPerDay}
                onChange={(v) => update("commuteCostPerDay", v)}
                min={0}
                max={20}
                step={0.50}
                formatValue={(v) => `£${v.toFixed(2)}/day`}
              />
              <p className="text-xs text-secondary">
                Annual commute: {formatGBP(Math.round(commuteCostAnnual))}/yr — reduces hourly net to {formatGBP2(hourlyNetAfterCommute)}/hr
              </p>
            </div>
          )}
        </div>

        {/* RIGHT */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Real Hourly Rate"
            value={formatGBP2(inputs.includeCommute ? hourlyNetAfterCommute : hourlyNet)}
            sublabel={inputs.includeCommute ? "After commute costs" : "Net (after tax & NI)"}
            variant="primary"
          />

          <ResultCard
            label="Gross Hourly Rate"
            value={formatGBP2(hourlyGross)}
            sublabel={`${formatGBP2(inputs.grossAnnual / 12)}/month gross`}
            variant="neutral"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Key Numbers</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Annual hours</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {Math.round(annualHours).toLocaleString()}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly take-home</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(result.netMonthly)}/mo
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Effective tax rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {(result.effectiveRate * 100).toFixed(1)}%
              </span>
            </div>
            {inputs.includeCommute && (
              <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Commute cost/yr</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">
                  -{formatGBP(Math.round(commuteCostAnnual))}
                </span>
              </div>
            )}
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">
              UK Average Comparison
            </p>
            <div className="w-full bg-primary/10 rounded-full h-2 mb-2">
              <div
                className="bg-primary h-2 rounded-full"
                style={{ width: `${Math.min(100, (inputs.grossAnnual / 55000) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between">
              <span className="text-xs text-secondary">UK avg: £38,400</span>
              <span className="text-xs font-semibold text-primary">
                {inputs.grossAnnual >= 38400 ? "+" : ""}{formatGBP(inputs.grossAnnual - 38400)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
