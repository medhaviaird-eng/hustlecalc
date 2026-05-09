"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP2, computeFullUkTaxBreakdown } from "@/lib/uk-tax-engine";
import { TaxBreakdownChart } from "@/components/ui/TaxBreakdownChart";
import { copyToClipboard } from "@/lib/sharing";
import { Button } from "@/components/ui/Button";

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
const UK_AVERAGE_INFLATION = 2.5; // Bank of England target

// City-level data for London vs other UK cities comparison
const CITIES = [
  { name: "London", rent: 1800, groceries: 520, transport: 180, utilities: 200, dining: 150 },
  { name: "Birmingham", rent: 950, groceries: 320, transport: 100, utilities: 160, dining: 80 },
  { name: "Manchester", rent: 1000, groceries: 310, transport: 110, utilities: 155, dining: 85 },
  { name: "Leeds", rent: 850, groceries: 290, transport: 95, utilities: 145, dining: 70 },
  { name: "Liverpool", rent: 780, groceries: 280, transport: 90, utilities: 140, dining: 65 },
  { name: "Bristol", rent: 1150, groceries: 340, transport: 120, utilities: 165, dining: 95 },
  { name: "Edinburgh", rent: 1100, groceries: 330, transport: 115, utilities: 170, dining: 90 },
  { name: "Glasgow", rent: 800, groceries: 285, transport: 90, utilities: 135, dining: 68 },
  { name: "Newcastle", rent: 720, groceries: 270, transport: 85, utilities: 125, dining: 60 },
  { name: "Brighton", rent: 1200, groceries: 350, transport: 125, utilities: 170, dining: 100 },
  { name: "Cambridge", rent: 1300, groceries: 360, transport: 130, utilities: 175, dining: 105 },
];

