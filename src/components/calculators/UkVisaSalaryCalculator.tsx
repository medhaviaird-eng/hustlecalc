// src/components/calculators/UkVisaSalaryCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";

// --- SOC code going rates (2024 Home Office thresholds) -----------------------
// Standard threshold for Skilled Worker Visa (2024): £38,700 per year
// London threshold: £33,000 (where going rate applies differently)

const STANDARD_THRESHOLD = 38700;
const LONDON_THRESHOLD = 33000;
const FINANCIAL_REQUIREMENT = 1270; // £1,270 for applicant alone (28-day period)

type LocationType = "london" | "international" | "rest_of_uk";

const LOCATION_OPTIONS = [
  { value: "rest_of_uk", label: "Rest of England, Scotland, Wales, NI" },
  { value: "london", label: "London (Inner/Outer)" },
  { value: "international", label: "International airport role" },
];

// Common SOC codes with their going rates (2024)
const SOC_CODES: Record<string, { title: string; goingRate: number; level: string }> = {
  "2135": { title: "Software Engineer / Developer", goingRate: 50000, level: "A" },
  "2133": { title: "IT Specialist / Systems Administrator", goingRate: 45000, level: "A" },
  "2134": { title: "Web Developer", goingRate: 40000, level: "A" },
  "2136": { title: "Data Analyst / Data Scientist", goingRate: 48000, level: "A" },
  "2137": { title: "Project Manager (IT)", goingRate: 52000, level: "A" },
  "2431": { title: "Architect (Building/Engineering)", goingRate: 55000, level: "A" },
  "2432": { title: "Quantity Surveyor", goingRate: 48000, level: "A" },
  "2421": { title: "Chartered Accountant / Finance Professional", goingRate: 50000, level: "A" },
  "2423": { title: "Financial Manager / Director", goingRate: 60000, level: "A" },
  "3513": { title: "Electrical Engineer", goingRate: 45000, level: "A" },
  "3534": { title: "Finance / Investment Analyst", goingRate: 52000, level: "A" },
  "3545": { title: "Sales Manager / Business Development", goingRate: 48000, level: "A" },
  "2139": { title: "Other IT / Tech Professional", goingRate: 45000, level: "A" },
  "1115": { title: "Medical Director / Senior Doctor", goingRate: 95000, level: "A" },
  "2212": { title: "Medical Practitioner / Doctor", goingRate: 80000, level: "A" },
  "2217": { title: "Medical Radiographer", goingRate: 42000, level: "A" },
  "2231": { title: "Nurse (NMC registered)", goingRate: 38000, level: "A" },
  "2311": { title: "Secondary School Teacher", goingRate: 42000, level: "A" },
  "2320": { title: "Primary School Teacher", goingRate: 40000, level: "A" },
  "2419": { title: "Therapist (Speech/Occupational/Physio)", goingRate: 44000, level: "A" },
  "3112": { title: "Electrical Technician", goingRate: 38000, level: "A" },
  "4112": { title: "HR / People Specialist", goingRate: 40000, level: "A" },
  "3533": { title: "Management Accountant", goingRate: 48000, level: "A" },
};

const SOC_OPTIONS = Object.entries(SOC_CODES).map(([code, data]) => ({
  value: code,
  label: `${code} — ${data.title}`,
}));

function determineThreshold(location: LocationType): number {
  if (location === "london") return LONDON_THRESHOLD;
  if (location === "international") return STANDARD_THRESHOLD; // still standard rate
  return STANDARD_THRESHOLD;
}

function meetsGoingRate(salary: number, goingRate: number, isNewEntrant: boolean): boolean {
  // New entrants can use 70% of going rate
  const minRequired = isNewEntrant ? goingRate * 0.7 : goingRate;
  return salary >= minRequired;
}

