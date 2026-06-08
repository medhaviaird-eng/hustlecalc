"use client";

import { useState, useMemo } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP2 } from "@/lib/uk-tax-engine";
import { SMP_RATES } from "@/lib/uk-tax-data";
import { clampNumber } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";

// -- Constants from uk-tax-data ----------------------------------------------
const SMP_RATE = SMP_RATES.flatRate;             // £194.32/week (2026-27)
const SMP_WEEKS_90PCT = SMP_RATES.standardRateWeeks;  // 6 weeks at 90%
const SMP_WEEKS_FLAT = SMP_RATES.flatRateWeeks;        // 33 weeks at flat rate
const SMP_WEEKS_UNPAID = SMP_RATES.unpaidWeeks;        // 13 weeks (40-52 unpaid)
const SMP_TOTAL_WEEKS = SMP_WEEKS_90PCT + SMP_WEEKS_FLAT + SMP_WEEKS_UNPAID; // 52
const SMP_THRESHOLD = SMP_RATES.lowerEarningsLimit;
const SHPP_WEEKS = SMP_RATES.shppWeeks;             // 2 Statutory Paternity Pay weeks
const SMP_AWE_RATE = SMP_RATES.standardRate;        // 90% of AWE for SMP
const SHPP_RATE = SMP_RATE;                       // Same flat rate as SMP
const SPL_WEEKS_MAX = SMP_RATES.maxSplWeeks;       // 50 max SPL weeks that can be shared

// -- Validation helpers -------------------------------------------------------
function validateAwe(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(value, 10000); // Cap at £10,000/week
}

function clampWeeks(value: number, min: number, max: number): number {
  return clampNumber(Math.round(value), min, max);
}

// -- Helpers ------------------------------------------------------------------
function smp90pct(awe: number): number {
  if (!Number.isFinite(awe) || awe <= 0) return 0;
  return awe * SMP_AWE_RATE;
}

function smpFlat(awem: number): number {
  if (!Number.isFinite(awem) || awem <= 0) return 0;
  return Math.min(SMP_RATE, awem);
}

interface SmpResult {
  w90: number;
  wFlat: number;
  wUnpaid: number;
  from90: number;
  fromFlat: number;
  total: number;
}

function computeSMP(awe: number, totalWeeks: number): SmpResult {
  if (!Number.isFinite(awe) || !Number.isFinite(totalWeeks) || totalWeeks <= 0) {
    return { w90: 0, wFlat: 0, wUnpaid: 0, from90: 0, fromFlat: 0, total: 0 };
  }

  const w90 = Math.min(totalWeeks, SMP_WEEKS_90PCT);
  const remaining = Math.max(0, totalWeeks - w90);
  const wFlat = Math.min(remaining, SMP_WEEKS_FLAT);
  const wUnpaid = Math.max(0, remaining - wFlat);

  const from90 = smp90pct(awe) * w90;
  const fromFlat = smpFlat(awe) * wFlat;
  return { w90, wFlat, wUnpaid, from90, fromFlat, total: from90 + fromFlat };
}

interface ShppResult {
  rate: number;
  total: number;
  weeks: number;
}

function computeShPP(awe: number): ShppResult {
  if (!Number.isFinite(awe) || awe <= 0) {
    return { rate: 0, total: 0, weeks: SHPP_WEEKS };
  }
  const rate = Math.min(SHPP_RATE, awe);
  return { rate, total: rate * SHPP_WEEKS, weeks: SHPP_WEEKS };
}

// -- Types --------------------------------------------------------------------
type ParentStatus = "employed" | "self_employed" | "not_working";

interface ParentProfile {
  status: ParentStatus;
  awe: number;          // average weekly earnings
  annualSalary: number;
}