export function UkCostOfLivingCalculator() {
  const [salary, setSalary] = useState(40000);
  const [baseRegion, setBaseRegion] = useState("UK Average");
  const [compareRegion, setCompareRegion] = useState("London");
  const [salaryGrowth, setSalaryGrowth] = useState(3.0);
  const [years, setYears] = useState(5);
  const [compareCity, setCompareCity] = useState("Manchester");
  const [baseCity, setBaseCity] = useState("London");

  const base = REGIONS.find(r => r.name === baseRegion) ?? REGIONS[0];
  const compare = REGIONS.find(r => r.name === compareRegion) ?? REGIONS[1];

  // Use tax engine for accurate net income calculation
  const taxBreakdown = computeFullUkTaxBreakdown({
    grossAnnual: salary,
    country: 'england',
    studentLoanPlan: 'none',
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const baseNetMonthly = taxBreakdown.netMonthly;
  const baseRent = baseNetMonthly * 0.30;
  const compareRent = baseRent * (compare.rentIndex / base.rentIndex);
  const salaryInCompare = salary * (compare.costIndex / base.costIndex);
  const purchasingPower = (salary * (base.costIndex / compare.costIndex));

  // Future purchasing power accounting for salary growth vs inflation differential
  const realSalaryGrowth = Math.max(0, salaryGrowth - UK_AVERAGE_INFLATION);
  const futureSalary = salary * Math.pow(1 + salaryGrowth / 100, years);
  const futurePurchasingPower = (futureSalary * (base.costIndex / compare.costIndex)) / Math.pow(1 + UK_AVERAGE_INFLATION / 100, years);
  const purchasingPowerChange = ((futurePurchasingPower - purchasingPower) / purchasingPower) * 100;

  return (
    <div className="flex flex-col gap-10">
      {/* Enhanced header with gradient and decorative elements */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-accent/10 p-6 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-28 h-28 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-primary/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="absolute top-4 right-4 w-2 h-2 bg-primary/30 rounded-full" />
        <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shadow-sm border border-primary/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
              <path d="M2 12h20" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-0.5">Regional Analysis</p>
            <h2 className="font-serif text-2xl text-primary">Cost of Living Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Compare purchasing power across UK regions</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
          <InputField
            label="Your annual salary"
            prefix="£"
            value={salary.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              // Cap at £10M to prevent abuse - realistic UK salary cap
              const parsed = Math.min(10_000_000, Number(raw) || 0);
              setSalary(parsed);
            }}
            max={10_000_000}
          />
          </div>
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <SelectField
            label="Compare from"
            value={baseRegion}
            onChange={(e) => setBaseRegion(e.target.value)}
            options={REGIONS.map(r => ({ value: r.name, label: r.name }))}
          />
          </div>
          <div className="animate-slide-up" style={{ animationDelay: '125ms' }}>
          <SelectField
            label="Compare to"
            value={compareRegion}
            onChange={(e) => setCompareRegion(e.target.value)}
            options={REGIONS.map(r => ({ value: r.name, label: r.name }))}
          />
          </div>
          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
          <SliderInput
            label="Expected salary growth"
            value={salaryGrowth}
            onChange={setSalaryGrowth}
            min={0}
            max={10}
            step={0.5}
            formatValue={(v) => `${v.toFixed(1)}%/yr`}
          />
          </div>
          <div className="animate-slide-up" style={{ animationDelay: '175ms' }}>
          <SliderInput
            label="Time horizon"
            value={years}
            onChange={setYears}
            min={1}
            max={20}
            step={1}
            formatValue={(v) => `${v} ${v === 1 ? "year" : "years"}`}
          />
          </div>
          <div className="bg-amber-50/80 border border-amber-200/60 rounded-card p-4 animate-slide-up hover:bg-amber-100 hover:border-amber-400 hover:shadow-md transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Cost indices:</strong> UK average = 100. London is 35% above average. North East is 18% below. Rent varies more than general cost of living. Inflation assumed at 2.5% (Bank of England target).
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <ResultCard
            label="True Purchasing Power"
            value={formatGBP2(purchasingPower / 12)}
            sublabel={`£${Math.round(purchasingPower)}/yr in ${compareRegion}`}
            variant="primary"
          />
          </div>

          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Regional Comparison</p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Salary in {compareRegion}</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(salaryInCompare / 12)}/mo</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Rent equivalent</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(compareRent)}/mo</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Cost vs {baseRegion}</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{compare.costIndex > base.costIndex ? "+" : ""}{compare.costIndex - base.costIndex}%</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Net monthly (after tax)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(taxBreakdown.netMonthly)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Take-home rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{(taxBreakdown.takeHomePercent * 100).toFixed(1)}%</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '175ms' }}>
            <TaxBreakdownChart
              data={{
                incomeTax: taxBreakdown.incomeTax,
                nationalInsurance: taxBreakdown.nationalInsurance,
                studentLoan: 0,
                pension: 0,
                netAnnual: taxBreakdown.netAnnual,
              }}
              grossAnnual={taxBreakdown.grossAnnual}
            />
          </div>

          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M3 3v18h18" />
                <path d="M18 9l-5 5-4-4-3 3" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Inflation-Adjusted Projection ({years}yr)</p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Future salary</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(futureSalary / 12)}/mo</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Future purchasing power</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(futurePurchasingPower / 12)}/mo</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Real salary growth</span>
              <span className={`text-sm font-semibold tabular-nums ${realSalaryGrowth >= 0 ? "text-green-700" : "text-red-600"}`}>{realSalaryGrowth >= 0 ? "+" : ""}{realSalaryGrowth.toFixed(1)}%/yr</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Purchasing power change</span>
              <span className={`text-sm font-semibold tabular-nums ${purchasingPowerChange >= 0 ? "text-green-700" : "text-red-600"}`}>{purchasingPowerChange >= 0 ? "+" : ""}{purchasingPowerChange.toFixed(1)}%</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <path d="M3 9h18M9 21V9" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">All UK Regions</p>
            </div>
            <div className="flex flex-col gap-1.5">
              {REGIONS.sort((a, b) => a.costIndex - b.costIndex).map((r) => (
                <div key={r.name} className="flex items-center justify-between gap-3 hover:bg-primary/5 p-1.5 -mx-1.5 rounded transition-colors">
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

          {/* London vs Other UK Cities Comparison */}
          <div className="rounded-card border border-accent/30 bg-accent/5 p-5">
            <p className="text-xs uppercase tracking-wider text-accent font-medium mb-3">London vs UK Cities</p>
            <div className="flex flex-col gap-3 mb-4">
              <SelectField
                label="Base city"
                value={baseCity}
                onChange={(e) => setBaseCity(e.target.value)}
                options={CITIES.map(c => ({ value: c.name, label: c.name }))}
              />
              <SelectField
                label="Compare city"
                value={compareCity}
                onChange={(e) => setCompareCity(e.target.value)}
                options={CITIES.map(c => ({ value: c.name, label: c.name }))}
              />
            </div>
            {(() => {
              const base = CITIES.find(c => c.name === baseCity) ?? CITIES[0];
              const compare = CITIES.find(c => c.name === compareCity) ?? CITIES[1];
              const costCategories = [
                { label: "Rent", base: base.rent, compare: compare.rent, key: "rent" },
                { label: "Groceries", base: base.groceries, compare: compare.groceries, key: "groceries" },
                { label: "Transport", base: base.transport, compare: compare.transport, key: "transport" },
                { label: "Utilities", base: base.utilities, compare: compare.utilities, key: "utilities" },
                { label: "Dining", base: base.dining, compare: compare.dining, key: "dining" },
              ];
              const baseAnnual = (base.rent + base.groceries + base.transport + base.utilities + base.dining) * 12;
              const compareAnnual = (compare.rent + compare.groceries + compare.transport + compare.utilities + compare.dining) * 12;
              const annualDiff = baseAnnual - compareAnnual;

              return (
                <>
                  <div className="flex flex-col gap-2 mb-4">
                    {costCategories.map(({ label, base: baseVal, compare: compareVal }) => {
                      const diff = compareVal - baseVal;
                      const maxVal = Math.max(baseVal, compareVal);
                      const baseWidth = (baseVal / maxVal) * 100;
                      const compareWidth = (compareVal / maxVal) * 100;
                      return (
                        <div key={label} className="flex flex-col gap-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-secondary">{label}</span>
                            <span className={`text-xs tabular-nums ${diff > 0 ? "text-red-500" : diff < 0 ? "text-green-600" : "text-secondary"}`}>
                              {formatGBP2(baseVal)} vs {formatGBP2(compareVal)} ({diff > 0 ? "+" : ""}{formatGBP2(diff)})
                            </span>
                          </div>
                          <div className="flex h-4 rounded overflow-hidden gap-0.5">
                            <div
                              className="bg-primary/40 h-full rounded-l"
                              style={{ width: `${baseWidth}%` }}
                              title={baseCity}
                            />
                            <div
                              className="bg-accent h-full rounded-r"
                              style={{ width: `${compareWidth}%` }}
                              title={compareCity}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="border-t border-accent/20 pt-3 flex items-center justify-between">
                    <span className="text-xs font-medium text-primary">Annual difference</span>
                    <span className={`text-sm font-bold tabular-nums ${annualDiff > 0 ? "text-green-600" : "text-red-500"}`}>
                      {annualDiff > 0 ? "Save" : "Spend"} {formatGBP2(Math.abs(annualDiff))}/yr in {compareCity}
                    </span>
                  </div>
                </>
              );
            })()}
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              const base = CITIES.find(c => c.name === baseCity) ?? CITIES[0];
              const compare = CITIES.find(c => c.name === compareCity) ?? CITIES[1];
              const baseAnnual = (base.rent + base.groceries + base.transport + base.utilities + base.dining) * 12;
              const compareAnnual = (compare.rent + compare.groceries + compare.transport + compare.utilities + compare.dining) * 12;
              const annualDiff = baseAnnual - compareAnnual;
              const text = `Living in ${compareCity} vs ${baseCity}: Annual cost difference is ${formatGBP2(Math.abs(annualDiff))} (${compareCity} is ${annualDiff > 0 ? "cheaper" : "more expensive"}). via GrindStack`;
              await copyToClipboard(text);
            }}
          >
            Share Comparison
          </Button>
        </div>
      </div>
    </div>
  );
}
