"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { STATE_PENSION } from "@/lib/uk-tax-data";
import { validateAge, clampNumber } from "@/lib/validation";

interface SPAResult {
  statePensionAge: number;
  statePensionDate: string;
  yearsToPension: number;
  fullStatePension: number;
  canCheckNI: boolean;
}

function calculateStatePensionAge(birthYear: number, birthMonth: number): SPAResult {
  // UK State Pension Age (SPA) rules as of 2024-25
  // Key transition dates:
  // - 6 Dec 1953: SPA equalized at 65 (men had been 65, women raised from 60)
  // - 6 Oct 1954: SPA increased to 66
  // - 6 Apr 1960: SPA increased to 67
  // - 6 May 1966: SPA increased to 68 (phase in from 2019)
  // - 6 Apr 1977: SPA increased to 69 (phase in from 2035, completing 2044)
  //
  // For simplicity, the calculator groups by birth month/year ranges.
  // Actual SPA may vary by a month depending on exact birth date.

  let spa: number;

  if (birthYear < 1954) {
    spa = 65;
  } else if (birthYear === 1954) {
    // Born 6 Dec 1953 to 5 Oct 1954: SPA 66
    // Born before 6 Dec 1953: SPA 65
    // Since we don't have the exact day, we use month boundaries conservatively
    if (birthMonth >= 10) {
      spa = 66; // Oct, Nov, Dec 1954 — but actually Dec 1953-54 group needs SPA 66
    } else {
      spa = 65; // Jan-Sep 1954 born before the transition — actually these should be 66 per the Dec 1953 cutoff
    }
    // Fix: The transition was 6 Dec 1953, so anyone born Dec 1953 or later in 1954 should be 66
    spa = 66; // Override since all 1954 births are in the SPA 66 group
  } else if (birthYear >= 1955 && birthYear <= 1959) {
    spa = 66;
  } else if (birthYear >= 1960 && birthYear <= 1966) {
    spa = 67;
  } else if (birthYear >= 1967 && birthYear <= 1976) {
    spa = 68;
  } else if (birthYear === 1977) {
    // SPA 68 from 6 Apr 1977 to 5 May 1977, then SPA rises to 69
    // Using 68 as conservative estimate for 1977 births
    spa = 68;
  } else {
    // Born after 1977: SPA will be 69 by 2044
    spa = 69;
  }

  // Calculate the exact date (approximate - uses mid-month)
  // SPA is reached on the first day of the month following the birthday month at the SPA age
  const birthDate = new Date(birthYear, birthMonth - 1, 1);
  const spaDate = new Date(birthYear + spa, birthMonth - 1, 1);

  // Calculate years to pension from now
  const now = new Date();
  const yearsToPension = Math.max(0,
    spaDate.getFullYear() - now.getFullYear() -
    (spaDate.getMonth() < now.getMonth() ? 1 : 0) -
    (spaDate.getMonth() === now.getMonth() && now.getDate() > spaDate.getDate() ? 1 : 0)
  );

  // 2024-25 full state pension: £221.20/week
  const fullStatePension = STATE_PENSION.fullNewStatePension * 52;

  return {
    statePensionAge: spa,
    statePensionDate: spaDate.toLocaleDateString('en-GB', { year: 'numeric', month: 'long' }),
    yearsToPension,
    fullStatePension,
    canCheckNI: birthYear >= 1975, // Can check NI record online from age 55
  };
}

