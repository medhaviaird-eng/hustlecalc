"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function project(start: number, annualRate: number, years: number): number {
  return start * Math.pow(1 + annualRate / 100, years);
}

export function UkIsaCalculator() {
  const [lumpSum, setLumpSum] = useState(5000);
  const [monthly, setMonthly] = useState(200);
  const [isaType, setIsaType] = useState<string>("stocks");
  const [years, setYears] = useState(10);
  const [annualContribution, setAnnualContribution] = useState(20000);

  const limits: Record<string, number> = { stocks: 20000, cash: 2000, lifetime: 4000 };
  const rates: Record<string, number> = { stocks: 7, cash: 4.5, lifetime: 5.5 }; // illustrative growth rates

  const rate = rates[isaType] ?? 7;
  const limit = limits[isaType] ?? 20000;
  const lisaBonus = isaType === "lifetime" ? 0.25 : 0; // LISA gets 25% government bonus

  // Future value with monthly contributions
  const r = rate / 100 / 12;
  const n = years * 12;
  const lumpFuture = lumpSum * Math.pow(1 + r, n);
  // Monthly contribution cap based on annual limit
  const annualAllowed = Math.min(annualContribution, limit);
  const monthlyCapped = annualAllowed / 12;
  const monthlyFuture = monthlyCapped > 0 && r > 0
    ? monthlyCapped * ((Math.pow(1 + r, n) - 1) / r)
    : monthlyCapped * n;
  const totalFuture = lumpFuture + monthlyFuture;
  const lisaBonusAmount = isaType === "lifetime" ? totalFuture * 0.25 / 1.25 : 0; // bonus on total including bonus
  // Actually: LISA bonus is 25% of what you pay in, up to £1k/yr
  const maxLISAAnnual = 4000;
  const annualPaidToLISA = Math.min(annualAllowed, maxLISAAnnual);
  const lisaTotalBonus = annualPaidToLISA * 0.25;
  const totalWithBonus = isaType === "lifetime" ? totalFuture + lisaTotalBonus * years : totalFuture;
  const totalContributions = lumpSum + monthly * n / years * years;
  // simplified: just total contributions over period
  const totalContribsCalc = lumpSum + monthly * n;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <SelectField
            label="ISA type"
            value={isaType}
            onChange={(e) => setIsaType(e.target.value)}
            options={[
              { value: "stocks", label: "Stocks & Shares ISA" },
              { value: "cash", label: "Cash ISA" },
              { value: "lifetime", label: "Lifetime ISA (LISA)" },
            ]}
          />

          <InputField
            label="Starting lump sum"
            prefix="£"
            value={lumpSum.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setLumpSum(Number(raw) || 0);
            }}
          />

          <SliderInput
            label="Monthly contribution"
            value={monthly}
            onChange={setMonthly}
            min={0}
            max={limit / 12}
            step={10}
            formatValue={(v) => `£${v}/month`}
            helper={`Annual limit: £${limit.toLocaleString()} (${isaType === "lifetime" ? "Lifetime ISA" : isaType === "stocks" ? "S&S ISA" : "Cash ISA"})`}
          />

          <SliderInput
            label="Investment period"
            value={years}
            onChange={setYears}
            min={1}
            max={40}
            step={1}
            formatValue={(v) => `${v} years`}
          />

          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Note:</strong> Growth rates are illustrative estimates, not guaranteed. Stocks & Shares ISAs can go down as well as up. Past performance is not a reliable indicator of future results.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label={`Projected Value (${years}yr)`}
            value={formatGBP(Math.round(isaType === "lifetime" ? totalWithBonus : totalFuture))}
            sublabel={isaType === "lifetime" ? "incl. £1 bonus per £4 saved" : `at ${rate}% avg growth`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Projection Breakdown</p>
            {[
              { label: "Lump sum at end", amount: Math.round(lumpFuture) },
              { label: "Contributions at end", amount: Math.round(monthlyFuture) },
              { label: "Total growth", amount: Math.round(isaType === "lifetime" ? totalWithBonus : totalFuture) - Math.round(lumpSum + monthlyFuture) },
            ].map(({ label, amount }) => (
              <div key={label} className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">{label}</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(amount)}</span>
              </div>
            ))}
            {isaType === "lifetime" && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">LISA bonus (25%)</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">+{formatGBP(Math.round(lisaTotalBonus * years))}</span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP(Math.round(isaType === "lifetime" ? totalWithBonus : totalFuture))}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Annual Growth at Different Periods</p>
            {[5, 10, 20, 30].map((yr) => {
              const fv = isaType === "lifetime"
                ? project(lumpSum, rate, yr) + monthly * yr + (Math.min(annualContribution, limit) * 0.25 * yr)
                : project(lumpSum, rate, yr) + monthly * yr;
              return (
                <div key={yr} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">{yr} years</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(fv))}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}