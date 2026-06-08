"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { STATE_PENSION, CLASS3_NI_RATES } from "@/lib/uk-tax-data";
import { validatePositiveNumber } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";

const GAP_YEAR_OPTIONS = Object.keys(CLASS3_NI_RATES).map((year) => ({
  value: year,
  label: year,
}));

const FULL_STATE_PENSION_WEEKLY = STATE_PENSION.fullNewStatePension;
const QUALIFYING_YEARS_FOR_FULL = STATE_PENSION.qualifyingYearsForFull;

export function UkNationalInsuranceCreditsCalculator() {
  const [currentQualifyingYears, setCurrentQualifyingYears] = useState(20);
  const [gapYears, setGapYears] = useState<string[]>(["2026-27"]);
  const [isLoading, setIsLoading] = useState(false);

  // API result state
  const [apiResult, setApiResult] = useState<{
    projectedYears: number; weeklyPension: number; fullWeeklyPension: number;
    pensionGap: number; weeklyIncreasePerGapYear: number;
    costPerYear: number; totalCost: number; pensionIncreaseFromFill: number;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const addGapYear = (year: string) => {
    if (!gapYears.includes(year)) {
      setGapYears([...gapYears, year]);
    }
  };

  const removeGapYear = (year: string) => {
    setGapYears(gapYears.filter((y) => y !== year));
  };

  // API call for server-side computation and rate limiting
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/ni-credits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentQualifyingYears, gapYears }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (!controller.signal.aborted) setApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [currentQualifyingYears, JSON.stringify(gapYears)]);

  const clientProjectedYears = currentQualifyingYears + gapYears.length;
  const clientWeeklyPension = Math.min(clientProjectedYears, QUALIFYING_YEARS_FOR_FULL) / QUALIFYING_YEARS_FOR_FULL * FULL_STATE_PENSION_WEEKLY;
  const clientFullWeeklyPension = FULL_STATE_PENSION_WEEKLY;
  const clientPensionGap = clientFullWeeklyPension - clientWeeklyPension;
  const clientWeeklyIncreasePerGapYear = clientFullWeeklyPension / QUALIFYING_YEARS_FOR_FULL;

  // Use API result when available, fall back to client computation
  const displayProjectedYears = apiResult?.projectedYears ?? clientProjectedYears;
  const displayWeeklyPension = apiResult?.weeklyPension ?? clientWeeklyPension;
  const displayFullWeeklyPension = apiResult?.fullWeeklyPension ?? clientFullWeeklyPension;
  const displayPensionGap = apiResult?.pensionGap ?? clientPensionGap;
  const displayWeeklyIncreasePerGapYear = apiResult?.weeklyIncreasePerGapYear ?? clientWeeklyIncreasePerGapYear;

  const NI_RECORD_SUMMARY_ROWS = [
    { label: "Current qualifying years", value: `${currentQualifyingYears}` },
    { label: "Gap years to fill", value: `${gapYears.length}` },
    { label: "Projected total", value: `${displayProjectedYears}` },
  ] as const;

  const resultsSummary = `Current qualifying years: ${currentQualifyingYears} | Gap years: ${gapYears.length} | Projected total: ${displayProjectedYears} | Weekly pension: ${formatGBP(displayWeeklyPension)}`;

  return (
    <>
      <CalculatorActions calculatorName="National Insurance Credits" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-accent)]/10 border border-[var(--color-primary)]/15 p-6">
            <div className="absolute -top-6 -right-6 w-28 h-28 rounded-full bg-gradient-to-br from-[var(--color-primary)]/15 to-[var(--color-accent)]/10 blur-xl opacity-50" />
            <div className="absolute -bottom-4 -left-4 w-20 h-20 rounded-full bg-gradient-to-tr from-[var(--color-accent)]/15 to-[var(--color-primary)]/10 blur-lg opacity-40" />
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 flex items-center justify-center shadow-lg ring-2 ring-[var(--color-primary)]/20 text-white">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                  <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01" />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl text-[var(--color-text-primary)]">National Insurance Credits Calculator</h2>
                {isLoading && (
                  <span className="text-[10px] text-[var(--color-warning)] bg-[var(--color-warning)]/10 px-1.5 py-0.5 rounded border border-[var(--color-warning)]/20 font-medium">
                    syncing
                  </span>
                )}
              </div>
                <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">Check your NI record for gaps and see how to fill them</p>
              </div>
            </div>
          </div>
        }
        left={
          <>
            <InputField
              label="Current qualifying NI years"
              value={currentQualifyingYears.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setCurrentQualifyingYears(validatePositiveNumber(Number(raw) || 0, 50));
              }}
              helper={`Your NI record on gov.uk shows ${currentQualifyingYears} qualifying years`}
            />
            <SelectField
              label="Add gap years to fill"
              value=""
              onChange={(e) => { const v = e.target.value; if (v) addGapYear(v); }}
              options={GAP_YEAR_OPTIONS.filter((opt) => !gapYears.includes(opt.value))}
              placeholder="Select a tax year..."
            />
            {gapYears.length > 0 && (
              <div className="bg-gradient-to-br from-[var(--color-warning)]/10 to-[var(--color-warning)]/20 border border-[var(--color-warning)]/40 rounded-2xl p-4 hover:shadow-md transition-all duration-200">
                <p className="text-xs text-[var(--color-warning)] font-medium mb-2">Gap years to fill:</p>
                <div className="flex flex-wrap gap-2">
                  {gapYears.map((year) => (
                    <button type="button"
                      key={year}
                      onClick={() => removeGapYear(year)}
                      className="inline-flex items-center gap-1.5 bg-[var(--color-warning)]/30 text-[var(--color-warning)] text-xs px-3 py-1.5 rounded-full hover:bg-[var(--color-warning)]/50 hover:scale-105 active:scale-95 transition-all duration-150 shadow-sm"
                    >
                      {year}
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[var(--color-warning)] mt-2">
                  Class 3 voluntary NI: ~{gapYears.length > 0 ? formatGBP(CLASS3_NI_RATES[gapYears[0] as keyof typeof CLASS3_NI_RATES] * 52) : "N/A"} per year per gap year
                </p>
              </div>
            )}
            <div className="bg-gradient-to-br from-[var(--color-info)]/10 to-[var(--color-info)]/20 border border-[var(--color-info)]/40 rounded-2xl p-4 hover:shadow-md hover:border-[var(--color-info)] transition-all duration-200">
              <div className="flex items-start gap-2">
                <svg className="w-4 h-4 text-[var(--color-info)] mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-xs text-[var(--color-info)] leading-relaxed">
                  <strong>How NI credits work:</strong> You need 35 qualifying years to get the full new State Pension ({formatGBP(FULL_STATE_PENSION_WEEKLY)}/week in 2026-27). Each year of NI contributions or credits counts as one qualifying year. Gap years can be filled by making Class 3 voluntary contributions ({formatGBP((Object.values(CLASS3_NI_RATES)[0] ?? 0) * 52)}/year).
                </p>
              </div>
            </div>
          </>
        }
        right={
          <>
            <ResultCard
              label="Projected Qualifying Years"
              value={displayProjectedYears.toString()}
              sublabel={`${QUALIFYING_YEARS_FOR_FULL - displayProjectedYears > 0 ? `${QUALIFYING_YEARS_FOR_FULL - displayProjectedYears} years short of full pension` : "Full pension entitlement"}`}
              variant={displayProjectedYears >= QUALIFYING_YEARS_FOR_FULL ? "primary" : "neutral"}
            />
            <ResultCard
              label="Estimated Weekly State Pension"
              value={formatGBP(displayWeeklyPension)}
              sublabel={displayWeeklyPension < displayFullWeeklyPension ? `${formatGBP(displayPensionGap)}/week below full rate` : "Full State Pension"}
              variant={displayWeeklyPension >= displayFullWeeklyPension ? "primary" : "neutral"}
            />
            <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-md hover:border-[var(--color-primary)]/30 transition-all duration-200">
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">NI Record Summary</p>
              {NI_RECORD_SUMMARY_ROWS.map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
                </div>
              ))}
            </div>
            {gapYears.length > 0 && (
              <div className="rounded-2xl border border-[var(--color-warning)]/40 bg-gradient-to-br from-[var(--color-warning)]/10 to-[var(--color-warning)]/20 p-5 hover:shadow-md transition-all duration-200">
                <p className="text-xs uppercase tracking-wider text-[var(--color-warning)] font-medium mb-3">Cost to Fill Gaps</p>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm text-[var(--color-warning)]">Per year (Class 3)</span>
                  <span className="text-sm font-semibold text-[var(--color-warning)] tabular-nums">
                    {formatGBP(apiResult?.costPerYear ?? (gapYears.length > 0 ? CLASS3_NI_RATES[gapYears[0] as keyof typeof CLASS3_NI_RATES] * 52 : 0))}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3 mt-1">
                  <span className="text-sm text-[var(--color-warning)]">Total ({gapYears.length} year{gapYears.length > 1 ? "s" : ""})</span>
                  <span className="text-sm font-bold text-[var(--color-warning)] tabular-nums">
                    {formatGBP(apiResult?.totalCost ?? gapYears.reduce((sum, year) => sum + CLASS3_NI_RATES[year as keyof typeof CLASS3_NI_RATES] * 52, 0))}
                  </span>
                </div>
                <p className="text-xs text-[var(--color-warning)] mt-3 leading-relaxed">
                  Filling {gapYears.length} gap year{gapYears.length > 1 ? "s" : ""} would add ~{formatGBP(apiResult?.pensionIncreaseFromFill ?? gapYears.length * displayWeeklyIncreasePerGapYear)}/week to your State Pension
                </p>
              </div>
            )}
          </>
        }
      />

      {/* Reference information */}
      <div className="relative flex items-center gap-4 py-2">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
        <div className="w-2 h-2 rounded-full bg-[var(--color-primary)]/30" />
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
      </div>

      <div className="border-t border-[var(--color-primary)]/10 pt-8">
        <h3 className="font-serif text-xl text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--color-text-primary)] flex-shrink-0">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          About NI Credits and Gap Years
        </h3>
        <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-6 flex flex-col gap-4 hover:bg-[var(--color-primary)]/5 transition-colors">
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            <strong className="text-[var(--color-text-primary)]">Qualifying years:</strong> A qualifying year is a tax year (April 6 to April 5) in which you paid enough National Insurance contributions or received NI credits. You need 35 qualifying years to receive the full new State Pension.
          </p>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            <strong className="text-[var(--color-text-primary)]">Gap years:</strong> These are tax years where you did not make enough NI contributions to count as a qualifying year. Common reasons include: being self-employed with low profits, being unemployed or not working, taking time out to care for someone, or working abroad.
          </p>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            <strong className="text-[var(--color-text-primary)]">Class 3 voluntary contributions:</strong> You can fill gap years by paying Class 3 NI contributions. The current rate is {formatGBP(Object.values(CLASS3_NI_RATES)[0] * 52)} per year. These are especially valuable if you are within a few years of State Pension age and can afford to fill the gaps.
          </p>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            <strong className="text-[var(--color-text-primary)]">Check your NI record:</strong> You can view your full NI record and see exactly which years are missing at{" "}
            <a href="https://www.gov.uk/check-national-insurance-record" target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-primary)] underline">
              gov.uk/check-national-insurance-record
            </a>
            .
          </p>
        </div>
      </div>
    </>
  );
}
