"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";

export function UkRentAffordabilityCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(35000);
  const [country, setCountry] = useState<string>("england");

  const taxResult = computeFullUkTaxBreakdown({
    grossAnnual,
    country: country as Country,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const netMonthly = taxResult.netMonthly;
  const grossMonthly = grossAnnual / 12;
  const safeRentGross = grossMonthly * 0.33; // 33% of gross
  const safeRentNet = netMonthly * 0.33; // 33% of net

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={grossAnnual.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-primary">Country</span>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary"
            >
              <option value="england">England & Wales</option>
              <option value="scotland">Scotland</option>
              <option value="northern_ireland">Northern Ireland</option>
            </select>
          </div>

          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Rule of thumb:</strong> Rent should be ≤ 30-33% of your gross monthly income to leave room for bills, savings, and a comfortable lifestyle. Above 40% is generally considered "rent burdened."
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Safe Rent Range"
            value={formatGBP2(safeRentGross)}
            sublabel="≤ 33% of gross monthly income"
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Rent Benchmarks</p>
            {[
              { label: "Conservative (30%)", amount: grossMonthly * 0.30, color: "#4A7C59" },
              { label: "Safe (33%)", amount: grossMonthly * 0.33, color: "#0F4C5C" },
              { label: "Stretch (40%)", amount: grossMonthly * 0.40, color: "#E07B39" },
              { label: "Danger (50%+)", amount: grossMonthly * 0.50, color: "#C0392B" },
            ].map(({ label, amount, color }) => (
              <div key={label} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                  <span className="text-sm text-secondary">{label}</span>
                </div>
                <span className="text-sm font-semibold tabular-nums" style={{ color }}>{formatGBP2(amount)}/mo</span>
              </div>
            ))}
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Your Numbers</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross monthly</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(grossMonthly)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Net monthly</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(netMonthly)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Effective tax rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{(taxResult.effectiveRate * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}