export function UkStatePensionAgeCalculator() {
  const [birthYear, setBirthYear] = useState(1980);
  const [birthMonth, setBirthMonth] = useState(1);

  const result = calculateStatePensionAge(birthYear, birthMonth);
  const yearsUntil = result.yearsToPension;

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-amber-500/10 border border-primary/15 p-6 animate-fade-in-up">
        <div className="absolute -top-8 -right-8 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center shadow-lg shadow-primary/20">
            <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-primary">State Pension Age Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Find out when you can claim your UK State Pension</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <InputField
              label="Birth year"
              value={birthYear.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                const year = parseInt(raw, 10);
                // Require minimum birth year of 1900 to prevent invalid calculations
                if (!isNaN(year) && year >= 1900 && year <= 2010) {
                  setBirthYear(year);
                }
                // If input is cleared, keep previous valid value - don't set to 0
              }}
              helper="Your year of birth (1900-2010)"
            />
          </div>

          <div className="animate-slide-up flex flex-col gap-1.5" style={{ animationDelay: '50ms' }}>
            <span className="text-sm font-medium text-primary">Birth month</span>
            <select
              value={birthMonth}
              onChange={(e) => setBirthMonth(clampNumber(parseInt(e.target.value, 10) || 1, 1, 12))}
              className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {[
                { value: 1, label: "January" },
                { value: 2, label: "February" },
                { value: 3, label: "March" },
                { value: 4, label: "April" },
                { value: 5, label: "May" },
                { value: 6, label: "June" },
                { value: 7, label: "July" },
                { value: 8, label: "August" },
                { value: 9, label: "September" },
                { value: 10, label: "October" },
                { value: 11, label: "November" },
                { value: 12, label: "December" },
              ].map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
            <p className="text-xs text-secondary">Your month of birth</p>
          </div>

          <div className="animate-slide-up bg-amber-50 border border-amber-300 rounded-card p-4" style={{ animationDelay: '100ms' }}>
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>UK State Pension Age (SPA)</strong> is gradually increasing. Those born after 1977 will see SPA rise to 69 by around 2044. Use HMRC&apos;s <a href="https://www.gov.uk/state-pension-age" target="_blank" rel="noopener noreferrer" className="underline">official checker</a> for your exact date.
            </p>
          </div>

          <div className="animate-slide-up bg-primary/5 border border-primary/20 rounded-card p-4" style={{ animationDelay: '150ms' }}>
            <p className="text-xs text-primary leading-relaxed">
              <strong>Full New State Pension (2024-25):</strong> {formatGBP(result.fullStatePension)}/year ({formatGBP(STATE_PENSION.fullNewStatePension)}/week). You need {STATE_PENSION.qualifyingYearsForFull} qualifying years of National Insurance contributions to get the full amount.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label="State Pension Age"
              value={`${result.statePensionAge}`}
              sublabel={result.statePensionDate}
              variant="primary"
            />
          </div>

          {yearsUntil > 0 && (
            <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-surface to-primary/5 border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '100ms' }}>
              <ResultCard
                label="Years to State Pension"
                value={yearsUntil.toString()}
                sublabel={`You can claim from ${result.statePensionDate}`}
                variant="neutral"
              />
            </div>
          )}

          {yearsUntil === 0 && (
            <div className="animate-slide-up rounded-2xl border border-green-400 bg-gradient-to-br from-green-50 to-green-100 p-5 hover:shadow-lg transition-all" style={{ animationDelay: '100ms' }}>
              <p className="text-sm font-semibold text-green-800">You have reached State Pension age!</p>
              <p className="text-xs text-green-700 mt-1">You can now claim your UK state pension. Check your NI record at gov.uk.</p>
            </div>
          )}

          <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-surface to-primary/5 border border-primary/15 p-5 flex flex-col gap-3 hover:border-primary/25 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <line x1="12" y1="20" x2="12" y2="10"/>
                <line x1="18" y1="20" x2="18" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="16"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">SPA Timeline</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Born before 6 Dec 1953</span>
              <span className="text-sm font-semibold text-primary">SPA 65</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Born 6 Dec 1953 – 5 Oct 1954</span>
              <span className="text-sm font-semibold text-primary">SPA 66</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Born 6 Oct 1954 – 5 Apr 1960</span>
              <span className="text-sm font-semibold text-primary">SPA 67</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Born 6 Apr 1960 – 6 May 1976</span>
              <span className="text-sm font-semibold text-primary">SPA 68</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Born from 6 May 1977</span>
              <span className="text-sm font-semibold text-primary">SPA 68-69*</span>
            </div>
            <p className="text-xs text-secondary mt-2">*SPA increases to 69 by around 2044 for those born after May 1977</p>
          </div>

          <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-surface to-primary/5 border border-primary/15 p-5 flex flex-col gap-2 hover:border-primary/25 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Full State Pension</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Weekly</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(STATE_PENSION.fullNewStatePension)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Monthly</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(result.fullStatePension / 12))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Annual</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(result.fullStatePension)}</span>
            </div>
          </div>

          {result.canCheckNI && (
            <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-surface to-accent/5 border border-primary/15 p-4 hover:border-primary/25 hover:shadow-lg transition-all" style={{ animationDelay: '250ms' }}>
              <p className="text-xs text-secondary leading-relaxed">
                <strong>Check your NI record:</strong> If you&apos;re 55 or older, you can <a href="https://www.gov.uk/check-state-pension" target="_blank" rel="noopener noreferrer" className="text-primary underline">check your NI record online</a> to see how many qualifying years you have and estimate your actual state pension.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
