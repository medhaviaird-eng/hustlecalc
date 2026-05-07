// src/components/calculators/UkNationalInsuranceCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeEmployeeNI } from "@/lib/uk-tax-engine";

export function UkNationalInsuranceCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(35000);

  const ni = computeEmployeeNI(grossAnnual);
  const monthlyNI = ni / 12;
  const weeklyNI = ni / 52;

  const primaryThreshold = 12570;
  const upperEarningsLimit = 50270;
  const niabableIncome = Math.max(0, grossAnnual - primaryThreshold);

  const band1Income = Math.min(niabableIncome, upperEarningsLimit - primaryThreshold);
  const band2Income = Math.max(0, niabableIncome - band1Income);
  const band1NI = band1Income * 0.08;
  const band2NI = band2Income * 0.02;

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
            helper="Your total annual salary before any deductions"
          />
          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>2024-25 NI rates:</strong> No NI on first £12,570. 8% on £12,571–£50,270. 2% above £50,270.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Annual NI Contribution"
            value={formatGBP(Math.round(ni))}
            sublabel={`${(ni / grossAnnual * 100).toFixed(1)}% of gross salary`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">NI Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">8% band (£12,571–£50,270)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(band1NI))}
              </span>
            </div>
            {band2Income > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">2% band (£50,271+)</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatGBP(Math.round(band2NI))}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP(Math.round(ni))}
              </span>
            </div>
          </div>

          <ResultCard
            label="Monthly NI"
            value={formatGBP2(monthlyNI)}
            sublabel="Deducted from your pay each month"
            variant="neutral"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">Weekly NI</p>
            <p className="font-serif text-2xl text-primary">{formatGBP2(weeklyNI)}</p>
            <p className="text-xs text-secondary mt-1">That's {formatGBP2(weeklyNI * 52)}/yr</p>
          </div>
        </div>
      </div>
    </div>
  );
}
