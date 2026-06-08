"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { CalculatorShell } from "@/components/CalculatorShell";
import { formatGBP } from "@/lib/uk-tax-engine";
import { STATE_PENSION, CLASS3_NI_RATES, CONTRACTED_OUT_RATES } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

const FULL_PENSION_WEEKLY = STATE_PENSION.fullNewStatePension;
const FULL_PENSION_ANNUAL = FULL_PENSION_WEEKLY * 52;
const MAX_QUALIFYING_YEARS = STATE_PENSION.qualifyingYearsForFull;
// Weekly contracted-out reduction — applies per year of SERPS/S2P contracted-out contributions
const CONTRACTED_OUT_RATE = CONTRACTED_OUT_RATES.pensionReductionPerWeek;

// Class 3 NIC voluntary rate for shortfall fill cost
const CLASS3_NIC_WEEKLY = CLASS3_NI_RATES["2026-27"];

interface NIYearEntry {
  year: string;
  contribution: "full" | "partial" | "contracted_out" | "none";
}

const DEFAULT_NI_YEARS: NIYearEntry[] = [
  { year: "2021-22", contribution: "full" },
  { year: "2022-23", contribution: "full" },
  { year: "2023-24", contribution: "full" },
  { year: "2024-25", contribution: "full" },
  { year: "2025-26", contribution: "full" },
  { year: "2026-27", contribution: "full" },
];

const NI_CONTRIBUTION_OPTIONS: { value: NIYearEntry["contribution"]; label: string }[] = [
  { value: "full", label: "Full contributions" },
  { value: "partial", label: "Partial / credits" },
  { value: "contracted_out", label: "Contracted out (SERPS/S2P)" },
  { value: "none", label: "No contributions" },
];