export function UkVisaSalaryCalculator() {
  const [annualSalary, setAnnualSalary] = useState(45000);
  const [location, setLocation] = useState<LocationType>("rest_of_uk");
  const [socCode, setSocCode] = useState("2135");
  const [isNewEntrant, setIsNewEntrant] = useState(false);

  // Clamp salary to reasonable bounds (0 to £10M) to prevent edge cases
  const safeAnnualSalary = Math.max(0, Math.min(annualSalary, 10_000_000));

  const threshold = determineThreshold(location);
  const socData = SOC_CODES[socCode];
  const goingRate = socData ? socData.goingRate : threshold;
  // New entrants can use 70% of the going rate, but still must meet the standard threshold as a floor
  const adjustedGoingRate = isNewEntrant ? goingRate * 0.7 : goingRate;
  const effectiveThreshold = Math.max(threshold, adjustedGoingRate);

  // When new entrant 70% rate is below standard threshold, the standard threshold dominates
  // We show the "binding" minimum (the higher one that actually determines eligibility)
  const goingRateBasedMin = goingRate * 0.7;
  const newEntrantRateBelowThreshold = isNewEntrant && goingRateBasedMin < threshold;
  // The shortfall against what the applicant must actually meet
  const shortfall = Math.max(0, effectiveThreshold - safeAnnualSalary);
  const meetsThreshold = safeAnnualSalary >= effectiveThreshold;

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header */}
      <div className="flex items-center gap-4 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 via-primary/15 to-emerald-500/10 flex items-center justify-center shadow-lg border border-primary/20">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
            <circle cx="12" cy="12" r="10"/>
            <line x1="2" y1="12" x2="22" y2="12"/>
            <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
          </svg>
        </div>
        <div>
          <h2 className="font-serif text-2xl text-primary">Skilled Worker Visa Salary Calculator</h2>
          <p className="text-sm text-secondary">Check if your job offer meets the 2024 Home Office threshold</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* -- Input -- */}
        <div className="flex flex-col gap-6">
          <InputField
            label="Annual salary offered"
            prefix="£"
            value={safeAnnualSalary > 0 ? safeAnnualSalary.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAnnualSalary(validateCurrency(Number(raw) || 0, 10_000_000));
            }}
            helper="The total annual salary stated in your Certificate of Sponsorship (CoS)"
          />

          <SelectField
            label="Job location"
            value={location}
            onChange={(e) => setLocation(e.target.value as LocationType)}
            options={LOCATION_OPTIONS}
          />

          <SelectField
            label="SOC code (from CoS)"
            value={socCode}
            onChange={(e) => setSocCode(e.target.value)}
            options={SOC_OPTIONS}
          />

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="newEntrant"
              checked={isNewEntrant}
              onChange={(e) => setIsNewEntrant(e.target.checked)}
              className="accent-primary w-4 h-4"
            />
            <label htmlFor="newEntrant" className="text-sm text-secondary cursor-pointer">
              I am a new entrant (started career in this field within last 2 years)
            </label>
          </div>

          {/* SOC code info */}
          {socData && (
            <div className="bg-gradient-to-r from-blue-50/80 to-blue-50/40 border border-blue-200/60 rounded-xl p-5 animate-slide-up hover:shadow-md hover:shadow-blue-500/10 transition-all duration-300" style={{ animationDelay: '200ms' }}>
              <div className="flex items-start gap-3">
                <span className="text-xs font-mono font-bold text-blue-700 bg-blue-100 px-2.5 py-1 rounded-lg mt-0.5">
                  SOC {socCode}
                </span>
                <div>
                  <p className="text-sm font-semibold text-blue-800">{socData.title}</p>
                  <p className="text-xs text-blue-700 mt-1">
                    Going rate: <strong>{formatGBP(goingRate)}</strong>/yr
                    {isNewEntrant && (
                      <span className="ml-2">(New entrant: {formatGBP(Math.round(goingRate * 0.7))} min)</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Threshold info */}
          <div className="bg-gradient-to-r from-amber-50/80 to-amber-50/40 border border-amber-200/60 rounded-xl p-5 animate-slide-up hover:shadow-md hover:shadow-amber-500/10 transition-all duration-300" style={{ animationDelay: '250ms' }}>
            <div className="flex items-start gap-2">
              <svg className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>2024 thresholds:</strong> Standard salary must meet the higher of the standard threshold
                (£{STANDARD_THRESHOLD.toLocaleString()}) or the SOC code going rate. London roles may use
                £{LONDON_THRESHOLD.toLocaleString()} as the base threshold if going rate is higher.
              </p>
            </div>
          </div>
        </div>

        {/* -- Results -- */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '0ms' }}>
            <ResultCard
              label="Meets Skilled Worker Threshold"
              value={meetsThreshold ? "Yes" : "No"}
              sublabel={
                meetsThreshold
                  ? "Salary meets 2024 requirements"
                  : `${formatGBP(shortfall)} below required threshold`
              }
              variant={meetsThreshold ? "primary" : "neutral"}
            />
          </div>

          {!meetsThreshold && (
            <div className="animate-slide-up rounded-xl border border-red-200/60 bg-gradient-to-br from-red-50/80 to-red-50/40 p-5 hover:shadow-lg hover:shadow-red-500/10 hover:border-red-300/60 transition-all duration-300 hover:scale-[1.01]" style={{ animationDelay: '100ms' }}>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-red-800">Salary Shortfall Detected</p>
                  <p className="text-xs text-red-700 mt-1 leading-relaxed">
                    Your offer of {formatGBP(safeAnnualSalary)} is below the
                    minimum threshold of {formatGBP(effectiveThreshold)}.
                    {newEntrantRateBelowThreshold && (
                      <> Although 70% of your SOC going rate is {formatGBP(goingRateBasedMin)}, the standard threshold of {formatGBP(threshold)} applies as a minimum floor.</>
                    )} The Home Office will not approve
                    the visa unless the salary is increased or a different SOC code applies.
                  </p>
                </div>
              </div>
            </div>
          )}

          {meetsThreshold && (
            <div className="animate-slide-up rounded-xl border border-green-200/60 bg-gradient-to-br from-green-50/80 to-green-50/40 p-5 hover:shadow-lg hover:shadow-green-500/10 hover:border-green-300/60 transition-all duration-300 hover:scale-[1.01]" style={{ animationDelay: '100ms' }}>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-green-800">Salary Check Passed</p>
                  <p className="text-xs text-green-700 mt-1 leading-relaxed">
                    {formatGBP(safeAnnualSalary)} exceeds the higher of
                    the standard threshold (£{STANDARD_THRESHOLD.toLocaleString()}) and the {socData?.title} going rate
                    ({formatGBP(goingRate)}). Your application can proceed.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="animate-slide-up rounded-xl border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-accent/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:shadow-primary/10 hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Threshold Breakdown</p>
            </div>
            <div className="flex items-start justify-between gap-3 group">
              <span className="text-sm text-secondary group-hover:text-primary transition-colors">Standard threshold</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(STANDARD_THRESHOLD)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group">
              <span className="text-sm text-secondary group-hover:text-primary transition-colors">SOC {socCode} going rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(goingRate)}</span>
            </div>
            {isNewEntrant && (
              <div className="flex items-start justify-between gap-3 group">
                <span className="text-sm text-secondary group-hover:text-primary transition-colors">New entrant discount (70%)</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">{formatGBP(Math.round(goingRate * 0.7))}</span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3 group">
              <span className="text-sm font-bold text-primary">Minimum required</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(effectiveThreshold)}</span>
            </div>
          </div>

          <div className="animate-slide-up rounded-xl border border-accent/30 bg-gradient-to-br from-accent/5 to-accent/0 p-5 flex flex-col gap-3 hover:shadow-lg hover:shadow-accent/10 hover:border-accent/40 transition-all duration-300" style={{ animationDelay: '300ms' }}>
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-accent font-medium">Financial Maintenance</p>
            </div>
            <div className="flex items-start justify-between gap-3 group">
              <span className="text-sm text-secondary group-hover:text-primary transition-colors">Required funds (28 days)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(FINANCIAL_REQUIREMENT)}</span>
            </div>
            <p className="text-xs text-secondary leading-relaxed mt-1 group-hover:text-primary/80 transition-colors">
              You must show {formatGBP(FINANCIAL_REQUIREMENT)} held for 28 consecutive days before
              applying, unless your certificate of sponsorship shows your sponsor will certify your maintenance.
            </p>
          </div>
        </div>
      </div>

      {/* -- Going rates reference table -- */}
      <div className="animate-slide-up rounded-xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-6 hover:shadow-lg hover:shadow-primary/10 transition-all duration-300" style={{ animationDelay: '400ms' }}>
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <div>
            <h3 className="font-serif text-xl text-primary">Common SOC Code Going Rates (2024)</h3>
            <p className="text-xs text-secondary">Median salaries from Annual Survey of Hours and Earnings</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-primary/20">
                <th className="text-left py-3 pr-4 font-semibold text-primary">SOC Code</th>
                <th className="text-left py-3 pr-4 font-semibold text-primary">Job Title</th>
                <th className="text-right py-3 font-semibold text-primary">Going Rate</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(SOC_CODES).map(([code, data]) => (
                <tr key={code} className="border-b border-primary/10 hover:bg-primary/5 hover:scale-[1.005] transition-all duration-150 cursor-default">
                  <td className="py-3 pr-4 font-mono text-sm font-semibold text-primary bg-primary/5">{code}</td>
                  <td className="py-3 pr-4 text-secondary">{data.title}</td>
                  <td className="py-3 text-right text-primary font-semibold tabular-nums">{formatGBP(data.goingRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-5 pt-4 border-t border-primary/10 flex items-start gap-2">
          <svg className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-xs text-secondary leading-relaxed">
            Going rates are the 2024 median salaries from Annual Survey of Hours and Earnings (ASHE).
            Your actual SOC code must match the role described in your CoS. Check the{" "}
            <a
              href="https://www.gov.uk/government/publications/skilled-worker-visa-going-rates-for-soc-codes"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary font-medium hover:underline"
            >
              Home Office SOC code list
            </a>{" "}
            for the official rates.
          </p>
        </div>
      </div>
    </div>
  );
}