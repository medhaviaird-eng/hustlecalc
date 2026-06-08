"use client";

import { useState, useEffect } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { Button } from "@/components/ui/Button";
import { formatGBP2, computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";
import { MISC_RATES } from "@/lib/uk-tax-data";
import { LazyTaxBreakdownChart } from "@/components/lazy-components";
import { CalculatorActions } from "@/components/CalculatorActions";
import { copyToClipboard } from "@/lib/sharing";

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

const BASE = 100;
const UK_AVERAGE_INFLATION = 2.5;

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

  type UkTaxApiResult = ReturnType<typeof computeFullUkTaxBreakdown>;
  const [taxApiResult, setTaxApiResult] = useState<UkTaxApiResult | null>(null);

  useEffect(() => {
    const payload = {
      grossAnnual: salary,
      country: "england" as Country,
      studentLoanPlan: "none" as const,
      pensionContributionAnnual: 0,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    };
    setTaxApiResult(computeFullUkTaxBreakdown(payload));
  }, [salary]);

  const base = REGIONS.find(r => r.name === baseRegion) ?? REGIONS[0];
  const compare = REGIONS.find(r => r.name === compareRegion) ?? REGIONS[1];

  if (!taxApiResult) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="h-8 w-8 rounded-full border-4 border-[var(--color-primary)]/20 border-t-[var(--color-primary)] animate-spin" />
      </div>
    );
  }

  const taxBreakdown = taxApiResult;

  const baseNetMonthly = taxBreakdown.netMonthly;
  const baseRent = baseNetMonthly * MISC_RATES.costOfLivingRentRatio;
  const compareRent = baseRent * (compare.rentIndex / base.rentIndex);
  const salaryInCompare = salary * (compare.costIndex / base.costIndex);
  const purchasingPower = (salary * (base.costIndex / compare.costIndex));

  const realSalaryGrowth = Math.max(0, salaryGrowth - UK_AVERAGE_INFLATION);
  const futureSalary = salary * Math.pow(1 + salaryGrowth / 100, years);
  const futurePurchasingPower = (futureSalary * (base.costIndex / compare.costIndex)) / Math.pow(1 + UK_AVERAGE_INFLATION / 100, years);
  const purchasingPowerChange = ((futurePurchasingPower - purchasingPower) / purchasingPower) * 100;

  const baseCityData = CITIES.find(c => c.name === baseCity) ?? CITIES[0];
  const compareCityData = CITIES.find(c => c.name === compareCity) ?? CITIES[1];
  const costCategories = [
    { label: "Rent", base: baseCityData.rent, compare: compareCityData.rent },
    { label: "Groceries", base: baseCityData.groceries, compare: compareCityData.groceries },
    { label: "Transport", base: baseCityData.transport, compare: compareCityData.transport },
    { label: "Utilities", base: baseCityData.utilities, compare: compareCityData.utilities },
    { label: "Dining", base: baseCityData.dining, compare: compareCityData.dining },
  ];
  const baseAnnual = (baseCityData.rent + baseCityData.groceries + baseCityData.transport + baseCityData.utilities + baseCityData.dining) * 12;
  const compareAnnual = (compareCityData.rent + compareCityData.groceries + compareCityData.transport + compareCityData.utilities + compareCityData.dining) * 12;
  const annualDiff = baseAnnual - compareAnnual;

  const regionalRows = [
    { label: `Salary in ${compareRegion}`, value: `${formatGBP2(salaryInCompare / 12)}/mo` },
    { label: "Rent equivalent", value: `${formatGBP2(compareRent)}/mo` },
    { label: `Cost vs ${baseRegion}`, value: `${compare.costIndex > base.costIndex ? "+" : ""}${compare.costIndex - base.costIndex}%` },
    { label: "Net monthly (after tax)", value: formatGBP2(taxBreakdown.netMonthly) },
    { label: "Take-home rate", value: `${(taxBreakdown.takeHomePercent * 100).toFixed(1)}%` },
  ];

  const projectionRows = [
    { label: "Future salary", value: `${formatGBP2(futureSalary / 12)}/mo` },
    { label: "Future purchasing power", value: `${formatGBP2(futurePurchasingPower / 12)}/mo` },
    { label: "Real salary growth", value: `${realSalaryGrowth >= 0 ? "+" : ""}${realSalaryGrowth.toFixed(1)}%/yr`, color: realSalaryGrowth >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-error)]" },
    { label: "Purchasing power change", value: `${purchasingPowerChange >= 0 ? "+" : ""}${purchasingPowerChange.toFixed(1)}%`, color: purchasingPowerChange >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-error)]" },
  ];

  const resultsSummary = `Salary: £${salary.toLocaleString()} | Net: ${formatGBP2(taxBreakdown.netMonthly)}/mo | Annual Diff: ${formatGBP2(Math.abs(annualDiff))} (${compareCity} vs ${baseCity})`;

  return (
    <>
      <CalculatorActions calculatorName="UK Cost of Living Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
          <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
                <path d="M2 12h20" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Regional Analysis</p>
              <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Cost of Living Calculator</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Compare purchasing power across UK regions</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Your annual salary"
            prefix="£"
            value={salary.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              const parsed = Math.min(10_000_000, Number(raw) || 0);
              setSalary(parsed);
            }}
            max={10_000_000}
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

          <SliderInput
            label="Expected salary growth"
            value={salaryGrowth}
            onChange={setSalaryGrowth}
            min={0}
            max={10}
            step={0.5}
            formatValue={(v) => `${v.toFixed(1)}%/yr`}
          />

          <SliderInput
            label="Time horizon"
            value={years}
            onChange={setYears}
            min={1}
            max={20}
            step={1}
            formatValue={(v) => `${v} ${v === 1 ? "year" : "years"}`}
          />

          <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4 hover:bg-[var(--color-warning)]/20 hover:border-[var(--color-warning)]/40 hover:shadow-md transition-all duration-300">
            <p className="text-xs text-[var(--color-warning)] leading-relaxed">
              <strong>Cost indices:</strong> UK average = 100. London is 35% above average. North East is 18% below. Rent varies more than general cost of living. Inflation assumed at 2.5% (Bank of England target).
            </p>
          </div>
        </>
      }
      right={
        <>
          <ResultCard
            label="True Purchasing Power"
            value={formatGBP2(purchasingPower / 12)}
            sublabel={`£${Math.round(purchasingPower)}/yr in ${compareRegion}`}
            variant="primary"
          />

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Regional Comparison</p>
            </div>
            {regionalRows.map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
              </div>
            ))}
          </div>

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
            <LazyTaxBreakdownChart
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

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M3 3v18h18" />
                <path d="M18 9l-5 5-4-4-3 3" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Inflation-Adjusted Projection ({years}yr)</p>
            </div>
            {projectionRows.map(({ label, value, color }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${color || "text-[var(--color-text-primary)]"}`}>{value}</span>
              </div>
            ))}
          </div>

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5">
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <path d="M3 9h18M9 21V9" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">All UK Regions</p>
            </div>
            <div className="flex flex-col gap-1.5">
              {REGIONS.sort((a, b) => a.costIndex - b.costIndex).map((r) => (
                <div key={r.name} className="flex items-center justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-1.5 -mx-1.5 rounded transition-colors">
                  <span className={`text-xs ${r.name === compareRegion ? "font-semibold text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]"}`}>{r.name}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-[var(--color-primary)]/10 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full" style={{ width: `${r.costIndex}%`, backgroundColor: r.costIndex > 120 ? "var(--color-cost-high)" : r.costIndex < 90 ? "var(--color-cost-low)" : "var(--color-cost-mid)" }} />
                    </div>
                    <span className="text-xs text-[var(--color-text-secondary)] tabular-nums w-8 text-right">{r.costIndex}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* London vs Other UK Cities Comparison */}
          <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium mb-3">London vs UK Cities</p>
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

            <div className="flex flex-col gap-2 mb-4">
              {costCategories.map(({ label, base: baseVal, compare: compareVal }) => {
                const diff = compareVal - baseVal;
                const maxVal = Math.max(baseVal, compareVal);
                const baseWidth = (baseVal / maxVal) * 100;
                const compareWidth = (compareVal / maxVal) * 100;
                return (
                  <div key={label} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[var(--color-text-secondary)]">{label}</span>
                      <span className={`text-xs tabular-nums ${diff > 0 ? "text-[var(--color-error)]" : diff < 0 ? "text-[var(--color-success)]" : "text-[var(--color-text-secondary)]"}`}>
                        {formatGBP2(baseVal)} vs {formatGBP2(compareVal)} ({diff > 0 ? "+" : ""}{formatGBP2(diff)})
                      </span>
                    </div>
                    <div className="flex h-4 rounded overflow-hidden gap-0.5">
                      <div className="bg-[var(--color-primary)]/40 h-full rounded-l" style={{ width: `${baseWidth}%` }} title={baseCity} />
                      <div className="bg-[var(--color-accent)] h-full rounded-r" style={{ width: `${compareWidth}%` }} title={compareCity} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-[var(--color-accent)]/20 pt-3 flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--color-text-primary)]">Annual difference</span>
              <span className={`text-sm font-bold tabular-nums ${annualDiff > 0 ? "text-[var(--color-success)]" : "text-[var(--color-error)]"}`}>
                {annualDiff > 0 ? "Save" : "Spend"} {formatGBP2(Math.abs(annualDiff))}/yr in {compareCity}
              </span>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              const text = `Living in ${compareCity} vs ${baseCity}: Annual cost difference is ${formatGBP2(Math.abs(annualDiff))} (${compareCity} is ${annualDiff > 0 ? "cheaper" : "more expensive"}). via GrindStack`;
              await copyToClipboard(text);
            }}
          >
            Share Comparison
          </Button>
        </>
      }
    />
    </>
  );
}
