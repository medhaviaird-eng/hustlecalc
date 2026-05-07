"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";

type EmploymentStatus = "employed" | "self_employed" | "freelancer";
type SmPReclaimRate = "92" | "103";

interface MaternityInputs {
  avgWeeklyEarnings: number;
  weeksOff: number;
  partnerAlsoClaiming: boolean;
  reclaimRate: SmPReclaimRate;
  employmentStatus: EmploymentStatus;
  annualSalary: number;
}

const SMP_RATE_2024_25 = 184.03;
const SMP_WEEKS_90PCT = 6;
const SMP_WEEKS_FLAT = 33;
const SMP_WEEKS_UNPAID = 13;
const SMP_TOTAL_WEEKS = SMP_WEEKS_90PCT + SMP_WEEKS_FLAT + SMP_WEEKS_UNPAID; // 52
const SMP_THRESHOLD = 123; // lower earnings limit £123/week (2024-25)
const SMP_RECLAIM_92 = 0.92;
const SMP_RECLAIM_103 = 1.03;

// SSP rates (self-employed not eligible — for comparison)
const SSP_DAILY_RATE = 118.75 / 5; // approx £23.75/day (2024)
const SSP_WEEKS = 28;

const RECLAIM_OPTIONS = [
  { value: "92", label: "92% reclaim (standard)" },
  { value: "103", label: "103% reclaim (small employers)" },
];

const EMPLOYMENT_OPTIONS = [
  { value: "employed", label: "Employed (eligible for SMP)" },
  { value: "self_employed", label: "Self-employed (not eligible for SMP)" },
  { value: "freelancer", label: "Freelancer / contractor" },
];