export function UkStatePensionForecastCalculator() {
  const [birthYear, setBirthYear] = useState(1985);
  const [currentQualifyingYears, setCurrentQualifyingYears] = useState(12);
  const [annualIncome, setAnnualIncome] = useState(35000);
  const [niYears, setNiYears] = useState<NIYearEntry[]>(DEFAULT_NI_YEARS);

  const getSPA = (year: number): number => {
    if (year < 1954) return 65;
    if (year <= 1959) return 66;
    if (year <= 1966) return 67;
    if (year <= 1977) return 68;
    return 69;
  };

  const spa = getSPA(birthYear);
  const yearsToSPA = Math.max(0, spa - (new Date().getFullYear() - birthYear));

  const projectedYearsFromIncome = Math.min(
    MAX_QUALIFYING_YEARS,
    currentQualifyingYears + Math.floor(yearsToSPA)
  );
  const projectedPension = (projectedYearsFromIncome / MAX_QUALIFYING_YEARS) * FULL_PENSION_ANNUAL;

  const contractedOutYears = niYears.filter((y) => y.contribution === "contracted_out").length;
  const contractedOutReduction = contractedOutYears * CONTRACTED_OUT_RATE * 52;
  const adjustedPension = Math.max(0, projectedPension - contractedOutReduction);

  const weeklyPension = adjustedPension / 52;
  const monthlyPension = adjustedPension / 12;
  const gapToFull = Math.max(0, FULL_PENSION_ANNUAL - adjustedPension);
  const shortfallYears = MAX_QUALIFYING_YEARS - projectedYearsFromIncome;
  const voluntaryContribCost =
    shortfallYears > 0 ? shortfallYears * CLASS3_NIC_WEEKLY * 52 : 0;

  const handleNIYearChange = (index: number, contribution: NIYearEntry["contribution"]) => {
    setNiYears((prev) =>
      prev.map((y, i) => (i === index ? { ...y, contribution } : y))
    );
  };

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-emerald)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-success)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-success)]/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-emerald)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Retirement Planning</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">State Pension Forecast</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Estimate your UK state pension based on your NI record</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <>
      <SliderInput
        label="Year of birth"
        value={birthYear}
        onChange={(v) => setBirthYear(Math.max(1940, Math.min(2010, v)))}
        min={1940}
        max={2010}
        step={1}
        formatValue={(v) => v.toString()}
      />

      <SliderInput
        label="Current qualifying NI years (check at gov.uk)"
        value={currentQualifyingYears}
        onChange={(v) =>
          setCurrentQualifyingYears(Math.max(0, Math.min(MAX_QUALIFYING_YEARS, v)))
        }
        min={0}
        max={MAX_QUALIFYING_YEARS}
        step={1}
        formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
      />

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

      <div>
        <div className="flex items-center gap-2 mb-3">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
            className="text-[var(--color-text-primary)]"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
            Recent NI Contribution Years
          </p>
        </div>
        <div className="space-y-2">
          {niYears.map((entry, i) => (
            <div
              key={entry.year}
              className="flex items-center gap-3 p-2 rounded border border-[var(--color-primary)]/10 bg-[var(--color-surface)]/50"
            >
              <span className="text-xs text-[var(--color-text-secondary)] w-20 flex-shrink-0">{entry.year}</span>
              <select
                value={entry.contribution}
                onChange={(e) =>
                  handleNIYearChange(i, e.target.value as NIYearEntry["contribution"])
                }
                className="flex-1 text-xs border border-[var(--color-primary)]/20 rounded px-2 py-1.5 bg-[var(--color-surface)] text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
              >
                {NI_CONTRIBUTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4 hover:bg-[var(--color-warning)]/20 hover:border-[var(--color-warning)]/50 hover:shadow-md transition-all duration-300">
        <div className="flex items-start gap-2">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
            className="text-[var(--color-warning)] mt-0.5 flex-shrink-0"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          <p className="text-xs text-[var(--color-warning)] leading-relaxed">
            <strong>2026-27:</strong> Full state pension {formatGBP(FULL_PENSION_WEEKLY)}/week (
            {formatGBP(FULL_PENSION_ANNUAL)}/yr) requires {MAX_QUALIFYING_YEARS} qualifying years. NI
            years can be checked at gov.uk/check-state-pension. Contracted-out years (SERPS/S2P)
            reduce the pension by approx {formatGBP(CONTRACTED_OUT_RATE * 52)}/yr per year.
          </p>
        </div>
      </div>
    </>
  );

  const right = (
    <>
      <ResultCard
        label="Projected Annual State Pension"
        value={formatGBP(Math.round(adjustedPension))}
        sublabel={`${spa} years until SPA (age ${spa})`}
        variant="primary"
      />

      <div className="grid grid-cols-2 gap-3">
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

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/40 transition-all duration-300">
        <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
            className="text-[var(--color-text-primary)]"
          >
            <line x1="12" y1="20" x2="12" y2="10" />
            <line x1="18" y1="20" x2="18" y2="4" />
            <line x1="6" y1="20" x2="6" y2="16" />
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
            Qualifying Years Progress
          </p>
        </div>

        {(
          [
            { label: "Current qualifying years", value: currentQualifyingYears },
            {
              label: "Projected future years",
              value: `+${Math.max(0, Math.min(yearsToSPA, MAX_QUALIFYING_YEARS - currentQualifyingYears))}`,
            },
          ] as { label: string; value: string | number }[]
        ).map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-3">
            <span className="text-sm text-[var(--color-text-secondary)]">{row.label}</span>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{row.value}</span>
          </div>
        ))}

        <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">Total projected years</span>
          <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
            {Math.min(projectedYearsFromIncome, MAX_QUALIFYING_YEARS)}/{MAX_QUALIFYING_YEARS}
          </span>
        </div>

        <div className="w-full h-2 bg-[var(--color-primary)]/10 rounded-full overflow-hidden mt-1">
          <div
            className="h-full bg-[var(--color-primary)]/60 rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(100, (projectedYearsFromIncome / MAX_QUALIFYING_YEARS) * 100)}%`,
            }}
          />
        </div>

        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">% of full pension</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {Math.min(100, Math.round((projectedYearsFromIncome / MAX_QUALIFYING_YEARS) * 100))}%
          </span>
        </div>
      </div>

      {gapToFull > 0 && (
        <div className="rounded-card border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 p-5">
          <div className="flex items-center gap-2 mb-2">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-[var(--color-warning)]"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4M12 16h.01" />
            </svg>
            <p className="text-xs uppercase tracking-wider text-[var(--color-warning)] font-medium">
              Gap to Full Pension
            </p>
          </div>
          <p className="text-xl font-bold text-[var(--color-warning)]">{formatGBP(Math.round(gapToFull))}/yr</p>
          <p className="text-xs text-[var(--color-warning)] mt-1">
            Missing ~{shortfallYears} qualifying year{shortfallYears !== 1 ? "s" : ""}.
            Voluntary NI (Class 3): ~{formatGBP(Math.round(voluntaryContribCost))} to fill{" "}
            {Math.min(shortfallYears, MAX_QUALIFYING_YEARS - currentQualifyingYears)} gap year
            {Math.min(shortfallYears, MAX_QUALIFYING_YEARS - currentQualifyingYears) !== 1 ? "s" : ""}.
          </p>
        </div>
      )}

      {adjustedPension >= FULL_PENSION_ANNUAL * 0.99 && (
        <div className="rounded-card border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 p-5">
          <p className="text-sm font-semibold text-[var(--color-success)]">Full state pension projected</p>
          <p className="text-xs text-[var(--color-success)] mt-1">
            You are on track for the full {formatGBP(FULL_PENSION_ANNUAL)}/year state pension.
          </p>
        </div>
      )}

      <div className="rounded-card border border-[var(--color-primary)]/10 bg-[var(--color-surface)] p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs text-[var(--color-text-secondary)]">State Pension Age</span>
          <span className="text-sm font-bold text-[var(--color-text-primary)]">{spa}</span>
        </div>
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs text-[var(--color-text-secondary)]">Years to SPA</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">{yearsToSPA}</span>
        </div>
      </div>
    </>
  );

  const resultsSummary = `Birth year: ${birthYear} | Qualifying years: ${currentQualifyingYears} | Annual income: ${formatGBP(annualIncome)} | Projected pension: ${formatGBP(Math.round(adjustedPension))}/yr`;

  return (
    <>
      <CalculatorActions calculatorName="State Pension Forecast" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={header}
        left={left}
        right={right}
        leftStartDelay={50}
        leftDelayStep={25}
        rightStartDelay={50}
        rightDelayStep={50}
      />
    </>
  );
}