const STATUTORY_RATE_ROWS = [
  { period: "Weeks 1–6 (SMP, any parent)", rate: "90% of average weekly earnings" },
  { period: "Weeks 7–39 (SMP / SPL / MA)", rate: `£${SMP_RATE.toFixed(2)}/week (or 90% AWE if lower)` },
  { period: "ShPP (father/partner)", rate: `£${SHPP_RATE.toFixed(2)}/week × 2 weeks` },
  { period: "Weeks 40–52", rate: "Unpaid" },
];

// -- Component ---------------------------------------------------------------
export function UkSharedParentalLeaveCalculator() {
  const [mother, setMother] = useState<ParentProfile>({
    status: "employed",
    awe: 600,
    annualSalary: 31200,
  });

  const [father, setFather] = useState<ParentProfile>({
    status: "employed",
    awe: 550,
    annualSalary: 28600,
  });

  const [splWeeksMotherTakes, setSplWeeksMotherTakes] = useState(20);
  const [includeShPP, setIncludeShPP] = useState(true);
  const [includeSPL, setIncludeSPL] = useState(true);

  // -- Validated inputs --------------------------------------------------------
  const validatedMotherAwe = useMemo(() => validateAwe(mother.awe), [mother.awe]);
  const validatedFatherAwe = useMemo(() => validateAwe(father.awe), [father.awe]);
  const validatedSplWeeks = useMemo(() => clampWeeks(splWeeksMotherTakes, 0, SMP_WEEKS_FLAT), [splWeeksMotherTakes]);

  // -- Memoized eligibility checks ---------------------------------------------
  const motherEligible = useMemo(
    () => mother.status === "employed" && validatedMotherAwe >= SMP_THRESHOLD,
    [mother.status, validatedMotherAwe]
  );
  const fatherEligible = useMemo(
    () => father.status === "employed" && validatedFatherAwe >= SMP_THRESHOLD,
    [father.status, validatedFatherAwe]
  );

  // -- Memoized calculations ---------------------------------------------------
  const motherKeepsMax = useMemo(() => Math.max(0, SMP_WEEKS_FLAT), []);

  const motherSmpFull = useMemo(
    () => computeSMP(validatedMotherAwe, SMP_TOTAL_WEEKS),
    [validatedMotherAwe]
  );

  const motherSPLKeeps = useMemo(
    () => Math.min(validatedSplWeeks, motherKeepsMax),
    [validatedSplWeeks, motherKeepsMax]
  );

  const fatherSplWeeks = useMemo(
    () => includeSPL ? Math.min(motherSPLKeeps, SPL_WEEKS_MAX) : 0,
    [includeSPL, motherSPLKeeps]
  );
  const fatherShPPWeeks = useMemo(
    () => includeShPP && fatherEligible ? SHPP_WEEKS : 0,
    [includeShPP, fatherEligible]
  );

  const fatherSplRate = useMemo(() => smpFlat(validatedFatherAwe), [validatedFatherAwe]);
  const fatherSplPay = useMemo(() => fatherSplRate * fatherSplWeeks, [fatherSplRate, fatherSplWeeks]);
  const fatherShppPay = useMemo(() => Math.min(SHPP_RATE, validatedFatherAwe) * fatherShPPWeeks, [validatedFatherAwe, fatherShPPWeeks]);
  const fatherTotalPay = useMemo(() => (fatherEligible ? fatherSplPay + fatherShppPay : 0), [fatherEligible, fatherSplPay, fatherShppPay]);

  const motherPaidWeeksKept = useMemo(
    () => includeSPL
      ? SMP_WEEKS_90PCT + Math.max(0, motherSPLKeeps)
      : SMP_WEEKS_90PCT + SMP_WEEKS_FLAT,
    [includeSPL, motherSPLKeeps]
  );

  const motherSmpAdjusted = useMemo(
    () => computeSMP(validatedMotherAwe, motherPaidWeeksKept),
    [validatedMotherAwe, motherPaidWeeksKept]
  );

  const motherUnpaidWeeks = useMemo(
    () => SMP_TOTAL_WEEKS - motherPaidWeeksKept,
    [motherPaidWeeksKept]
  );

  const motherMonthlyGross = useMemo(() => {
    if (motherPaidWeeksKept <= 0) return 0;
    return motherSmpAdjusted.total / (motherPaidWeeksKept / 4.33);
  }, [motherSmpAdjusted.total, motherPaidWeeksKept]);

  const fatherMonthlyGross = useMemo(() => {
    const fatherWeeks = Math.max(fatherSplWeeks, fatherShPPWeeks);
    if (fatherWeeks <= 0) return 0;
    return fatherTotalPay / (fatherWeeks / 4.33);
  }, [fatherTotalPay, fatherSplWeeks, fatherShPPWeeks]);

  // Scenario comparisons
  const scenarioMotherOnly = useMemo(
    () => motherEligible ? computeSMP(validatedMotherAwe, SMP_TOTAL_WEEKS).total : 0,
    [motherEligible, validatedMotherAwe]
  );

  const scenarioWithFatherShPPOnly = useMemo(
    () => motherEligible && fatherEligible
      ? computeSMP(validatedMotherAwe, SMP_TOTAL_WEEKS).total + computeShPP(validatedFatherAwe).total
      : 0,
    [motherEligible, fatherEligible, validatedMotherAwe, validatedFatherAwe]
  );

  const scenarioWithSPL = useMemo(
    () => motherEligible && fatherEligible
      ? motherSmpAdjusted.total + fatherTotalPay
      : 0,
    [motherEligible, fatherEligible, motherSmpAdjusted.total, fatherTotalPay]
  );

  // Household income totals
  const totalHousehold = useMemo(
    () => includeSPL
      ? scenarioWithSPL
      : includeShPP && fatherEligible
      ? scenarioWithFatherShPPOnly
      : scenarioMotherOnly,
    [includeSPL, scenarioWithSPL, includeShPP, fatherEligible, scenarioWithFatherShPPOnly, scenarioMotherOnly]
  );

  const resultsSummary = `Mother AWE: ${formatGBP2(mother.awe)} | Father eligible: ${fatherEligible ? "Yes" : "No"} | SPL: ${includeSPL ? "Yes" : "No"} | Household total: ${formatGBP2(totalHousehold)}`;

  return (
    <div className="flex flex-col gap-10">
      <CalculatorActions calculatorName="Shared Parental Leave" resultsSummary={resultsSummary} />
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-accent)]/10 border border-[var(--color-primary)]/15 p-6">
        <div className="absolute -top-4 -right-4 w-24 h-24 rounded-full bg-gradient-to-br from-[var(--color-primary)]/15 to-[var(--color-accent)]/10 blur-xl opacity-60" />
        <div className="absolute -bottom-3 -left-3 w-16 h-16 rounded-full bg-gradient-to-tr from-[var(--color-accent)]/15 to-[var(--color-primary)]/10 blur-lg opacity-50" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 flex items-center justify-center shadow-lg ring-2 ring-[var(--color-primary)]/20 text-white">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
            </svg>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-[var(--color-text-primary)]">Shared Parental Leave &amp; Family Pay Calculator</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">Model SMP, Statutory Paternity Pay, and SPL scenarios for your family</p>
          </div>
        </div>
      </div>

      <CalculatorShell
        header={null}
        left={
          <>
            {/* Mother section */}
            <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-4 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-200">
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <circle cx="12" cy="8" r="4"/>
                  <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Mother / Primary Parent</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-[var(--color-text-primary)]">Employment status</span>
                <select
                  value={mother.status}
                  onChange={(e) => setMother(m => ({ ...m, status: e.target.value as ParentStatus }))}
                  className="w-full px-3 py-2.5 rounded-lg border border-[var(--color-primary)]/20 bg-[var(--color-surface)] text-sm text-[var(--color-text-primary)] hover:border-[var(--color-primary)]/40 focus-visible:border-[var(--color-primary)] focus-visible:ring-1 focus-visible:ring-[var(--color-primary)]/20 transition-all duration-200 cursor-pointer"
                  aria-label="Employment status"
                >
                  <option value="employed">Employed (eligible for SMP)</option>
                  <option value="self_employed">Self-employed (not eligible for SMP)</option>
                  <option value="not_working">Not currently working</option>
                </select>
                {mother.status !== "employed" && (
                  <span className="text-xs text-[var(--color-text-secondary)]">Only employees can claim SMP. Self-employed may qualify for Maternity Allowance.</span>
                )}
              </div>

              {mother.status === "employed" && (
                <InputField
                  label="Average weekly earnings"
                  prefix="£"
                  value={validatedMotherAwe > 0 ? validatedMotherAwe.toFixed(2) : ""}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9.]/g, "");
                    setMother(m => ({ ...m, awe: validateAwe(Number(raw)) }));
                  }}
                  max={10000}
                  helper={
                    validatedMotherAwe < SMP_THRESHOLD
                      ? `Below £${SMP_THRESHOLD}/week threshold — not eligible for SMP`
                      : `Must be ≥ £${SMP_THRESHOLD}/week for 8 consecutive weeks before due date`
                  }
                />
              )}
            </div>

            {/* Father section */}
            <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-4 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-200">
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <circle cx="12" cy="8" r="4"/>
                  <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Father / Partner</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-[var(--color-text-primary)]">Employment status</span>
                <select
                  value={father.status}
                  onChange={(e) => setFather(f => ({ ...f, status: e.target.value as ParentStatus }))}
                  className="w-full px-3 py-2.5 rounded-lg border border-[var(--color-primary)]/20 bg-[var(--color-surface)] text-sm text-[var(--color-text-primary)] hover:border-[var(--color-primary)]/40 focus-visible:border-[var(--color-primary)] focus-visible:ring-1 focus-visible:ring-[var(--color-primary)]/20 transition-all duration-200 cursor-pointer"
                  aria-label="Employment status"
                >
                  <option value="employed">Employed (eligible for ShPP + SPL)</option>
                  <option value="self_employed">Self-employed (ShPP/SPL not available)</option>
                  <option value="not_working">Not currently working</option>
                </select>
                {father.status !== "employed" && (
                  <span className="text-xs text-[var(--color-text-secondary)]">Only employees qualify for ShPP and SPL. Self-employed partners cannot claim statutory parental pay.</span>
                )}
              </div>

              {father.status === "employed" && (
                <InputField
                  label="Average weekly earnings"
                  prefix="£"
                  value={validatedFatherAwe > 0 ? validatedFatherAwe.toFixed(2) : ""}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9.]/g, "");
                    setFather(f => ({ ...f, awe: validateAwe(Number(raw)) }));
                  }}
                  max={10000}
                  helper={
                    validatedFatherAwe < SMP_THRESHOLD
                      ? `Below £${SMP_THRESHOLD}/week — father would not be eligible for ShPP`
                      : undefined
                  }
                />
              )}
            </div>

            {/* SPL options */}
            {motherEligible && fatherEligible && (
              <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-accent)]/5 p-5 flex flex-col gap-4 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-200">
                <div className="flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Leave Sharing Options</p>
                </div>

                <div className="flex flex-col gap-3">
                  <label htmlFor="include-shpp" className="flex items-start gap-3 cursor-pointer">
                    <input
                      id="include-shpp"
                      type="checkbox"
                      checked={includeShPP}
                      onChange={(e) => setIncludeShPP(e.target.checked)}
                      className="mt-0.5 accent-[var(--color-primary)]"
                    />
                    <div>
                      <span className="text-sm font-medium text-[var(--color-text-primary)]">Include Statutory Paternity Pay (ShPP)</span>
                      <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                        Father takes 2 weeks at £{SHPP_RATE.toFixed(2)}/week (or 90% AWE if lower). Non-transferable.
                      </p>
                    </div>
                  </label>

                  <label htmlFor="include-spl" className="flex items-start gap-3 cursor-pointer">
                    <input
                      id="include-spl"
                      type="checkbox"
                      checked={includeSPL}
                      onChange={(e) => setIncludeSPL(e.target.checked)}
                      className="mt-0.5 accent-[var(--color-primary)]"
                    />
                    <div>
                      <span className="text-sm font-medium text-[var(--color-text-primary)]">Include Shared Parental Leave (SPL)</span>
                      <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                        Mother converts unused SMP flat-rate weeks into SPL. Father can take these as SPL pay.
                        Up to 50 weeks can be shared. Mother must keep ≥ 6 weeks SMP.
                      </p>
                    </div>
                  </label>
                </div>

                {includeSPL && (
                  <SliderInput
                    label="SPL weeks shared with father"
                    value={validatedSplWeeks}
                    onChange={(v) => setSplWeeksMotherTakes(clampWeeks(v, 0, motherKeepsMax))}
                    min={0}
                    max={motherKeepsMax}
                    step={1}
                    formatValue={(v) => `${v} week${v !== 1 ? "s" : ""}`}
                  />
                )}

                {includeSPL && splWeeksMotherTakes > 0 && (
                  <div className="bg-[var(--color-primary)]/5 rounded-lg p-3 flex flex-col gap-1.5">
                    <p className="text-xs font-medium text-[var(--color-text-primary)]">How SPL works in this scenario</p>
                    <div className="flex items-start gap-2">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-secondary)] mt-0.5 flex-shrink-0">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                      </svg>
                      <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                        Mother keeps {SMP_WEEKS_90PCT}w @ 90% + {motherSPLKeeps}w flat-rate SMP.
                        Father receives {fatherSplWeeks}w SPL pay + {fatherShPPWeeks}w ShPP.
                        Total paid leave: {motherPaidWeeksKept + fatherSplWeeks + fatherShPPWeeks} weeks.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Statutory rate reference card */}
            {motherEligible && (
              <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-2 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-200">
                <div className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                    <rect x="2" y="5" width="20" height="14" rx="2"/>
                    <path d="M2 10h20"/>
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Statutory Rates 2026-27</p>
                </div>
                {STATUTORY_RATE_ROWS.map(({ period, rate }) => (
                  <div key={period} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                    <span className="text-sm text-[var(--color-text-secondary)]">{period}</span>
                    <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums text-right">{rate}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        }
        right={
          <>
            {/* Primary result: Total household income */}
            <ResultCard
              label="Total Family Pay (52 weeks)"
              value={formatGBP2(totalHousehold)}
              sublabel={
                totalHousehold > 0
                  ? `Average ${formatGBP2(totalHousehold / 12)}/month over 12 months`
                  : "Complete both parent profiles above"
              }
              variant="primary"
            />

            {/* Mother SMP breakdown */}
            {motherEligible && (
              <>
                <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-200">
                  <div className="flex items-center gap-2">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                      <circle cx="12" cy="8" r="4"/>
                      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                    </svg>
                    <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
                      Mother&apos;s SMP ({motherPaidWeeksKept} paid weeks)
                    </p>
                  </div>
                  <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                    <span className="text-sm text-[var(--color-text-secondary)]">Weeks 1-{motherSmpAdjusted.w90} @ 90% AWE</span>
                    <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                      {formatGBP2(motherSmpAdjusted.from90)}
                    </span>
                  </div>
                  {motherSmpAdjusted.wFlat > 0 && (
                    <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                      <span className="text-sm text-[var(--color-text-secondary)]">
                        Weeks {motherSmpAdjusted.w90 + 1}–{motherPaidWeeksKept} @ £{smpFlat(validatedMotherAwe).toFixed(2)}/wk
                      </span>
                      <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                        {formatGBP2(motherSmpAdjusted.fromFlat)}
                      </span>
                    </div>
                  )}
                  {motherUnpaidWeeks > 0 && (
                    <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                      <span className="text-sm text-[var(--color-text-secondary)]">Weeks {motherPaidWeeksKept + 1}–52 (unpaid)</span>
                      <span className="text-sm text-[var(--color-text-secondary)] tabular-nums">£0.00</span>
                    </div>
                  )}
                  <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">Mother total</span>
                    <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
                      {formatGBP2(motherSmpAdjusted.total)}
                    </span>
                  </div>
                </div>

                {/* Father pay breakdown */}
                {fatherEligible && (
                  <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-200">
                    <div className="flex items-center gap-2">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                        <circle cx="12" cy="8" r="4"/>
                        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                      </svg>
                      <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
                        Father&apos;s Statutory Pay
                      </p>
                    </div>

                    {includeShPP && fatherShPPWeeks > 0 && (
                      <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                        <span className="text-sm text-[var(--color-text-secondary)]">ShPP — {fatherShPPWeeks} weeks</span>
                        <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                          {formatGBP2(fatherShppPay)}
                        </span>
                      </div>
                    )}
                    {includeSPL && fatherSplWeeks > 0 && (
                      <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                        <span className="text-sm text-[var(--color-text-secondary)]">SPL — {fatherSplWeeks} weeks @ {formatGBP2(fatherSplRate)}/wk</span>
                        <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                          {formatGBP2(fatherSplPay)}
                        </span>
                      </div>
                    )}
                    {!includeShPP && !includeSPL && (
                      <p className="text-sm text-[var(--color-text-secondary)] italic">No leave selected for father</p>
                    )}
                    {(includeShPP || includeSPL) && fatherTotalPay > 0 && (
                      <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
                        <span className="text-sm font-semibold text-[var(--color-text-primary)]">Father total</span>
                        <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
                          {formatGBP2(fatherTotalPay)}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Non-eligibility messages */}
            {mother.status === "self_employed" && (
              <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4">
                <div className="flex items-start gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)] mt-0.5 flex-shrink-0">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 8v4M12 16h.01"/>
                  </svg>
                  <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                    <strong>Self-employed mother:</strong> Not eligible for SMP. May qualify for Maternity Allowance (MA) if Class 2 NICs paid for 26+ weeks in the 66-week period before birth. MA pays up to £{SMP_RATE.toFixed(2)}/week for 39 weeks.
                  </p>
                </div>
              </div>
            )}

            {mother.status === "not_working" && (
              <div className="bg-[var(--color-error)]/10 border border-[var(--color-error)]/30 rounded-card p-4">
                <div className="flex items-start gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-error)] mt-0.5 flex-shrink-0">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 8v4M12 16h.01"/>
                  </svg>
                  <p className="text-xs text-[var(--color-error)] leading-relaxed">
                    <strong>Not currently working:</strong> SMP eligibility requires employment. Consider Universal Credit, Maternity Allowance (if previously self-employed with sufficient NICs), or other benefits.
                  </p>
                </div>
              </div>
            )}

            {/* Scenario comparison */}
            {motherEligible && fatherEligible && (
              <ResultCard
                label="Family Pay Comparison"
                value={formatGBP2(scenarioWithSPL)}
                sublabel={`vs ${formatGBP2(scenarioWithFatherShPPOnly)} without SPL`}
                variant="neutral"
              />
            )}

            {/* Monthly income timeline chart */}
            {motherEligible && (
              <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-accent)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-200">
                <div className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                    <path d="M18 20V10M12 20V4M6 20v-6"/>
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Monthly Income While on Leave</p>
                </div>

                {[
                  { months: "Months 1–1.5", phase: "Weeks 1–6 @ 90% AWE", motherShare: motherSmpFull.from90 / (motherSmpFull.w90 / 4.33), fatherShare: fatherEligible && includeShPP ? computeShPP(validatedFatherAwe).total / (motherSmpFull.w90 / 4.33) : 0, color: "green" },
                  { months: "Months 1.5–9", phase: "Weeks 7–39 @ flat rate", motherShare: motherSmpFull.fromFlat / (motherSmpFull.wFlat / 4.33), fatherShare: fatherEligible && includeSPL ? fatherTotalPay / (motherSmpFull.wFlat / 4.33) : 0, color: "amber" },
                  { months: "Months 9–12", phase: "Weeks 40–52 (unpaid)", motherShare: 0, fatherShare: 0, color: "red" },
                ].map(({ months, phase, motherShare, fatherShare, color }) => {
                  const totalMonthly = motherShare + fatherShare;
                  const barMax = Math.max(motherSmpFull.from90 / (motherSmpFull.w90 / 4.33), 1);
                  const motherBar = barMax > 0 ? Math.min((motherShare / barMax) * 100, 100) : 0;
                  const fatherBar = barMax > 0 ? Math.min((fatherShare / barMax) * 100, 100) : 0;
                  return (
                    <div key={months} className="flex flex-col gap-1.5">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-sm font-medium text-[var(--color-text-primary)]">{months}</span>
                          <p className="text-xs text-[var(--color-text-secondary)]">{phase}</p>
                        </div>
                        <div className="text-right">
                          {totalMonthly > 0 ? (
                            <>
                              <span className="text-xs font-semibold text-[var(--color-text-primary)] block">{formatGBP2(totalMonthly)}/mo</span>
                              {fatherShare > 0 && (
                                <span className="text-xs text-[var(--color-text-secondary)]">
                                  (M: {formatGBP2(motherShare)} + F: {formatGBP2(fatherShare)})
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-[var(--color-text-secondary)]">No pay</span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1 h-3 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-l-full ${color === "green" ? "bg-[var(--color-success)]" : color === "amber" ? "bg-[var(--color-warning)]" : "bg-[var(--color-error)]/70"}`}
                          style={{ width: `${motherBar}%` }}
                        />
                        {fatherShare > 0 && (
                          <div
                            className="h-full bg-[var(--color-info)]"
                            style={{ width: `${fatherBar}%` }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}

                <div className="flex gap-4 mt-2 pt-2 border-t border-[var(--color-primary)]/10">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-[var(--color-success)]"/>
                    <span className="text-xs text-[var(--color-text-secondary)]">Mother</span>
                  </div>
                  {fatherEligible && (
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-[var(--color-info)]"/>
                      <span className="text-xs text-[var(--color-text-secondary)]">Father</span>
                    </div>
                  )}
                </div>

                <div className="flex items-start gap-2 pt-1">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-secondary)] mt-0.5 flex-shrink-0">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 8v4M12 16h.01"/>
                  </svg>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Gross figures before tax/NI. SMP is taxable; most parents remain within their Personal Allowance so owe little extra tax. Father&apos;s pay shown only while he is on leave.
                  </p>
                </div>
              </div>
            )}

            {/* Net cost / employer context note */}
            {motherEligible && (
              <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-2 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-200">
                <div className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Employer Reclaim (mother&apos;s SMP)</p>
                </div>
                {[
                  { label: "Standard employer reclaim", value: `${(SMP_RATES.reclaimStandard * 100).toFixed(0)}%` },
                  { label: "Small employer reclaim", value: `${(SMP_RATES.reclaimSmallEmployer * 100).toFixed(0)}%` },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                    <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                    <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
                  </div>
                ))}
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed pt-1">
                  Small employers (&lt;{formatGBP2(SMP_RATES.smallEmployerNiThreshold)} annual Class 1A NI) can reclaim {(SMP_RATES.reclaimSmallEmployer * 100).toFixed(0)}% of SMP. Most large employers reclaim {(SMP_RATES.reclaimStandard * 100).toFixed(0)}%. Father&apos;s ShPP and SPL follow the same rules.
                </p>
              </div>
            )}
          </>
        }
      />
    </div>
  );
}
