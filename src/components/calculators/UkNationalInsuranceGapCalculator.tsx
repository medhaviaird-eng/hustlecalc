"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { clampNumber } from "@/lib/validation";

// UK State Pension qualification: 35 qualifying years needed for full pension
// State Pension 2024/25: £221.20/week = £11,502.40/year
const FULL_STATE_PENSION_WEEKLY = 221.20;
const FULL_STATE_PENSION_ANNUAL = FULL_STATE_PENSION_WEEKLY * 52;
const QUALIFYING_YEARS_FOR_FULL = 35;
const MAX_GAP_YEARS = 35;

// Class 3 NIC voluntary rates (2024-25): £15.85 per week = £824.20 per year
const CLASS3_NIC_WEEKLY_2425 = 15.85;
const CLASS3_NIC_ANNUAL = CLASS3_NIC_WEEKLY_2425 * 52;

// Weekly rate for missing years if you were previously contracted out
const CONTRACTED_OUT_RATE = 0.018; // approx credit per week contracted out

export function UkNationalInsuranceGapCalculator() {
  const [currentQualifyingYears, setCurrentQualifyingYears] = useState(20);
  const [yearsToRetirement, setYearsToRetirement] = useState(20);
  const [yearsToFill, setYearsToFill] = useState(0);
  const [missingYears, setMissingYears] = useState(5);
  const [taxBand, setTaxBand] = useState<"basic" | "higher" | "additional">("basic");
  const [contributionType, setContributionType] = useState<"class3" | "class2">("class3");

  const yearsRemaining = Math.min(yearsToRetirement, yearsToFill);
  const projectedYears = Math.min(currentQualifyingYears + yearsRemaining, QUALIFYING_YEARS_FOR_FULL);
  const gapYears = Math.max(0, QUALIFYING_YEARS_FOR_FULL - currentQualifyingYears);
  const yearsCanFill = Math.min(missingYears, gapYears);

  // Cost of filling gaps
  const costPerYear = contributionType === "class3" ? CLASS3_NIC_ANNUAL : CLASS3_NIC_ANNUAL * 0.80; // Class 2 cheaper
  const totalCostToFill = yearsCanFill * costPerYear;
  const totalCostAllGaps = gapYears * costPerYear;

  // Tax relief on Class 3 voluntary contributions (at marginal rate)
  const taxReliefRate: Record<string, number> = { basic: 0.20, higher: 0.40, additional: 0.45 };
  const taxReliefPerYear = costPerYear * taxReliefRate[taxBand];
  const netCostPerYear = costPerYear - taxReliefPerYear;
  const totalNetCost = totalCostToFill - (yearsCanFill * taxReliefPerYear);

  // State Pension increase from filling gaps
  const yearsAchieved = Math.min(currentQualifyingYears + yearsCanFill, QUALIFYING_YEARS_FOR_FULL);
  const pensionFraction = yearsAchieved / QUALIFYING_YEARS_FOR_FULL;
  const currentProjectedPension = (Math.min(currentQualifyingYears, QUALIFYING_YEARS_FOR_FULL) / QUALIFYING_YEARS_FOR_FULL) * FULL_STATE_PENSION_ANNUAL;
  const fullPensionAmount = FULL_STATE_PENSION_ANNUAL;
  const projectedPensionAfterFill = Math.min(yearsAchieved / QUALIFYING_YEARS_FOR_FULL, 1) * FULL_STATE_PENSION_ANNUAL;
  const pensionIncreaseFromFill = Math.max(0, projectedPensionAfterFill - currentProjectedPension);

  // Break-even calculation
  const breakEvenYears = pensionIncreaseFromFill > 0 ? totalNetCost / (pensionIncreaseFromFill) : Infinity;

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-blue-500/10 p-6 animate-slide-up">
        <div className="absolute top-0 right-0 w-28 h-28 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-blue-500/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shadow-sm border border-primary/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-0.5">State Pension</p>
            <h2 className="font-serif text-2xl text-primary">National Insurance Gap Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Fill gaps in your NI record to boost your State Pension</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 animate-slide-up">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Your NI Record</p>
            </div>

            <SliderInput
              label="Current qualifying years"
              value={currentQualifyingYears}
              onChange={(v) => setCurrentQualifyingYears(clampNumber(v, 0, 50))}
              min={0}
              max={50}
              step={1}
              formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
              helper={`You need ${QUALIFYING_YEARS_FOR_FULL} years for the full State Pension`}
            />

            <SliderInput
              label="Years to State Pension age"
              value={yearsToRetirement}
              onChange={(v) => setYearsToRetirement(clampNumber(v, 1, 50))}
              min={1}
              max={50}
              step={1}
              formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
            />
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 animate-slide-up" style={{ animationDelay: '50ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Filling Gaps</p>
            </div>

            <SliderInput
              label="Missing/gap years to fill"
              value={missingYears}
              onChange={(v) => setMissingYears(clampNumber(v, 0, Math.min(MAX_GAP_YEARS, currentQualifyingYears + yearsToRetirement)))}
              min={0}
              max={20}
              step={1}
              formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
              helper={`${gapYears} years still needed for full pension`}
            />

            <SelectField
              label="Contribution type"
              value={contributionType}
              onChange={(e) => setContributionType(e.target.value as "class3" | "class2")}
              options={[
                { value: "class3", label: `Class 3 NIC — £${CLASS3_NIC_ANNUAL.toLocaleString()}/year` },
                { value: "class2", label: `Class 2 NIC — £${Math.round(CLASS3_NIC_ANNUAL * 0.80).toLocaleString()}/year (lower income)` },
              ]}
              helper="Class 3 is for anyone. Class 2 is cheaper but only available if you have average earnings of £8,580+/year from self-employment."
            />

            <SelectField
              label="Your income tax band"
              value={taxBand}
              onChange={(e) => setTaxBand(e.target.value as "basic" | "higher" | "additional")}
              options={[
                { value: "basic", label: "Basic rate (20%) — max relief" },
                { value: "higher", label: "Higher rate (40%)" },
                { value: "additional", label: "Additional rate (45%)" },
              ]}
              helper="Tax relief on voluntary NICs is given at your marginal rate"
            />
          </div>

          <div className="bg-blue-50/80 border border-blue-200/60 rounded-card p-4 animate-slide-up hover:bg-blue-100 hover:border-blue-400 hover:shadow-md transition-all duration-300" style={{ animationDelay: '100ms' }}>
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-600 mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
              <p className="text-xs text-blue-800 leading-relaxed">
                <strong>How NI gaps work:</strong> You earn a qualifying year automatically if you earn £6,725+ in employment (paying Class 1 NICs) or make Class 2/3 voluntary contributions. Gaps can happen when you were low-paid, self-employed without contributions, or living abroad.
              </p>
            </div>
          </div>

          <div className="bg-emerald-50/80 border border-emerald-200/60 rounded-card p-4 animate-slide-up hover:bg-emerald-100 hover:border-emerald-400 hover:shadow-md transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald-600 mt-0.5 flex-shrink-0">
                <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              <p className="text-xs text-emerald-800 leading-relaxed">
                <strong>2024-25 State Pension:</strong> {formatGBP(FULL_STATE_PENSION_ANNUAL)}/year ({formatGBP(FULL_STATE_PENSION_WEEKLY)}/week). This increases each year by whichever is higher: CPI inflation, average earnings growth, or 2.5%.
              </p>
            </div>
          </div>

          {currentQualifyingYears >= QUALIFYING_YEARS_FOR_FULL && (
            <div className="bg-emerald-50/80 border border-emerald-200/60 rounded-card p-4 animate-slide-up">
              <div className="flex items-start gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald-600 mt-0.5 flex-shrink-0">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  <strong>Full pension achieved!</strong> You already have {QUALIFYING_YEARS_FOR_FULL} qualifying years. You can still make voluntary contributions to increase your pension above the full rate (only possible through deferral or additional state pension from contracted-out periods).
                </p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label="Current Projected Pension"
              value={formatGBP(Math.round(currentProjectedPension))}
              sublabel={`${currentQualifyingYears}/${QUALIFYING_YEARS_FOR_FULL} qualifying years`}
              variant="neutral"
            />
          </div>

          {yearsCanFill > 0 && (
            <>
              <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
                <ResultCard
                  label="After Filling Gaps"
                  value={formatGBP(Math.round(projectedPensionAfterFill))}
                  sublabel={`+${formatGBP(Math.round(pensionIncreaseFromFill))}/year increase`}
                  variant="primary"
                />
              </div>

              <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
                <ResultCard
                  label="Total Cost (Net)"
                  value={formatGBP(Math.round(totalNetCost))}
                  sublabel={`after ${taxReliefRate[taxBand] * 100}% tax relief`}
                  variant="accent"
                />
              </div>
            </>
          )}

          {yearsCanFill > 0 && Number.isFinite(breakEvenYears) && breakEvenYears < 30 && (
            <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
              <ResultCard
                label="Break-Even Period"
                value={`${breakEvenYears.toFixed(1)} years`}
                sublabel="Time for increased pension to cover the cost"
                variant="accent"
              />
            </div>
          )}

          {yearsCanFill > 0 && Number.isFinite(breakEvenYears) && breakEvenYears >= 30 && (
            <div className="bg-amber-50/80 border border-amber-200/60 rounded-card p-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Note:</strong> The break-even period ({breakEvenYears.toFixed(1)} years) is longer than typical retirement. However, filling gaps also protects your qualifying years record and ensures you don't lose out on other benefits tied to NI contributions.
              </p>
            </div>
          )}

          {/* NI record summary */}
          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">NI Record Summary</p>
            </div>
            {[
              { label: "Current qualifying years", value: `${currentQualifyingYears}` },
              { label: "Years needed for full pension", value: `${QUALIFYING_YEARS_FOR_FULL}` },
              { label: "Gap to fill", value: `${gapYears}` },
              { label: "Projected years after filling", value: `${Math.min(currentQualifyingYears + yearsCanFill, QUALIFYING_YEARS_FOR_FULL)}` },
              { label: "Full State Pension (2024/25)", value: formatGBP(FULL_STATE_PENSION_ANNUAL) },
              { label: `Current projected (${Math.min(currentQualifyingYears, QUALIFYING_YEARS_FOR_FULL)}/35)`, value: formatGBP(Math.round(currentProjectedPension)) },
              { label: `After filling (${Math.min(yearsAchieved, QUALIFYING_YEARS_FOR_FULL)}/35)`, value: formatGBP(Math.round(projectedPensionAfterFill)) },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">{label}</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{value}</span>
              </div>
            ))}
          </div>

          {/* Cost breakdown */}
          {yearsCanFill > 0 && (
            <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '250ms' }}>
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Cost to Fill {yearsCanFill} Year{yearsCanFill > 1 ? "s" : ""}</p>
              </div>
              {[
                { label: `Cost per year (${contributionType === "class3" ? "Class 3" : "Class 2"})`, value: formatGBP(Math.round(costPerYear)) },
                { label: `Tax relief at ${taxReliefRate[taxBand] * 100}%`, value: `-${formatGBP(Math.round(taxReliefPerYear))}` },
                { label: "Net cost per year", value: formatGBP(Math.round(netCostPerYear)) },
                { label: `Total net cost (${yearsCanFill} years)`, value: formatGBP(Math.round(totalNetCost)) },
                { label: "Annual pension increase", value: `+${formatGBP(Math.round(pensionIncreaseFromFill))}` },
                { label: "Lifetime value (10yr retirement)", value: `+${formatGBP(Math.round(pensionIncreaseFromFill * 10))}` },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">{label}</span>
                  <span className={`text-sm font-semibold tabular-nums ${value.startsWith("+") ? "text-green-700" : "text-primary"}`}>{value}</span>
                </div>
              ))}
              <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Net lifetime gain</span>
                <span className="text-sm font-bold text-green-700 tabular-nums">
                  {formatGBP(Math.round(pensionIncreaseFromFill * 10 - totalNetCost))}
                </span>
              </div>
            </div>
          )}

          {/* Years remaining to contribute */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-2 animate-slide-up hover:shadow-md hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '300ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Contribution Deadline</p>
            </div>
            <p className="text-xs text-secondary leading-relaxed">
              You have until <strong>5 April 2029</strong> to make voluntary Class 3 contributions for the 2021-22 tax year. After that, gaps become permanently unfillable. Each tax year has a 6-year window for making backdated contributions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
