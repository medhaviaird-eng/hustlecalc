"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { computeIncomeTax, getPersonalAllowance, type Country } from "@/lib/uk-tax-engine";

const COUNTRY_OPTIONS = [
  { value: "england", label: "England & Wales" },
  { value: "scotland", label: "Scotland (different bands)" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

export function UkIncomeTaxCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(35000);
  const [country, setCountry] = useState<Country>("england");
  const [pensionAnnual, setPensionAnnual] = useState(0);

  const taxableIncome = Math.max(0, grossAnnual - pensionAnnual);
  const personalAllowance = getPersonalAllowance(taxableIncome);
  const incomeTax = computeIncomeTax(taxableIncome, country);
  const monthlyTax = incomeTax / 12;

  // Band breakdown for England & Wales
  const taxableAfterPA = Math.max(0, taxableIncome - personalAllowance);
  const basicRateBand = Math.min(taxableAfterPA, 37700);
  const higherRateIncome = Math.max(0, taxableAfterPA - 37700);
  const higherRateBand = Math.min(higherRateIncome, 125140 - 37700);
  const additionalRateBand = Math.max(0, taxableAfterPA - 125140);
  const basicTax = basicRateBand * 0.20;
  const higherTax = higherRateBand * 0.40;
  const additionalTax = additionalRateBand * 0.45;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={grossAnnual > 0 ? grossAnnual.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
          />

          <SelectField
            label="Country (for tax band)"
            value={country}
            onChange={(e) => setCountry(e.target.value as Country)}
            options={COUNTRY_OPTIONS}
          />

          <SliderInput
            label="Pension contribution (annual)"
            value={pensionAnnual}
            onChange={setPensionAnnual}
            min={0}
            max={60000}
            step={500}
            formatValue={(v) => `£${v.toLocaleString()}`}
          />

          {country === "scotland" && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Scotland:</strong> Starter 19% (first £7,500), Basic 20% (£7,500–£43,137), Intermediate 21% (£43,138–£125,140), then 42%+. Different from England & Wales.
              </p>
            </div>
          )}

          {taxableIncome > 100000 && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>PA taper:</strong> Income over £100,000 reduces personal allowance by £1 for every £2 over. Your PA is {formatGBP(personalAllowance)}, down from £12,570.
              </p>
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Annual Income Tax"
            value={formatGBP(Math.round(incomeTax))}
            sublabel={`${(incomeTax / Math.max(1, taxableAfterPA) * 100).toFixed(1)}% effective rate`}
            variant="primary"
          />

          {country === "england" && (
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Band Breakdown (E&W)</p>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Basic 20% (up to £37,700)</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatGBP(Math.round(basicTax))}
                </span>
              </div>
              {higherRateBand > 0 && (
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">Higher 40% (£37,701–£125,140)</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {formatGBP(Math.round(higherTax))}
                  </span>
                </div>
              )}
              {additionalRateBand > 0 && (
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">Additional 45% (£125,140+)</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {formatGBP(Math.round(additionalTax))}
                  </span>
                </div>
              )}
              <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Total tax</span>
                <span className="text-sm font-bold text-primary tabular-nums">
                  {formatGBP(Math.round(incomeTax))}
                </span>
              </div>
            </div>
          )}

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Allowances</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Personal Allowance</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {formatGBP(personalAllowance)}
              </span>
            </div>
            {pensionAnnual > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Pension deduction</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  -{formatGBP(pensionAnnual)}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Taxable income</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP(taxableAfterPA)}
              </span>
            </div>
          </div>

          <ResultCard
            label="Monthly Tax"
            value={formatGBP(Math.round(monthlyTax))}
            sublabel={`${formatGBP(Math.round(incomeTax / 52))}/week`}
            variant="neutral"
          />
        </div>
      </div>
    </div>
  );
}