export function UkMaternityPayCalculator() {
  const [inputs, setInputs] = useState<MaternityInputs>({
    avgWeeklyEarnings: 600,
    weeksOff: 52,
    partnerAlsoClaiming: false,
    reclaimRate: "92",
    employmentStatus: "employed",
    annualSalary: 31200,
  });

  const update = <K extends keyof MaternityInputs>(
    key: K,
    value: MaternityInputs[K]
  ) => setInputs((prev) => ({ ...prev, [key]: value }));

  const eligible = inputs.avgWeeklyEarnings >= SMP_THRESHOLD;
  const effectiveWeeks = Math.min(inputs.weeksOff, SMP_TOTAL_WEEKS);

  // SMP calculation (employed)
  const smp90PctWeekly = inputs.avgWeeklyEarnings * 0.90;
  const smpFlatWeekly = SMP_RATE_2024_25;

  const smpWeeks90Pct = Math.min(effectiveWeeks, SMP_WEEKS_90PCT);
  const remainingWeeks = Math.max(0, effectiveWeeks - smpWeeks90Pct);
  const smpWeeksFlat = Math.min(remainingWeeks, SMP_WEEKS_FLAT);
  const smpWeeksUnpaid = Math.max(0, effectiveWeeks - smpWeeks90Pct - smpWeeksFlat);

  const smpFrom90Pct = smp90PctWeekly * smpWeeks90Pct;
  const smpFromFlat = smpFlatWeekly * smpWeeksFlat;
  const smpTotal = smpFrom90Pct + smpFromFlat;
  const smpUnpaidWeeksValue = 0;

  // Net SMP (approximate — PAYE tax + NI on SMP is typically minimal at basic rate)
  const taxableSmp = smpFrom90Pct + smpFromFlat;
  // SMP is taxable but usually accumulated into annual tax; here we give a rough net
  // Most people owe minimal additional tax on SMP since it's within personal allowance
  const smpNetEstimate = taxableSmp; // shown gross — explain in note

  // Employer reclaim
  const reclaimPct = inputs.reclaimRate === "103" ? SMP_RECLAIM_103 : SMP_RECLAIM_92;
  const employerReclaim = smpTotal * reclaimPct;

  // SSP for self-employed comparison
  const sspTotal = SSP_DAILY_RATE * 5 * Math.min(effectiveWeeks, SSP_WEEKS);

  // Maternity Allowance for freelancers (max £184.03/week, based on Class 2 NICs)
  const maternityAllowanceFlat = SMP_RATE_2024_25;
  const maTotal = maternityAllowanceFlat * smpWeeksFlat;

  // Partner scenario
  const partnerAdditional = inputs.partnerAlsoClaiming
    ? smpWeeksFlat * maternityAllowanceFlat * 0.5
    : 0;

  const monthlySmp = smpTotal / (effectiveWeeks > 0 ? effectiveWeeks / 4.33 : 1);

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          <SelectField
            label="Employment status"
            value={inputs.employmentStatus}
            onChange={(e) =>
              update("employmentStatus", e.target.value as EmploymentStatus)
            }
            options={EMPLOYMENT_OPTIONS}
          />

          <InputField
            label="Average weekly earnings"
            prefix="£"
            value={
              inputs.avgWeeklyEarnings > 0
                ? inputs.avgWeeklyEarnings.toFixed(2)
                : ""
            }
            onChange={(v) => {
              const raw = v.replace(/[^0-9.]/g, "");
              update("avgWeeklyEarnings", Number(raw) || 0);
            }}
            helper={
              inputs.avgWeeklyEarnings < SMP_THRESHOLD
                ? `Below £123/week threshold — not eligible for SMP`
                : `Must be ≥ £123/week for 8 weeks prior to due date`
            }
          />

          {!eligible && (
            <div className="bg-red-50 border border-red-300 rounded-card p-4">
              <p className="text-xs text-red-800 leading-relaxed">
                <strong>Not eligible for SMP:</strong> You need to earn at least £123/week
                (2024-25 rate) for 8 consecutive weeks within the 15-week period before
                the due date. Check Maternity Allowance if self-employed or freelance.
              </p>
            </div>
          )}

          <SliderInput
            label="Weeks off work"
            value={inputs.weeksOff}
            onChange={(v) => update("weeksOff", v)}
            min={1}
            max={52}
            step={1}
            formatValue={(v) =>
              v === 52
                ? "52 weeks (full year)"
                : `${v} week${v !== 1 ? "s" : ""}`
            }
          />

          {inputs.weeksOff > 26 && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Weeks 27-52 are unpaid.</strong> SMP covers 39 weeks total.
                You may be eligible for Extended Unpaid Parental Leave or shared parental leave.
              </p>
            </div>
          )}

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={inputs.partnerAlsoClaiming}
              onChange={(e) => update("partnerAlsoClaiming", e.target.checked)}
              className="mt-0.5 accent-primary"
            />
            <div>
              <span className="text-sm font-medium text-primary">
                Partner also claiming SMP / MA
              </span>
              <p className="text-xs text-secondary mt-0.5">
                Both partners may qualify independently if both are eligible employees,
                or one partner may claim MA while the other claims SMP.
              </p>
            </div>
          </label>

          {inputs.employmentStatus === "employed" && eligible && (
            <SelectField
              label="SMP reclaim rate (employer)"
              value={inputs.reclaimRate}
              onChange={(e) => update("reclaimRate", e.target.value as SmPReclaimRate)}
              options={RECLAIM_OPTIONS}
            />
          )}

          {inputs.employmentStatus === "employed" && (
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
              <p className="text-xs uppercase tracking-wider text-primary font-medium">
                SMP 2024-25 Rates
              </p>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Weeks 1-6</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  90% of weekly earnings
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Weeks 7-39</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  £{SMP_RATE_2024_25.toFixed(2)}/week
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Weeks 40-52</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  Unpaid
                </span>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {inputs.employmentStatus === "employed" ? (
            <>
              <ResultCard
                label="Total SMP Received"
                value={formatGBP2(smpTotal)}
                sublabel={`${formatGBP2(monthlySmp)}/month over ${effectiveWeeks} weeks`}
                variant="primary"
              />

              <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
                <p className="text-xs uppercase tracking-wider text-primary font-medium">
                  SMP Breakdown ({effectiveWeeks} weeks)
                </p>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">
                    Weeks 1-{smpWeeks90Pct} (90% of £{inputs.avgWeeklyEarnings.toFixed(2)})
                  </span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {formatGBP2(smpFrom90Pct)}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">
                    Weeks {smpWeeks90Pct + 1}-{smpWeeks90Pct + smpWeeksFlat} (£{SMP_RATE_2024_25.toFixed(2)}/wk)
                  </span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {formatGBP2(smpFromFlat)}
                  </span>
                </div>
                {smpWeeksUnpaid > 0 && (
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-sm text-secondary">
                      Weeks {smpWeeks90Pct + smpWeeksFlat + 1}-{effectiveWeeks} (unpaid)
                    </span>
                    <span className="text-sm font-semibold text-red-400 tabular-nums">
                      £0.00
                    </span>
                  </div>
                )}
                <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-primary">Total SMP</span>
                  <span className="text-sm font-bold text-primary tabular-nums">
                    {formatGBP2(smpTotal)}
                  </span>
                </div>
              </div>

              <ResultCard
                label="Employer SMP Reclaim"
                value={formatGBP2(employerReclaim)}
                sublabel={
                  inputs.reclaimRate === "103"
                    ? "Small employer rate (103%)"
                    : "Standard rate (92%)"
                }
                variant="neutral"
              />

              <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-2">
                <p className="text-xs uppercase tracking-wider text-primary font-medium mb-1">
                  Net Cost to Employer
                </p>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">Gross SMP paid</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {formatGBP2(smpTotal)}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">Reclaim ({inputs.reclaimRate}%)</span>
                  <span className="text-sm font-semibold text-green-700 tabular-nums">
                    -{formatGBP2(employerReclaim)}
                  </span>
                </div>
                <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-primary">Net employer cost</span>
                  <span className="text-sm font-bold text-primary tabular-nums">
                    {formatGBP2(Math.max(0, smpTotal - employerReclaim))}
                  </span>
                </div>
              </div>
            </>
          ) : inputs.employmentStatus === "self_employed" ? (
            <>
              <div className="bg-red-50 border border-red-300 rounded-card p-4">
                <p className="text-xs text-red-800 leading-relaxed">
                  <strong>Self-employed: No SMP eligibility.</strong> You pay Class 2 NICs
                  (voluntary) and Class 3 (voluntary) — neither qualifies for SMP. You
                  can check Maternity Allowance if you have sufficient NICs.
                </p>
              </div>

              <ResultCard
                label="Statutory Sick Pay (SSP) — comparison"
                value={formatGBP2(sspTotal)}
                sublabel="£23.75/day × 5 days × up to 28 weeks"
                variant="neutral"
              />

              <ResultCard
                label="Maternity Allowance (if eligible)"
                value={formatGBP2(maTotal)}
                sublabel={`£${SMP_RATE_2024_25.toFixed(2)}/wk × ${smpWeeksFlat} weeks (with sufficient NICs)`}
                variant="primary"
              />
            </>
          ) : (
            <>
              <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
                <p className="text-xs text-amber-800 leading-relaxed">
                  <strong>Freelancer / contractor:</strong> No SMP eligibility as a
                  self-employed worker. Maternity Allowance may be available if you have paid
                  enough Class 2 NICs.
                </p>
              </div>

              <ResultCard
                label="Maternity Allowance"
                value={formatGBP2(maTotal)}
                sublabel={`£${SMP_RATE_2024_25.toFixed(2)}/wk × ${smpWeeksFlat} qualifying weeks`}
                variant="primary"
              />
            </>
          )}

          {inputs.partnerAlsoClaiming && (
            <div className="bg-green-50 border border-green-300 rounded-card p-4">
              <p className="text-xs text-green-800 leading-relaxed">
                <strong>Shared claim:</strong> Partners who both qualify can split SMP/MA
                claims, or one partner can claim while the other takes Shared Parental Leave.
                This may increase total household income during the leave period.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
