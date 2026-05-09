"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { STATE_PENSION } from "@/lib/uk-tax-data";

const FULL_PENSION_WEEKLY = STATE_PENSION.fullNewStatePension;
const FULL_PENSION_ANNUAL = FULL_PENSION_WEEKLY * 52;
const MAX_QUALIFYING_YEARS = STATE_PENSION.qualifyingYearsForFull;
const CONTRACTED_OUT_RATE = 1.55; // Weekly reduction for each year of contracted-out contributions (SERPS/S2P)

interface NIYearEntry {
  year: string;
  contribution: "full" | "partial" | "contracted_out" | "none";
  // "full" = Class 1 primary contributions
  // "partial" = some contributions but not a full year
  // "contracted_out" = year with contracted-out contributions (reduced pension)
  // "none" = no contributions
}

const DEFAULT_NI_YEARS: NIYearEntry[] = [
  { year: "2019-20", contribution: "full" },
  { year: "2020-21", contribution: "full" },
  { year: "2021-22", contribution: "full" },
  { year: "2022-23", contribution: "full" },
  { year: "2023-24", contribution: "full" },
  { year: "2024-25", contribution: "full" },
];

export function UkStatePensionForecastCalculator() {
  const [birthYear, setBirthYear] = useState(1985);
  const [currentQualifyingYears, setCurrentQualifyingYears] = useState(12);
  const [annualIncome, setAnnualIncome] = useState(35000);
  const [yearsUntilSPA, setYearsUntilSPA] = useState(0);
  const [niYears, setNiYears] = useState<NIYearEntry[]>(DEFAULT_NI_YEARS);

  // Calculate State Pension Age
  const getSPA = (year: number): number => {
    if (year < 1954) return 65;
    if (year <= 1959) return 66;
    if (year <= 1966) return 67;
    if (year <= 1976) return 68;
    return 69;
  };

  const spa = getSPA(birthYear);
  const yearsToSPA = Math.max(0, spa - (new Date().getFullYear() - birthYear));

  // Project future qualifying years based on current income
  const projectedYearsFromIncome = Math.min(MAX_QUALIFYING_YEARS, currentQualifyingYears + Math.floor(yearsToSPA));
  const projectedPension = (projectedYearsFromIncome / MAX_QUALIFYING_YEARS) * FULL_PENSION_ANNUAL;

  // Calculate contracted-out reduction
  const contractedOutYears = niYears.filter(y => y.contribution === "contracted_out").length;
  const contractedOutReduction = contractedOutYears * CONTRACTED_OUT_RATE * 52;
  const adjustedPension = Math.max(0, projectedPension - contractedOutReduction);

  const weeklyPension = adjustedPension / 52;
  const monthlyPension = adjustedPension / 12;

  const gapToFull = Math.max(0, FULL_PENSION_ANNUAL - adjustedPension);

  const shortfallYears = MAX_QUALIFYING_YEARS - projectedYearsFromIncome;
  const CLASS3_NI_WEEKLY = 15.85;
  const voluntaryContribCost = shortfallYears > 0 ? shortfallYears * CLASS3_NI_WEEKLY * 52 : 0;

  const handleNIYearChange = (index: number, contribution: NIYearEntry["contribution"]) => {
    setNiYears(prev => prev.map((y, i) => i === index ? { ...y, contribution } : y));
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-accent/10 p-6 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-28 h-28 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shadow-sm border border-primary/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-0.5">Retirement Planning</p>
            <h2 className="font-serif text-2xl text-primary">State Pension Forecast</h2>
            <p className="text-sm text-secondary mt-0.5">Estimate your UK state pension based on your NI record</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          {/* Birth year */}
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <SliderInput
              label="Year of birth"
              value={birthYear}
              onChange={(v) => setBirthYear(Math.max(1940, Math.min(2010, v)))}
              min={1940}
              max={2010}
              step={1}
              formatValue={(v) => v.toString()}
            />
          </div>

          {/* Current qualifying years */}
          <div className="animate-slide-up" style={{ animationDelay: '75ms' }}>
            <SliderInput
              label="Current qualifying NI years (check at gov.uk)"
              value={currentQualifyingYears}
              onChange={(v) => setCurrentQualifyingYears(Math.max(0, Math.min(MAX_QUALIFYING_YEARS, v)))}
              min={0}
              max={MAX_QUALIFYING_YEARS}
              step={1}
              formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
            />
          </div>

          {/* Annual income */}
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <InputField
              label="Current gross annual income"
              prefix="£"
              value={annualIncome.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setAnnualIncome(Number(raw) || 0);
              }}
              helper="Used to project future NI contributions"
            />
          </div>

          {/* NI year contributions */}
          <div className="animate-slide-up" style={{ animationDelay: '125ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Recent NI Contribution Years</p>
            </div>
            <div className="space-y-2">
              {niYears.map((entry, i) => (
                <div key={entry.year} className="flex items-center gap-3 p-2 rounded border border-primary/10 bg-surface/50">
                  <span className="text-xs text-secondary w-20 flex-shrink-0">{entry.year}</span>
                  <select
                    value={entry.contribution}
                    onChange={(e) => handleNIYearChange(i, e.target.value as NIYearEntry["contribution"])}
                    className="flex-1 text-xs border border-primary/20 rounded px-2 py-1.5 bg-surface text-primary focus:outline-none focus:border-primary"
                  >
                    <option value="full">Full contributions</option>
                    <option value="partial">Partial / credits</option>
                    <option value="contracted_out">Contracted out (SERPS/S2P)</option>
                    <option value="none">No contributions</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Info box */}
          <div className="bg-amber-50/80 border border-amber-200/60 rounded-card p-4 animate-slide-up hover:bg-amber-100 hover:border-amber-400 hover:shadow-md transition-all duration-300" style={{ animationDelay: '175ms' }}>
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>2024-25:</strong> Full state pension {formatGBP(FULL_PENSION_WEEKLY)}/week ({formatGBP(FULL_PENSION_ANNUAL)}/yr) requires {MAX_QUALIFYING_YEARS} qualifying years. NI years can be checked at gov.uk/check-state-pension. Contracted-out years (SERPS/S2P) reduce the pension by approx {formatGBP(CONTRACTED_OUT_RATE * 52)}/yr per year.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {/* Main result */}
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label="Projected Annual State Pension"
              value={formatGBP(Math.round(adjustedPension))}
              sublabel={`${spa} years until SPA (age ${spa})`}
              variant="primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 animate-slide-up" style={{ animationDelay: '100ms' }}>
            <ResultCard
              label="Weekly pension"
              value={formatGBP(Math.round(weeklyPension))}
              sublabel="Per week"
              variant="neutral"
            />
            <ResultCard
              label="Monthly pension"
              value={formatGBP(Math.round(monthlyPension))}
              sublabel="Per month"
              variant="neutral"
            />
          </div>

          {/* Progress */}
          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <line x1="12" y1="20" x2="12" y2="10" />
                <line x1="18" y1="20" x2="18" y2="4" />
                <line x1="6" y1="20" x2="6" y2="16" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Qualifying Years Progress</p>
            </div>

            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Current qualifying years</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{currentQualifyingYears}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Projected future years</span>
              <span className="text-sm font-semibold text-primary tabular-nums">+{Math.max(0, Math.min(yearsToSPA, MAX_QUALIFYING_YEARS - currentQualifyingYears))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total projected years</span>
              <span className="text-sm font-bold text-primary tabular-nums">{Math.min(projectedYearsFromIncome, MAX_QUALIFYING_YEARS)}/{MAX_QUALIFYING_YEARS}</span>
            </div>

            {/* Progress bar */}
            <div className="w-full h-2 bg-primary/10 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-primary/60 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (projectedYearsFromIncome / MAX_QUALIFYING_YEARS) * 100)}%` }}
              />
            </div>

            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">% of full pension</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{Math.min(100, Math.round((projectedYearsFromIncome / MAX_QUALIFYING_YEARS) * 100))}%</span>
            </div>
          </div>

          {/* Gap to full */}
          {gapToFull > 0 && (
            <div className="rounded-card border border-amber-200/60 bg-gradient-to-br from-amber-50/70 to-amber-100/30 p-5 animate-slide-up" style={{ animationDelay: '200ms' }}>
              <div className="flex items-center gap-2 mb-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4M12 16h.01" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-amber-700 font-medium">Gap to Full Pension</p>
              </div>
              <p className="text-xl font-bold text-amber-900">{formatGBP(Math.round(gapToFull))}/yr</p>
              <p className="text-xs text-amber-700 mt-1">
                Missing ~{shortfallYears} qualifying year{shortfallYears !== 1 ? "s" : ""}.
                Voluntary NI (Class 3): ~{formatGBP(Math.round(voluntaryContribCost))} to fill {Math.min(shortfallYears, MAX_QUALIFYING_YEARS - currentQualifyingYears)} gap year{Math.min(shortfallYears, MAX_QUALIFYING_YEARS - currentQualifyingYears) !== 1 ? "s" : ""}.
              </p>
            </div>
          )}

          {adjustedPension >= FULL_PENSION_ANNUAL * 0.99 && (
            <div className="rounded-card border border-green-200/60 bg-gradient-to-br from-green-50/70 to-green-100/30 p-5 animate-slide-up" style={{ animationDelay: '225ms' }}>
              <p className="text-sm font-semibold text-green-800">Full state pension projected</p>
              <p className="text-xs text-green-700 mt-1">You are on track for the full {formatGBP(FULL_PENSION_ANNUAL)}/year state pension.</p>
            </div>
          )}

          {/* SPA info */}
          <div className="rounded-card border border-primary/10 bg-surface p-4 animate-slide-up" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center justify-between">
              <span className="text-xs text-secondary">State Pension Age</span>
              <span className="text-sm font-bold text-primary">{spa}</span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-xs text-secondary">Years to SPA</span>
              <span className="text-sm font-semibold text-primary">{yearsToSPA}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
