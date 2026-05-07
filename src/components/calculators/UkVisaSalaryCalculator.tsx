// src/components/calculators/UkVisaSalaryCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";

// ─── SOC code going rates (2024 Home Office thresholds) ───────────────────────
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
  const [customSalary, setCustomSalary] = useState(false);

  const threshold = determineThreshold(location);
  const socData = SOC_CODES[socCode];
  const goingRate = socData ? socData.goingRate : threshold;
  const effectiveThreshold = Math.max(threshold, goingRate);

  const shortfall = Math.max(0, effectiveThreshold - annualSalary);
  const meetsThreshold = annualSalary >= effectiveThreshold;
  const meetsGoingRateCheck = annualSalary >= goingRate;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* ── Input ── */}
        <div className="flex flex-col gap-6">
          <InputField
            label="Annual salary offered"
            prefix="£"
            value={annualSalary > 0 ? annualSalary.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAnnualSalary(Number(raw) || 0);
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
            <div className="bg-blue-50 border border-blue-300 rounded-card p-4">
              <div className="flex items-start gap-2">
                <span className="text-xs font-mono font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded mt-0.5">
                  SOC {socCode}
                </span>
                <div>
                  <p className="text-xs font-semibold text-blue-800">{socData.title}</p>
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
          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>2024 thresholds:</strong> Standard salary must meet the higher of the standard threshold
              (£{STANDARD_THRESHOLD.toLocaleString()}) or the SOC code going rate. London roles may use
              £{LONDON_THRESHOLD.toLocaleString()} as the base threshold if going rate is higher.
            </p>
          </div>
        </div>

        {/* ── Results ── */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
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

          {!meetsThreshold && (
            <div className="rounded-card border border-red-300 bg-red-50 p-5">
              <p className="text-xs text-red-800 leading-relaxed">
                <strong>Salary shortfall:</strong> Your offer of {formatGBP(annualSalary)} is below the
                minimum threshold of {formatGBP(effectiveThreshold)}. The Home Office will not approve
                the visa unless the salary is increased or a different SOC code applies.
              </p>
            </div>
          )}

          {meetsThreshold && (
            <div className="rounded-card border border-green-300 bg-green-50 p-5">
              <p className="text-xs text-green-800 leading-relaxed">
                <strong>Salary check passed:</strong> {formatGBP(annualSalary)} exceeds the higher of
                the standard threshold (£{STANDARD_THRESHOLD.toLocaleString()}) and the {socData?.title} going rate
                ({formatGBP(goingRate)}). Your application can proceed.
              </p>
            </div>
          )}

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Threshold Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Standard threshold</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(STANDARD_THRESHOLD)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">SOC {socCode} going rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(goingRate)}</span>
            </div>
            {isNewEntrant && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">New entrant discount (70%)</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">{formatGBP(Math.round(goingRate * 0.7))}</span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Minimum required</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(effectiveThreshold)}</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Financial Maintenance</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Required funds (28 days)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(FINANCIAL_REQUIREMENT)}</span>
            </div>
            <p className="text-xs text-secondary leading-relaxed mt-1">
              You must show {formatGBP(FINANCIAL_REQUIREMENT)} held for 28 consecutive days before
              applying, unless your certificate of sponsorship shows your sponsor will certify your maintenance.
            </p>
          </div>
        </div>
      </div>

      {/* ── Going rates reference table ── */}
      <div className="border-t border-primary/10 pt-8">
        <h3 className="font-serif text-xl text-primary mb-4">Common SOC Code Going Rates (2024)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-primary/20">
                <th className="text-left py-2 pr-4 font-medium text-secondary">SOC Code</th>
                <th className="text-left py-2 pr-4 font-medium text-secondary">Job Title</th>
                <th className="text-right py-2 font-medium text-secondary">Going Rate</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(SOC_CODES).map(([code, data]) => (
                <tr key={code} className="border-b border-primary/10">
                  <td className="py-2.5 pr-4 font-mono text-xs text-primary">{code}</td>
                  <td className="py-2.5 pr-4 text-secondary">{data.title}</td>
                  <td className="py-2.5 text-right text-secondary tabular-nums">{formatGBP(data.goingRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-secondary mt-3">
          Going rates are the 2024 median salaries from Annual Survey of Hours and Earnings (ASHE).
          Your actual SOC code must match the role described in your CoS. Check the{" "}
          <a
            href="https://www.gov.uk/government/publications/skilled-worker-visa-going-rates-for-soc-codes"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            Home Office SOC code list
          </a>{" "}
          for the official rates.
        </p>
      </div>
    </div>
  );
}