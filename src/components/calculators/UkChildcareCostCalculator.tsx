"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";

type NurseryType = "nursery" | "childminder" | "au_pair";
type Region = "london" | "rest_of_uk";

interface ChildcareInputs {
  childAge: number;
  nurseryType: NurseryType;
  hoursPerWeek: number;
  hourlyRate: number;
  numChildren: number;
  region: Region;
  eligible30Hours: boolean;
  useTaxFreeChildcare: boolean;
  employerVoucherWeekly: number;
}

const INITIAL: ChildcareInputs = {
  childAge: 2,
  nurseryType: "nursery",
  hoursPerWeek: 40,
  hourlyRate: 7.25,
  numChildren: 1,
  region: "london",
  eligible30Hours: false,
  useTaxFreeChildcare: true,
  employerVoucherWeekly: 0,
};

const NURSERY_TYPE_OPTIONS = [
  { value: "nursery", label: "Nursery" },
  { value: "childminder", label: "Childminder" },
  { value: "au_pair", label: "Au pair / nanny" },
];

const REGION_OPTIONS = [
  { value: "london", label: "London" },
  { value: "rest_of_uk", label: "Rest of UK" },
];

const AVERAGE_RATES: Record<Region, number> = {
  london: 290,
  rest_of_uk: 140,
};

