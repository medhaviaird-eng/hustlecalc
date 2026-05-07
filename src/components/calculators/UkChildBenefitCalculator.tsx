"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

export function UkChildBenefitCalculator() {
  const [numChildren, setNumChildren] = useState(2);
  const [householdIncome, setHouseholdIncome] = useState(65000);

  const HCTC_THRESHOLD = 60000;
  const HCTC_CUTOFF = 80000;
  const HCTC_RATE = 0.10;
  const FIRST_CHILD = 1394;
  const ADDITIONAL_CHILD = 927;

  const firstChild = FIRST_CHILD;
  const additionalChildren = Math.max(0, numChildren - 1) * ADDITIONAL_CHILD;
  const grossBenefit = firstChild + additionalChildren;
  const incomeOverThreshold = Math.max(0, householdIncome - HCTC_THRESHOLD);
  const clawbackBand = HCTC_CUTOFF - HCTC_THRESHOLD;
  const clawbackPercent = Math.min(1, incomeOverThreshold / clawbackBand);
  const annualClawback = grossBenefit * clawbackPercent;
  const netBenefit = grossBenefit - annualClawback;
  const monthlyNet = netBenefit / 12;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <SliderInput
            label="Number of children"
            value={numChildren}
            onChange={setNumChildren}
            min={1}
            max={5}
            step={1}
            formatValue={(v) => `${v} child${v > 1 ? "ren" : ""}`}
          />

          <InputField
            label="Household adjusted income"
            prefix="£"
            value={householdIncome.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setHouseholdIncome(Number(raw) || 0);
            }}
            helper="The higher earner's income. If you're the only earner, this is your income."
          />

          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>2024-25 Child Benefit:</strong> £1,394/yr for first child, £927/yr for each additional child. The "tax charge" (HCTC taper) claws back 10% of child benefit for every £100 your income exceeds £60,000 — fully clawed back at £80,000+.
            </p>
          </div>

          {householdIncome > HCTC_CUTOFF && (
            <div className="bg-red-50 border border-red-300 rounded-card p-4">
              <p className="text-xs text-red-800 leading-relaxed">
                <strong>Full clawback:</strong> At {formatGBP(householdIncome)}/yr, HMRC will reclaim all {formatGBP(grossBenefit)}/yr of child benefit through your tax return. You're effectively paying the charge to HMRC.
              </p>
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Monthly Child Benefit"
            value={formatGBP(Math.round(monthlyNet))}
            sublabel={netBenefit < grossBenefit ? `£${Math.round(grossBenefit - netBenefit)}/yr clawed back` : "Tax-free"}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Child Benefit Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">First child (£1,394/yr)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(firstChild)}</span>
            </div>
            {additionalChildren > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">{numChildren - 1}× additional (£927/yr)</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(additionalChildren)}</span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Gross annual benefit</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(grossBenefit)}</span>
            </div>
            {annualClawback > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">HCTC clawback ({Math.round(clawbackPercent * 100)}%)</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP(Math.round(annualClawback))}</span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net annual benefit</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(netBenefit))}</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">HCTC Taper at Your Income</p>
            {[
              { income: 55000, label: "£55,000 — below taper" },
              { income: 65000, label: "£65,000 — partial clawback" },
              { income: 75000, label: "£75,000 — significant clawback" },
              { income: 85000, label: "£85,000 — full clawback" },
            ].map(({ income, label }) => {
              const excess = Math.max(0, income - HCTC_THRESHOLD);
              const pct = Math.min(1, excess / clawbackBand);
              const clawback = grossBenefit * pct;
              const net = grossBenefit - clawback;
              return (
                <div key={income} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">{label}</span>
                  <span className={`text-sm font-semibold tabular-nums ${income === householdIncome ? "text-primary" : "text-secondary"}`}>
                    {formatGBP(Math.round(net))}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
