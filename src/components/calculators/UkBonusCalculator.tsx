// src/components/calculators/UkBonusCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";

export function UkBonusCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(40000);
  const [bonusAmount, setBonusAmount] = useState(5000);
  const [country, setCountry] = useState<string>("england");

  const marginalRate = grossAnnual > 125140 ? 0.45 : grossAnnual > 37700 ? 0.40 : 0.20;
  const taxOnBonus = bonusAmount * marginalRate;
  const niOnLower = Math.min(bonusAmount, Math.max(0, 50270 - grossAnnual)) * 0.08;
  const niOnUpper = Math.max(0, bonusAmount - Math.max(0, 50270 - grossAnnual)) * 0.02;
  const totalNiOnBonus = niOnLower + niOnUpper;
  const netBonus = bonusAmount - taxOnBonus - totalNiOnBonus;
  const employerNIOnBonus =
    Math.max(0, grossAnnual + bonusAmount - 9100) * 0.138 -
    Math.max(0, grossAnnual - 9100) * 0.138;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Your annual salary"
            prefix="£"
            value={grossAnnual.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
          />
          <InputField
            label="Bonus amount"
            prefix="£"
            value={bonusAmount.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setBonusAmount(Number(raw) || 0);
            }}
          />
          <SelectField
            label="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            options={[
              { value: "england", label: "England & Wales" },
              { value: "scotland", label: "Scotland" },
              { value: "northern_ireland", label: "Northern Ireland" },
            ]}
          />
          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>BR tax code:</strong> If your bonus is paid under a BR/D0 tax code, it may all be taxed at 20% or 40% respectively — not your true marginal rate. Use HMRC's tax checker if unsure.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Net Bonus"
            value={formatGBP2(netBonus)}
            sublabel={`Taxed at ${(marginalRate * 100).toFixed(0)}% marginal rate`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Bonus Deductions</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Income tax ({marginalRate * 100}%)</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(Math.round(taxOnBonus))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">National Insurance</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP2(totalNiOnBonus)}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total deductions</span>
              <span className="text-sm font-bold text-red-600 tabular-nums">
                {formatGBP(Math.round(taxOnBonus + totalNiOnBonus))}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">As a % of Gross</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">You keep</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {((netBonus / bonusAmount) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">HMRC takes</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                {((1 - netBonus / bonusAmount) * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Employer Cost</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Bonus paid</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(bonusAmount)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Employer's NI on bonus</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                +{formatGBP2(employerNIOnBonus)}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total employer cost</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP2(bonusAmount + employerNIOnBonus)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}