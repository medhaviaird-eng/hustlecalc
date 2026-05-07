"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";

export function UkPayRiseCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(38000);
  const [riseAmount, setRiseAmount] = useState(3000);
  const [country, setCountry] = useState<Country>("england");

  const currentResult = computeFullUkTaxBreakdown({
    grossAnnual,
    country,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const newGross = grossAnnual + riseAmount;
  const newResult = computeFullUkTaxBreakdown({
    grossAnnual: newGross,
    country,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const netRiseAnnual = newResult.netAnnual - currentResult.netAnnual;
  const netRiseMonthly = netRiseAnnual / 12;
  const netRisePercent = riseAmount > 0 ? (netRiseAnnual / riseAmount) * 100 : 0;
  const additionalTax = riseAmount - netRiseAnnual;
  const additionalNI = newResult.nationalInsurance - currentResult.nationalInsurance;

  const crossedHigherRate = grossAnnual < 50271 && newGross >= 50271;
  const crossedAdditional = grossAnnual < 125141 && newGross >= 125141;
  const lostPA = grossAnnual < 100000 && newGross >= 100000;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Current annual salary"
            prefix="£"
            value={grossAnnual.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
          />

          <SliderInput
            label="Pay rise amount"
            value={riseAmount}
            onChange={setRiseAmount}
            min={0}
            max={Math.min(100000 - grossAnnual, 50000)}
            step={500}
            formatValue={(v) => `+£${v.toLocaleString()}`}
          />

          <SelectField
            label="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value as Country)}
            options={[
              { value: "england", label: "England & Wales" },
              { value: "scotland", label: "Scotland" },
              { value: "northern_ireland", label: "Northern Ireland" },
            ]}
          />

          {(crossedHigherRate || crossedAdditional || lostPA) && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4 flex flex-col gap-2">
              {crossedHigherRate && (
                <p className="text-xs text-amber-800">
                  <strong>⚠ 40% band:</strong> Part of your raise taxed at 40% instead of 20%.
                </p>
              )}
              {crossedAdditional && (
                <p className="text-xs text-amber-800">
                  <strong>⚠ 45% band:</strong> Your raise crosses into the additional rate band.
                </p>
              )}
              {lostPA && (
                <p className="text-xs text-amber-800">
                  <strong>⚠ Personal Allowance taper:</strong> Income above £100,000 reduces PA by £1 per £2 — costing an extra 20-60% on the portion of the raise above £100,000.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Net Monthly Gain"
            value={formatGBP2(netRiseMonthly)}
            sublabel={`of £${(riseAmount / 12).toFixed(0)}/mo gross rise`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Rise Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross rise</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                +{formatGBP(riseAmount)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Additional tax</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(Math.round(additionalTax))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Additional NI</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(Math.round(additionalNI))}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net annual gain</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">
                +{formatGBP(Math.round(netRiseAnnual))}
              </span>
            </div>
          </div>

          <ResultCard
            label="What You Keep"
            value={`${netRisePercent.toFixed(1)}%`}
            sublabel={`of your £${riseAmount.toLocaleString()} raise`}
            variant="neutral"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Before vs After</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly take-home (now)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(currentResult.netMonthly)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly take-home (after)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(newResult.netMonthly)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}