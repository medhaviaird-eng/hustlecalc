"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { STATE_PENSION, CLASS3_NI_RATES } from "@/lib/uk-tax-data";
import { validatePositiveNumber, clampNumber } from "@/lib/validation";

const GAP_YEAR_OPTIONS = Object.keys(CLASS3_NI_RATES).map((year) => ({
  value: year,
  label: year,
}));

const FULL_STATE_PENSION_WEEKLY = STATE_PENSION.fullNewStatePension;
const QUALIFYING_YEARS_FOR_FULL = STATE_PENSION.qualifyingYearsForFull;

export function UkNationalInsuranceCreditsCalculator() {
  const [currentQualifyingYears, setCurrentQualifyingYears] = useState(20);
  const [gapYears, setGapYears] = useState<string[]>(["2023-24"]);

  const addGapYear = (year: string) => {
    if (!gapYears.includes(year)) {
      setGapYears([...gapYears, year]);
    }
  };

  const removeGapYear = (year: string) => {
    setGapYears(gapYears.filter((y) => y !== year));
  };

  const projectedYears = currentQualifyingYears + gapYears.length;
  const yearsToFull = Math.max(0, QUALIFYING_YEARS_FOR_FULL - projectedYears);
  const yearsShortfall = Math.max(0, QUALIFYING_YEARS_FOR_FULL - currentQualifyingYears);

  // Cap projected years at maximum (can't exceed full pension)
  const cappedProjectedYears = Math.min(projectedYears, QUALIFYING_YEARS_FOR_FULL);
  const surplusYears = Math.max(0, projectedYears - QUALIFYING_YEARS_FOR_FULL);

  const weeklyPension = (cappedProjectedYears / QUALIFYING_YEARS_FOR_FULL) * FULL_STATE_PENSION_WEEKLY;
  const fullWeeklyPension = FULL_STATE_PENSION_WEEKLY;
  const pensionGap = fullWeeklyPension - weeklyPension;

  // Weekly pension increase per gap year filled (each year is 1/35 of full pension)
  const weeklyIncreasePerGapYear = fullWeeklyPension / QUALIFYING_YEARS_FOR_FULL;
  const projectedWeeklyPensionAfterFilling = weeklyPension + (gapYears.length * weeklyIncreasePerGapYear);
  const projectedCappedWeekly = Math.min(projectedWeeklyPensionAfterFilling, fullWeeklyPension);

  const gapCostPerYear = gapYears.reduce((sum, year) => sum + CLASS3_NI_RATES[year as keyof typeof CLASS3_NI_RATES] * 52, 0);

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary/10 via-primary/5 to-accent/10 border border-primary/15 p-6 animate-fade-in-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute -top-6 -right-6 w-28 h-28 rounded-full bg-gradient-to-br from-primary/15 to-accent/10 blur-xl opacity-50" />
        <div className="absolute -bottom-4 -left-4 w-20 h-20 rounded-full bg-gradient-to-tr from-accent/15 to-primary/10 blur-lg opacity-40" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg ring-2 ring-primary/20">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
              <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01" />
            </svg>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-primary">National Insurance Credits Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Check your NI record for gaps and see how to fill them</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <InputField
              label="Current qualifying NI years"
              value={currentQualifyingYears.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setCurrentQualifyingYears(validatePositiveNumber(Number(raw) || 0, 50));
              }}
              helper={`Your NI record on gov.uk shows ${currentQualifyingYears} qualifying years`}
            />
          </div>

          {/* Gap year selector */}
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <SelectField
              label="Add gap years to fill"
              value=""
              onChange={(e) => { const v = e.target.value; if (v) addGapYear(v); }}
              options={GAP_YEAR_OPTIONS.filter((opt) => !gapYears.includes(opt.value))}
              placeholder="Select a tax year..."
            />
          </div>

          {/* Selected gap years */}
          {gapYears.length > 0 && (
            <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 border border-amber-300 rounded-2xl p-4 animate-fade-in-up hover:shadow-md transition-all duration-200" style={{ animationDelay: '200ms' }}>
              <p className="text-xs text-amber-800 font-medium mb-2">Gap years to fill:</p>
              <div className="flex flex-wrap gap-2">
                {gapYears.map((year) => (
                  <button
                    key={year}
                    onClick={() => removeGapYear(year)}
                    className="inline-flex items-center gap-1.5 bg-amber-200 text-amber-900 text-xs px-3 py-1.5 rounded-full hover:bg-amber-300 hover:scale-105 active:scale-95 transition-all duration-150 shadow-sm"
                  >
                    {year}
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                ))}
              </div>
              <p className="text-xs text-amber-700 mt-2">
                Class 3 voluntary NI: ~{formatGBP(CLASS3_NI_RATES[gapYears[0] as keyof typeof CLASS3_NI_RATES] * 52)} per year per gap year
              </p>
            </div>
          )}

          <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 border border-blue-200 rounded-2xl p-4 animate-fade-in-up hover:shadow-md hover:border-blue-300 transition-all duration-200" style={{ animationDelay: '250ms' }}>
            <div className="flex items-start gap-2">
              <svg className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs text-blue-800 leading-relaxed">
                <strong>How NI credits work:</strong> You need 35 qualifying years to get the full new State Pension ({formatGBP(FULL_STATE_PENSION_WEEKLY)}/week in 2024-25). Each year of NI contributions or credits counts as one qualifying year. Gap years can be filled by making Class 3 voluntary contributions ({formatGBP(CLASS3_NI_RATES["2024-25"] * 52)}/year for 2024-25).
              </p>
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-fade-in-up hover:scale-[1.02] hover:shadow-md transition-all duration-200" style={{ animationDelay: '0ms' }}>
            <ResultCard
              label="Projected Qualifying Years"
              value={projectedYears.toString()}
              sublabel={`${QUALIFYING_YEARS_FOR_FULL - projectedYears > 0 ? `${QUALIFYING_YEARS_FOR_FULL - projectedYears} years short of full pension` : "Full pension entitlement"}`}
              variant={projectedYears >= QUALIFYING_YEARS_FOR_FULL ? "primary" : "neutral"}
            />
          </div>

          <div className="animate-fade-in-up hover:scale-[1.02] hover:shadow-md transition-all duration-200" style={{ animationDelay: '100ms' }}>
            <ResultCard
              label="Estimated Weekly State Pension"
              value={formatGBP(weeklyPension)}
              sublabel={weeklyPension < fullWeeklyPension ? `${formatGBP(pensionGap)}/week below full rate` : "Full State Pension"}
              variant={weeklyPension >= fullWeeklyPension ? "primary" : "neutral"}
            />
          </div>

          <div className="animate-fade-in-up rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-md hover:border-primary/30 transition-all duration-200" style={{ animationDelay: '200ms' }}>
            <p className="text-xs uppercase tracking-wider text-primary font-medium">NI Record Summary</p>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Current qualifying years</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{currentQualifyingYears}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Gap years to fill</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{gapYears.length}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Projected total</span>
              <span className="text-sm font-bold text-primary tabular-nums">{projectedYears}</span>
            </div>
          </div>

          {gapYears.length > 0 && (
            <div className="animate-fade-in-up rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-50 to-amber-100/50 p-5 hover:shadow-md transition-all duration-200" style={{ animationDelay: '300ms' }}>
              <p className="text-xs uppercase tracking-wider text-amber-800 font-medium mb-3">Cost to Fill Gaps</p>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-amber-700">Per year (Class 3)</span>
                <span className="text-sm font-semibold text-amber-900 tabular-nums">
                  {formatGBP(CLASS3_NI_RATES[gapYears[0] as keyof typeof CLASS3_NI_RATES] * 52)}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 mt-1">
                <span className="text-sm text-amber-700">Total ({gapYears.length} year{gapYears.length > 1 ? "s" : ""})</span>
                <span className="text-sm font-bold text-amber-900 tabular-nums">
                  {formatGBP(gapYears.reduce((sum, year) => sum + CLASS3_NI_RATES[year as keyof typeof CLASS3_NI_RATES] * 52, 0))}
                </span>
              </div>
              <p className="text-xs text-amber-700 mt-3 leading-relaxed">
                Filling {gapYears.length} gap year{gapYears.length > 1 ? "s" : ""} would add ~{formatGBP(gapYears.length * weeklyIncreasePerGapYear)}/week to your State Pension
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Reference information */}
      {/* Section divider with gradient line */}
      <div className="relative flex items-center gap-4 py-2">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        <div className="w-2 h-2 rounded-full bg-primary/30" />
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      </div>

      <div className="border-t border-primary/10 pt-8">
        <h3 className="font-serif text-xl text-primary mb-4 flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary flex-shrink-0">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          About NI Credits and Gap Years
        </h3>
        <div className="bg-surface border border-primary/20 rounded-card p-6 flex flex-col gap-4 hover:bg-primary/5 transition-colors">
          <p className="text-sm text-secondary leading-relaxed">
            <strong className="text-primary">Qualifying years:</strong> A qualifying year is a tax year (April 6 to April 5) in which you paid enough National Insurance contributions or received NI credits. You need 35 qualifying years to receive the full new State Pension.
          </p>
          <p className="text-sm text-secondary leading-relaxed">
            <strong className="text-primary">Gap years:</strong> These are tax years where you did not make enough NI contributions to count as a qualifying year. Common reasons include: being self-employed with low profits, being unemployed or not working, taking time out to care for someone, or working abroad.
          </p>
          <p className="text-sm text-secondary leading-relaxed">
            <strong className="text-primary">Class 3 voluntary contributions:</strong> You can fill gap years by paying Class 3 NI contributions. The current rate is {formatGBP(CLASS3_NI_RATES["2024-25"] * 52)} per year (2024-25). These are especially valuable if you are within a few years of State Pension age and can afford to fill the gaps.
          </p>
          <p className="text-sm text-secondary leading-relaxed">
            <strong className="text-primary">Check your NI record:</strong> You can view your full NI record and see exactly which years are missing at{" "}
            <a href="https://www.gov.uk/check-national-insurance-record" target="_blank" rel="noopener noreferrer" className="text-primary underline">
              gov.uk/check-national-insurance-record
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
