"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

const REGIONS = [
  { name: "London", rentIndex: 180, costIndex: 135 },
  { name: "South East", rentIndex: 130, costIndex: 110 },
  { name: "South West", rentIndex: 105, costIndex: 100 },
  { name: "East of England", rentIndex: 110, costIndex: 105 },
  { name: "West Midlands", rentIndex: 90, costIndex: 92 },
  { name: "East Midlands", rentIndex: 85, costIndex: 90 },
  { name: "Yorkshire", rentIndex: 80, costIndex: 88 },
  { name: "North West", rentIndex: 82, costIndex: 90 },
  { name: "North East", rentIndex: 65, costIndex: 82 },
  { name: "Scotland", rentIndex: 90, costIndex: 100 },
  { name: "Wales", rentIndex: 72, costIndex: 85 },
  { name: "Northern Ireland", rentIndex: 65, costIndex: 80 },
];

const BASE = 100; // UK average = 100

export function UkCostOfLivingCalculator() {
  const [salary, setSalary] = useState(40000);
  const [baseRegion, setBaseRegion] = useState("UK Average");
  const [compareRegion, setCompareRegion] = useState("London");

  const base = REGIONS.find(r => r.name === baseRegion) ?? REGIONS[0];
  const compare = REGIONS.find(r => r.name === compareRegion) ?? REGIONS[1];

  const baseNetMonthly = salary * 0.72 / 12; // rough UK net
  const baseRent = baseNetMonthly * 0.30;
  const compareRent = baseRent * (compare.rentIndex / base.rentIndex);
  const salaryInCompare = salary * (compare.costIndex / base.costIndex);
  const purchasingPower = (salary * (base.costIndex / compare.costIndex));

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Your annual salary"
            prefix="£"
            value={salary.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setSalary(Number(raw) || 0);
            }}
          />
          <SelectField
            label="Compare from"
            value={baseRegion}
            onChange={(e) => setBaseRegion(e.target.value)}
            options={REGIONS.map(r => ({ value: r.name, label: r.name }))}
          />
          <SelectField
            label="Compare to"
            value={compareRegion}
            onChange={(e) => setCompareRegion(e.target.value)}
            options={REGIONS.map(r => ({ value: r.name, label: r.name }))}
          />
          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Cost indices:</strong> UK average = 100. London is 35% above average. North East is 18% below. Rent varies more than general cost of living.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="True Purchasing Power"
            value={formatGBP2(purchasingPower / 12)}
            sublabel={`£${Math.round(purchasingPower)}/yr in ${compareRegion}`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Regional Comparison</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Salary in {compareRegion}</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(salaryInCompare / 12)}/mo</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Rent equivalent</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(compareRent)}/mo</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Cost vs {baseRegion}</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{compare.costIndex > base.costIndex ? "+" : ""}{compare.costIndex - base.costIndex}%</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">All UK Regions</p>
            <div className="flex flex-col gap-1.5">
              {REGIONS.sort((a, b) => a.costIndex - b.costIndex).map((r) => (
                <div key={r.name} className="flex items-center justify-between gap-3">
                  <span className={`text-xs ${r.name === compareRegion ? "font-semibold text-primary" : "text-secondary"}`}>{r.name}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-primary/10 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full" style={{ width: `${r.costIndex}%`, backgroundColor: r.costIndex > 120 ? "#C0392B" : r.costIndex < 90 ? "#4A7C59" : "#0F4C5C" }} />
                    </div>
                    <span className="text-xs text-secondary tabular-nums w-8 text-right">{r.costIndex}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
