"use client";

import { useState, useEffect, useRef } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { CalculatorShell } from "@/components/CalculatorShell";
import { formatGBP } from "@/lib/uk-tax-engine";
import { STATE_PENSION, CLASS3_NI_RATES, CLASS2_NI_RATES, CONTRACTED_OUT_RATES, NI_QUALIFYING_YEAR_THRESHOLD, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { clampNumber } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";

// UK State Pension qualification: 35 qualifying years needed for full pension
const FULL_STATE_PENSION_WEEKLY = STATE_PENSION.fullNewStatePension;
const FULL_STATE_PENSION_ANNUAL = FULL_STATE_PENSION_WEEKLY * 52;
const QUALIFYING_YEARS_FOR_FULL = STATE_PENSION.qualifyingYearsForFull;
const MAX_GAP_YEARS = 35;

// Class 3 NIC voluntary rates: current rate £15.85/week = £824.20/year (2026-27)
const CLASS3_NIC_WEEKLY_CURRENT = CLASS3_NI_RATES["2026-27"];
const CLASS3_NIC_ANNUAL = CLASS3_NIC_WEEKLY_CURRENT * 52;
const CLASS2_NIC_ANNUAL = CLASS2_NI_RATES.weeklyRate * 52;

// Weekly contracted-out credit reduction — applies when replacing contracted-out years
const CONTRACTED_OUT_RATE = CONTRACTED_OUT_RATES.creditPerWeek;

export function UkNationalInsuranceGapCalculator() {
  const [currentQualifyingYears, setCurrentQualifyingYears] = useState(20);
  const [yearsToRetirement, setYearsToRetirement] = useState(20);
  const [missingYears, setMissingYears] = useState(5);
  const [taxBand, setTaxBand] = useState<"basic" | "higher" | "additional">("basic");
  const [contributionType, setContributionType] = useState<"class3" | "class2">("class3");
  const [isLoading, setIsLoading] = useState(false);

  // API result state
  const [apiResult, setApiResult] = useState<{
    gapYears: number; yearsCanFill: number; costPerYear: number;
    netCostPerYear: number; totalNetCostAll: number;
    pensionIncreaseFromFill: number; currentProjectedPension: number;
    projectedPensionAfterFill: number; breakEvenYears: number | null;
    lifetimeValue10yr: number;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const yearsRemaining = Math.min(yearsToRetirement, missingYears);
  const projectedYears = Math.min(currentQualifyingYears + yearsRemaining, QUALIFYING_YEARS_FOR_FULL);
  const gapYears = Math.max(0, QUALIFYING_YEARS_FOR_FULL - currentQualifyingYears);
  const yearsCanFill = Math.min(missingYears, gapYears);

  const costPerYear = contributionType === "class3" ? CLASS3_NIC_ANNUAL : CLASS3_NIC_ANNUAL * (CLASS2_NI_RATES.weeklyRate / CLASS3_NIC_WEEKLY_CURRENT);

  const currentProjectedPension = (Math.min(currentQualifyingYears, QUALIFYING_YEARS_FOR_FULL) / QUALIFYING_YEARS_FOR_FULL) * FULL_STATE_PENSION_ANNUAL;
  const projectedPensionAfterFill = Math.min((currentQualifyingYears + yearsCanFill) / QUALIFYING_YEARS_FOR_FULL, 1) * FULL_STATE_PENSION_ANNUAL;
  const pensionIncreaseFromFill = Math.max(0, projectedPensionAfterFill - currentProjectedPension);

  const taxReliefRate: Record<string, number> = { basic: UK_INCOME_TAX_BANDS.basicRate.rate, higher: UK_INCOME_TAX_BANDS.higherRate.rate, additional: UK_INCOME_TAX_BANDS.additionalRate.rate };
  const taxReliefPerYear = costPerYear * taxReliefRate[taxBand];
  const netCostPerYear = costPerYear - taxReliefPerYear;
  const totalNetCostAll = yearsCanFill * netCostPerYear;
  const breakEvenYears = pensionIncreaseFromFill > 0 ? totalNetCostAll / pensionIncreaseFromFill : null;

  // Use API result when available, fall back to client computation
  const displayGapYears = apiResult?.gapYears ?? gapYears;
  const displayYearsCanFill = apiResult?.yearsCanFill ?? yearsCanFill;
  const displayCostPerYear = apiResult?.costPerYear ?? costPerYear;
  const displayNetCostPerYear = apiResult?.netCostPerYear ?? netCostPerYear;
  const displayTotalNetCostAll = apiResult?.totalNetCostAll ?? totalNetCostAll;
  const displayPensionIncreaseFromFill = apiResult?.pensionIncreaseFromFill ?? pensionIncreaseFromFill;
  const displayCurrentProjectedPension = apiResult?.currentProjectedPension ?? currentProjectedPension;
  const displayProjectedPensionAfterFill = apiResult?.projectedPensionAfterFill ?? projectedPensionAfterFill;
  const displayBreakEvenYears = apiResult?.breakEvenYears ?? breakEvenYears;

  // API call for server-side computation and rate limiting
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/ni-gap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentQualifyingYears, missingYears, taxBand, contributionType }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (!controller.signal.aborted) setApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [currentQualifyingYears, missingYears, taxBand, contributionType]);

  const niRecordRows = [
    { label: "Current qualifying years", value: `${currentQualifyingYears}` },
    { label: "Years needed for full pension", value: `${QUALIFYING_YEARS_FOR_FULL}` },
    { label: "Gap to fill", value: `${displayGapYears}` },
    { label: "Projected years after filling", value: `${Math.min(currentQualifyingYears + displayYearsCanFill, QUALIFYING_YEARS_FOR_FULL)}` },
    { label: "Full State Pension (2026-27)", value: formatGBP(FULL_STATE_PENSION_ANNUAL) },
    { label: `Current projected (${Math.min(currentQualifyingYears, QUALIFYING_YEARS_FOR_FULL)}/35)`, value: formatGBP(Math.round(displayCurrentProjectedPension)) },
    { label: `After filling (${Math.min(currentQualifyingYears + displayYearsCanFill, QUALIFYING_YEARS_FOR_FULL)}/35)`, value: formatGBP(Math.round(displayProjectedPensionAfterFill)) },
  ];

  const costRows = [
    { label: `Cost per year (${contributionType === "class3" ? "Class 3" : "Class 2"})`, value: formatGBP(Math.round(displayCostPerYear)) },
    { label: `Tax relief at ${taxReliefRate[taxBand] * 100}%`, value: `-${formatGBP(Math.round(displayCostPerYear - displayNetCostPerYear))}` },
    { label: "Net cost per year", value: formatGBP(Math.round(displayNetCostPerYear)) },
    { label: `Total net cost (${displayYearsCanFill} years)`, value: formatGBP(Math.round(displayTotalNetCostAll)) },
    { label: "Annual pension increase", value: `+${formatGBP(Math.round(displayPensionIncreaseFromFill))}` },
    { label: "Lifetime value (10yr retirement)", value: `+${formatGBP(Math.round(displayPensionIncreaseFromFill * 10))}` },
  ];

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-info)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-info)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-info)]/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-teal)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">State Pension</p>
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">National Insurance Gap Calculator</h2>
            {isLoading && (
              <span className="text-[10px] text-[var(--color-warning)] bg-[var(--color-warning)]/10 px-1.5 py-0.5 rounded border border-[var(--color-warning)]/20 font-medium">
                syncing
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Fill gaps in your NI record to boost your State Pension</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <div className="flex flex-col gap-6">
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/>
            <line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Your NI Record</p>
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

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Filling Gaps</p>
        </div>

        <SliderInput
          label="Missing/gap years to fill"
          value={missingYears}
          onChange={(v) => setMissingYears(clampNumber(v, 0, Math.min(MAX_GAP_YEARS, currentQualifyingYears + yearsToRetirement)))}
          min={0}
          max={20}
          step={1}
          formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
          helper={`${displayGapYears} years still needed for full pension`}
        />

        <SelectField
          label="Contribution type"
          value={contributionType}
          onChange={(e) => setContributionType(e.target.value as "class3" | "class2")}
          options={[
            { value: "class3", label: `Class 3 NIC — £${CLASS3_NIC_ANNUAL.toLocaleString()}/year` },
            { value: "class2", label: `Class 2 NIC — £${CLASS2_NIC_ANNUAL.toLocaleString()}/year (lower income)` },
          ]}
          helper={`Class 3 is for anyone. Class 2 is cheaper but only available if your self-employed profits are £${NI_QUALIFYING_YEAR_THRESHOLD.toLocaleString()}+/year (Small Profits Limit).`}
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

      <div className="bg-[var(--color-info)]/10 border border-[var(--color-info)]/30 rounded-card p-4">
        <div className="flex items-start gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-info)] mt-0.5 flex-shrink-0">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 8v4M12 16h.01"/>
          </svg>
          <p className="text-xs text-[var(--color-info)] leading-relaxed">
            <strong>How NI gaps work:</strong> You earn a qualifying year automatically if you earn £{NI_QUALIFYING_YEAR_THRESHOLD.toLocaleString()}+ in employment (paying Class 1 NICs) or make Class 2/3 voluntary contributions. Gaps can happen when you were low-paid, self-employed without contributions, or living abroad.
          </p>
        </div>
      </div>

      <div className="bg-[var(--color-success)]/10 border border-[var(--color-success)]/20 rounded-card p-4">
        <div className="flex items-start gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-success)] mt-0.5 flex-shrink-0">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
          <p className="text-xs text-[var(--color-success)] leading-relaxed">
            <strong>2026-27 State Pension:</strong> {formatGBP(FULL_STATE_PENSION_ANNUAL)}/year ({formatGBP(FULL_STATE_PENSION_WEEKLY)}/week). This increases each year by whichever is higher: CPI inflation, average earnings growth, or 2.5%.
          </p>
        </div>
      </div>

      {currentQualifyingYears >= QUALIFYING_YEARS_FOR_FULL && (
        <div className="bg-[var(--color-success)]/10 border border-[var(--color-success)]/20 rounded-card p-4">
          <div className="flex items-start gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-success)] mt-0.5 flex-shrink-0">
              <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            <p className="text-xs text-[var(--color-success)] leading-relaxed">
              <strong>Full pension achieved!</strong> You already have {QUALIFYING_YEARS_FOR_FULL} qualifying years. You can still make voluntary contributions to increase your pension above the full rate.
            </p>
          </div>
        </div>
      )}
    </div>
  );

  const right = (
    <div className="flex flex-col gap-4">
      <ResultCard
        label="Current Projected Pension"
        value={formatGBP(Math.round(displayCurrentProjectedPension))}
        sublabel={`${currentQualifyingYears}/${QUALIFYING_YEARS_FOR_FULL} qualifying years`}
        variant="neutral"
      />

      {displayYearsCanFill > 0 && (
        <>
          <ResultCard
            label="After Filling Gaps"
            value={formatGBP(Math.round(displayProjectedPensionAfterFill))}
            sublabel={`+${formatGBP(Math.round(displayPensionIncreaseFromFill))}/year increase`}
            variant="primary"
          />

          <ResultCard
            label="Total Cost (Net)"
            value={formatGBP(Math.round(displayTotalNetCostAll))}
            sublabel={`after ${taxReliefRate[taxBand] * 100}% tax relief`}
            variant="accent"
          />
        </>
      )}

      {displayYearsCanFill > 0 && displayBreakEvenYears !== null && Number.isFinite(displayBreakEvenYears) && displayBreakEvenYears < 30 && (
        <ResultCard
          label="Break-Even Period"
          value={`${displayBreakEvenYears.toFixed(1)} years`}
          sublabel="Time for increased pension to cover the cost"
          variant="accent"
        />
      )}

      {displayYearsCanFill > 0 && displayBreakEvenYears !== null && Number.isFinite(displayBreakEvenYears) && displayBreakEvenYears >= 30 && (
        <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4">
          <p className="text-xs text-[var(--color-warning)] leading-relaxed">
            <strong>Note:</strong> The break-even period ({displayBreakEvenYears.toFixed(1)} years) is longer than typical retirement. However, filling gaps also protects your qualifying years record.
          </p>
        </div>
      )}

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/>
            <line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">NI Record Summary</p>
        </div>
        {niRecordRows.map(({ label, value }) => (
          <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
            <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
          </div>
        ))}
      </div>

      {displayYearsCanFill > 0 && (
        <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
            </svg>
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Cost to Fill {displayYearsCanFill} Year{displayYearsCanFill > 1 ? "s" : ""}</p>
          </div>
          {costRows.map(({ label, value }) => (
            <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
              <span className={`text-sm font-semibold tabular-nums ${value.startsWith("+") ? "text-[var(--color-success)]" : "text-[var(--color-text-primary)]"}`}>{value}</span>
            </div>
          ))}
          <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
            <span className="text-sm font-semibold text-[var(--color-text-primary)]">Net lifetime gain</span>
            <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">
              {formatGBP(Math.round(displayPensionIncreaseFromFill * 10 - displayTotalNetCostAll))}
            </span>
          </div>
        </div>
      )}

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Contribution Deadline</p>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          You have until <strong>5 April {new Date().getFullYear() + 3}</strong> to make voluntary Class 3 contributions for the 2021-22 tax year. After that, gaps become permanently unfillable. Each tax year has a 6-year window for making backdated contributions.
        </p>
      </div>
    </div>
  );

  const resultsSummary = `Qualifying years: ${currentQualifyingYears} | Gap years: ${gapYears} | Current pension: ${formatGBP(Math.round(currentProjectedPension))}/yr | After filling: ${formatGBP(Math.round(projectedPensionAfterFill))}/yr`;

  return (
    <>
      <CalculatorActions calculatorName="National Insurance Gap" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