export function UkChildcareCostCalculator() {
  const [inputs, setInputs] = useState<ChildcareInputs>(INITIAL);

  const update = <K extends keyof ChildcareInputs>(
    key: K,
    value: ChildcareInputs[K]
  ) => setInputs((prev) => ({ ...prev, [key]: value }));

  // Raw weekly cost
  const hourlyWeeklyCost = inputs.hourlyRate * inputs.hoursPerWeek * inputs.numChildren;
  const flatWeeklyCost = inputs.nurseryType !== "au_pair"
    ? 0
    : inputs.hourlyRate * inputs.hoursPerWeek * inputs.numChildren;
  const weeklyRawCost = inputs.nurseryType === "au_pair"
    ? flatWeeklyCost
    : inputs.hourlyRate * inputs.hoursPerWeek * inputs.numChildren;

  // Estimate base weekly cost if no hourly rate entered
  const effectiveHourlyRate = inputs.hourlyRate > 0
    ? inputs.hourlyRate
    : AVERAGE_RATES[inputs.region] / 40;

  const weeklyGrossCost = inputs.nurseryType === "au_pair"
    ? inputs.hourlyRate * inputs.hoursPerWeek * inputs.numChildren
    : effectiveHourlyRate * inputs.hoursPerWeek * inputs.numChildren;

  const monthlyGrossCost = weeklyGrossCost * (52 / 12);
  const annualGrossCost = weeklyGrossCost * 52;

  // 15 free hours (England, age 3-4)
  const ageEligible15 = inputs.childAge >= 3 && inputs.childAge <= 4;
  const free15WeeklyHours = ageEligible15 ? Math.min(inputs.hoursPerWeek, 15) : 0;
  const free15WeeklySaving = ageEligible15
    ? free15WeeklyHours * effectiveHourlyRate * inputs.numChildren
    : 0;

  // 30 free hours (income-eligible, age 3-4)
  const ageEligible30 = inputs.childAge >= 3 && inputs.childAge <= 4;
  const free30WeeklyHours = ageEligible30 && inputs.eligible30Hours
    ? Math.min(inputs.hoursPerWeek, 30)
    : 0;
  const free30WeeklySaving = ageEligible30 && inputs.eligible30Hours
    ? free30WeeklyHours * effectiveHourlyRate * inputs.numChildren
    : 0;

  const freeHoursSaving = Math.max(free15WeeklySaving, free30WeeklySaving);

  // Tax-free childcare: 20% on up to £2,000/child/year (max 20% of £10,000 = £2,000)
  const taxFreeAnnualEligible = Math.min(
    annualGrossCost,
    10000 * inputs.numChildren
  );
  const taxFreeSaving = inputs.useTaxFreeChildcare
    ? taxFreeAnnualEligible * 0.20
    : 0;

  // Employer childcare vouchers reduce net cost
  const voucherAnnualSaving = inputs.employerVoucherWeekly * 52;

  // Net cost after all support
  const annualNetCost = Math.max(0, annualGrossCost - freeHoursSaving * 52 - taxFreeSaving - voucherAnnualSaving);
  const monthlyNetCost = annualNetCost / 12;
  const weeklyNetCost = annualNetCost / 52;

  const weeklyNetAfterSupport = weeklyGrossCost - freeHoursSaving;
  const monthlyAfterSupport = weeklyNetAfterSupport * (52 / 12);
  const annualAfterSupport = weeklyNetAfterSupport * 52;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-4">
            <SelectField
              label="Child's age"
              value={inputs.childAge.toString()}
              onChange={(e) => update("childAge", Number(e.target.value))}
              options={[
                { value: "0", label: "Under 1" },
                { value: "1", label: "1 year old" },
                { value: "2", label: "2 years old" },
                { value: "3", label: "3 years old" },
                { value: "4", label: "4 years old" },
                { value: "5", label: "5 years old (Reception)" },
              ]}
            />

            <SelectField
              label="Childcare type"
              value={inputs.nurseryType}
              onChange={(e) => update("nurseryType", e.target.value as NurseryType)}
              options={NURSERY_TYPE_OPTIONS}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <SelectField
              label="Region"
              value={inputs.region}
              onChange={(e) => update("region", e.target.value as Region)}
              options={REGION_OPTIONS}
            />

            <InputField
              label="Number of children"
              value={inputs.numChildren > 0 ? inputs.numChildren.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                update("numChildren", Math.max(1, Number(raw) || 1));
              }}
              helper="Sibling discount may apply"
            />
          </div>

          <SliderInput
            label="Hours per week"
            value={inputs.hoursPerWeek}
            onChange={(v) => update("hoursPerWeek", v)}
            min={5}
            max={50}
            step={1}
            formatValue={(v) => `${v}h`}
          />

          <InputField
            label="Hourly rate"
            prefix="£"
            value={inputs.hourlyRate > 0 ? inputs.hourlyRate.toFixed(2) : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9.]/g, "");
              update("hourlyRate", Number(raw) || 0);
            }}
            helper={
              inputs.hourlyRate === 0
                ? `Average: £${AVERAGE_RATES[inputs.region]}/week nursery`
                : undefined
            }
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Government Support
            </p>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={inputs.eligible30Hours}
                onChange={(e) => update("eligible30Hours", e.target.checked)}
                className="mt-0.5 accent-primary"
              />
              <div>
                <span className="text-sm font-medium text-primary">
                  30 Hours Free Childcare
                </span>
                <p className="text-xs text-secondary mt-0.5">
                  Income-based. Children aged 3-4 in England. Requires both parents working min. 16h/week at NLW.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={inputs.useTaxFreeChildcare}
                onChange={(e) => update("useTaxFreeChildcare", e.target.checked)}
                className="mt-0.5 accent-primary"
              />
              <div>
                <span className="text-sm font-medium text-primary">
                  Tax-Free Childcare
                </span>
                <p className="text-xs text-secondary mt-0.5">
                  20% top-up on childcare costs up to £10,000/child/year (£2,000 saved max).
                </p>
              </div>
            </label>

            <InputField
              label="Employer childcare vouchers (weekly)"
              prefix="£"
              value={inputs.employerVoucherWeekly > 0 ? inputs.employerVoucherWeekly.toFixed(2) : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9.]/g, "");
                update("employerVoucherWeekly", Number(raw) || 0);
              }}
              helper="If your employer offers childcare vouchers"
            />
          </div>

          {ageEligible15 && !inputs.eligible30Hours && (
            <div className="bg-green-50 border border-green-300 rounded-card p-4">
              <p className="text-xs text-green-800 leading-relaxed">
                <strong>15 free hours:</strong> Your child (age 3-4) qualifies for 15 free hours/week in England.
                {inputs.region === "london"
                  ? " London's higher nursery rates mean the saving is more valuable."
                  : " Combined with Tax-Free Childcare, this covers most part-time nursery needs."}
              </p>
            </div>
          )}

          {inputs.eligible30Hours && (
            <div className="bg-green-50 border border-green-300 rounded-card p-4">
              <p className="text-xs text-green-800 leading-relaxed">
                <strong>30 free hours active:</strong> {formatGBP(free30WeeklySaving)}/week saving. Note: only applies
                during term-time; some providers charge a top-up fee during holidays.
              </p>
            </div>
          )}

          {!ageEligible15 && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Free hours:</strong> Available for children aged 3-4 in England. Under 3s may qualify for
                15 free hours if the parent is working 16h+/week.
              </p>
            </div>
          )}
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Weekly Gross Cost"
            value={formatGBP2(weeklyGrossCost)}
            sublabel={`${formatGBP2(weeklyGrossCost * inputs.numChildren)} per child × ${inputs.numChildren}`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Government Support Breakdown
            </p>

            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">
                15 free hours{inputs.eligible30Hours ? " (absorbed by 30h)" : ""}
              </span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {formatGBP2(free15WeeklySaving)}/wk
              </span>
            </div>

            {inputs.eligible30Hours && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">30 free hours saving</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  {formatGBP2(free30WeeklySaving)}/wk
                </span>
              </div>
            )}

            {inputs.useTaxFreeChildcare && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Tax-Free Childcare (20%)</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  {formatGBP2(taxFreeSaving / 52)}/wk
                </span>
              </div>
            )}

            {inputs.employerVoucherWeekly > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Employer voucher</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  {formatGBP2(voucherAnnualSaving / 52)}/wk
                </span>
              </div>
            )}

            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total weekly saving</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">
                {formatGBP2(
                  (freeHoursSaving + taxFreeSaving / 52 + voucherAnnualSaving / 52)
                )}
                /wk
              </span>
            </div>
          </div>

          <ResultCard
            label="Weekly Net Cost"
            value={formatGBP2(weeklyNetCost)}
            sublabel={`${formatGBP2(monthlyNetCost)}/month · ${formatGBP2(annualNetCost)}/year`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Annual Cost Summary
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross annual cost</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(annualGrossCost)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Free hours saving</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                -{formatGBP2(freeHoursSaving * 52)}
              </span>
            </div>
            {inputs.useTaxFreeChildcare && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Tax-Free Childcare</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  -{formatGBP2(taxFreeSaving)}
                </span>
              </div>
            )}
            {inputs.employerVoucherWeekly > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Employer vouchers</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  -{formatGBP2(voucherAnnualSaving)}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net annual cost</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP2(annualNetCost)}
              </span>
            </div>
          </div>

          <ResultCard
            label="Monthly Net Cost"
            value={formatGBP2(monthlyNetCost)}
            sublabel={`${formatGBP2(weeklyNetCost)}/week`}
            variant="neutral"
          />
        </div>
      </div>
    </div>
  );
}
