"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { STATE_PENSION } from "@/lib/uk-tax-data";
import { clampNumber } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";

interface SPAResult {
  statePensionAge: number;
  statePensionDate: string;
  yearsToPension: number;
  fullStatePension: number;
  canCheckNI: boolean;
}

function calculateStatePensionAge(birthYear: number, birthMonth: number): SPAResult {
  let spa: number;
  if (birthYear < 1954 || (birthYear === 1954 && birthMonth < 12)) {
    spa = 65;
  } else if (birthYear === 1954 && birthMonth === 12) {
    // 6 Dec 1954 – 5 Apr 1955: SPA 66 starts
    spa = 66;
  } else if (birthYear >= 1955 && birthYear <= 1959) {
    spa = 66;
  } else if (birthYear >= 1960 && birthYear <= 1966) {
    spa = 67;
  } else if (birthYear >= 1967 && birthYear <= 1977) {
    spa = 68;
  } else {
    spa = 69;
  }

  const spaDate = new Date(birthYear + spa, birthMonth - 1, 1);
  const now = new Date();
  const yearsToPension = Math.max(0,
    spaDate.getFullYear() - now.getFullYear() -
    (spaDate.getMonth() < now.getMonth() ? 1 : 0) -
    (spaDate.getMonth() === now.getMonth() && now.getDate() > spaDate.getDate() ? 1 : 0)
  );

  const fullStatePension = STATE_PENSION.fullNewStatePension * 52;

  return {
    statePensionAge: spa,
    statePensionDate: spaDate.toLocaleDateString('en-GB', { year: 'numeric', month: 'long' }),
    yearsToPension,
    fullStatePension,
    canCheckNI: birthYear >= 1975,
  };
}

const MONTHS = [
  { value: 1, label: "January" }, { value: 2, label: "February" }, { value: 3, label: "March" },
  { value: 4, label: "April" }, { value: 5, label: "May" }, { value: 6, label: "June" },
  { value: 7, label: "July" }, { value: 8, label: "August" }, { value: 9, label: "September" },
  { value: 10, label: "October" }, { value: 11, label: "November" }, { value: 12, label: "December" },
];

export function UkStatePensionAgeCalculator() {
  const [birthYear, setBirthYear] = useState(1980);
  const [birthMonth, setBirthMonth] = useState(1);
  const result = calculateStatePensionAge(birthYear, birthMonth);
  const yearsUntil = result.yearsToPension;

  // Client-side computed values
  const displaySPAge = result.statePensionAge;
  const displaySPDate = result.statePensionDate;
  const displayYearsToPension = yearsUntil;
  const displayFullAnnualSP = result.fullStatePension;

  const resultsSummary = `Born: ${birthMonth}/${birthYear} | Pension age: ${displaySPAge} | Date: ${displaySPDate} | Years to wait: ${displayYearsToPension}`;

  return (
    <>
      <CalculatorActions calculatorName="UK State Pension Age Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-primary)]/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-warning)]/10 rounded-full blur-2xl" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
              <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
            </div>
            <h2 className="text-xl font-bold text-[var(--color-text-primary)]">State Pension Age Calculator</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">Find out when you can claim your UK State Pension</p>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Birth year"
            value={birthYear.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              const year = parseInt(raw, 10);
              if (!isNaN(year) && year >= 1900 && year <= 2010) {
                setBirthYear(year);
              }
            }}
            helper="Your year of birth (1900-2010)"
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-[var(--color-text-primary)]">Birth month</span>
            <select
              value={birthMonth}
              onChange={(e) => setBirthMonth(clampNumber(parseInt(e.target.value, 10) || 1, 1, 12))}
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-primary)]/20 bg-[var(--color-surface)] text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/30"
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
            <p className="text-xs text-[var(--color-text-secondary)]">Your month of birth</p>
          </div>
          <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/40 rounded-card p-4">
            <p className="text-xs text-[var(--color-warning)] leading-relaxed">
              <strong>UK State Pension Age (SPA)</strong> is gradually increasing. Those born after 1977 will see SPA rise to 69 by around 2044. Use HMRC&apos;s <a href="https://www.gov.uk/state-pension-age" target="_blank" rel="noopener noreferrer" className="underline">official checker</a> for your exact date.
            </p>
          </div>
          <div className="bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-4">
            <p className="text-xs text-[var(--color-text-primary)] leading-relaxed">
              <strong>Full New State Pension (2026-27):</strong> {formatGBP(displayFullAnnualSP)}/year ({formatGBP(STATE_PENSION.fullNewStatePension)}/week). You need {STATE_PENSION.qualifyingYearsForFull} qualifying years of National Insurance contributions to get the full amount.
            </p>
          </div>
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="State Pension Age"
              value={`${displaySPAge}`}
              sublabel={displaySPDate}
              variant="primary"
            />
          </div>

          {displayYearsToPension > 0 ? (
            <ResultCard
              label="Years to State Pension"
              value={displayYearsToPension.toString()}
              sublabel={`You can claim from ${displaySPDate}`}
              variant="neutral"
            />
          ) : (
            <div className="rounded-2xl border border-[var(--color-success)]/50 bg-gradient-to-br from-[var(--color-success)]/10 to-[var(--color-success)]/20 p-5 hover:shadow-lg transition-all">
              <p className="text-sm font-semibold text-[var(--color-success)]">You have reached State Pension age!</p>
              <p className="text-xs text-[var(--color-success)]/80 mt-1">You can now claim your UK state pension. Check your NI record at gov.uk.</p>
            </div>
          )}

          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 border border-[var(--color-primary)]/15 p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <line x1="12" y1="20" x2="12" y2="10"/>
                <line x1="18" y1="20" x2="18" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="16"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">SPA Timeline</p>
            </div>
            {[
              { label: "Born before 6 Dec 1953", value: "SPA 65" },
              { label: "Born 6 Dec 1953 – 5 Dec 1954", value: "SPA 66" },
              { label: "Born 6 Dec 1954 – 5 Apr 1960", value: "SPA 67" },
              { label: "Born 6 Apr 1960 – 5 Apr 1967", value: "SPA 67" },
              { label: "Born 6 Apr 1967 – 5 Apr 1978", value: "SPA 68" },
              { label: "Born from 6 Apr 1978", value: "SPA 69" },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)]">{value}</span>
              </div>
            ))}
            <p className="text-xs text-[var(--color-text-secondary)] mt-2">SPA is 69 for those born from 6 Apr 1978 under current legislation (Pensions Act 2026).</p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 border border-[var(--color-primary)]/15 p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Full State Pension</p>
            </div>
            {[
              { label: "Weekly", value: formatGBP(STATE_PENSION.fullNewStatePension) },
              { label: "Monthly", value: formatGBP(Math.round(displayFullAnnualSP / 12)) },
              { label: "Annual", value: formatGBP(displayFullAnnualSP) },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
              </div>
            ))}
          </div>

          {result.canCheckNI && (
            <div className="rounded-2xl bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-accent)]/5 border border-[var(--color-primary)]/15 p-4 hover:border-[var(--color-primary)]/25 hover:shadow-lg transition-all">
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                <strong>Check your NI record:</strong> If you&apos;re 55 or older, you can <a href="https://www.gov.uk/check-state-pension" target="_blank" rel="noopener noreferrer" className="text-[var(--color-text-primary)] underline">check your NI record online</a> to see how many qualifying years you have and estimate your actual state pension.
              </p>
            </div>
          )}
        </>
      }
    />
    </>
  );
}
