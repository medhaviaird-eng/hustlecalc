"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";
import { LazyTaxBreakdownChart } from "@/components/lazy-components";

type UkTaxApiResult = ReturnType<typeof computeFullUkTaxBreakdown>;

const COUNTRY_OPTIONS = [
  { value: "england", label: "England & Wales" },
  { value: "scotland", label: "Scotland" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

const INITIAL = {
  grossAnnual: 35000,
  hoursPerWeek: 37.5,
  weeksPerYear: 52,
  includeCommute: false,
  commuteCostPerDay: 4.50,
  country: "england" as Country,
};

const VALIDATION = {
  grossAnnual: {
    min: 0,
    max: 10_000_000,
    messages: {
      min: "Salary must be positive",
      max: "Salary cannot exceed £10,000,000",
    },
  },
  hoursPerWeek: {
    min: 1,
    max: 168,
    messages: {
      min: "Hours per week must be at least 1",
      max: "Hours per week cannot exceed 168",
    },
  },
  weeksPerYear: {
    min: 1,
    max: 52,
    messages: {
      min: "Weeks per year must be at least 1",
      max: "Weeks per year cannot exceed 52",
    },
  },
};

function clampField(name: keyof typeof VALIDATION, value: number): number {
  const config = VALIDATION[name];
  return Math.max(config.min, Math.min(config.max, value));
}

function getFieldError(fieldName: keyof typeof VALIDATION, value: number): string | null {
  const config = VALIDATION[fieldName];
  if (value < config.min) return config.messages.min;
  if (value > config.max) return config.messages.max;
  return null;
}

export function UkSalaryHourlyCalculator() {
  const [inputs, setInputs] = useState(INITIAL);
  const [apiResult, setApiResult] = useState<UkTaxApiResult | null>(null);
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set());
  const abortRef = useRef<AbortController | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Compute validation errors for each field
  function computeErrors() {
    return {
      grossAnnual: getFieldError("grossAnnual", inputs.grossAnnual),
      hoursPerWeek: getFieldError("hoursPerWeek", inputs.hoursPerWeek),
      weeksPerYear: getFieldError("weeksPerYear", inputs.weeksPerYear),
    };
  }

  const handleFieldChange = (fieldName: string, rawValue: string) => {
    const sanitized = rawValue.replace(/[^0-9.]/g, "");
    const numValue = Number(sanitized) || 0;
    const clamped = clampField(fieldName as keyof typeof VALIDATION, numValue);
    setInputs((prev) => ({ ...prev, [fieldName]: clamped }));
  };

  const handleFieldBlur = (fieldName: string) => {
    setTouchedFields((prev) => new Set([...prev, fieldName]));
  };

  const getFieldErrorMsg = (fieldName: string): string | undefined => {
    if (!touchedFields.has(fieldName)) return undefined;
    const errors = computeErrors();
    const key = fieldName as keyof ReturnType<typeof computeErrors>;
    return errors[key] ?? undefined;
  };

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);

    const payload = {
      grossAnnual: inputs.grossAnnual,
      country: inputs.country,
      studentLoanPlan: "none" as const,
      pensionContributionAnnual: 0,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    };

    const clientResult = computeFullUkTaxBreakdown(payload);
    setApiResult(clientResult);

    fetch("/api/uk-tax", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (data.result) setApiResult(data.result); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });

    return () => controller.abort();
  }, [inputs.grossAnnual, inputs.country]);

  const update = <K extends keyof typeof INITIAL>(
    key: K,
    value: (typeof INITIAL)[K]
  ) => setInputs((prev) => ({ ...prev, [key]: value }));

  const annualHours = inputs.hoursPerWeek * inputs.weeksPerYear;
  const hourlyGross = annualHours > 0 ? inputs.grossAnnual / annualHours : 0;

  const result = apiResult ?? computeFullUkTaxBreakdown({
    grossAnnual: inputs.grossAnnual,
    country: inputs.country,
    studentLoanPlan: "none" as const,
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const hourlyNet = result.netAnnual / annualHours;
  const commuteDaysPerYear = inputs.weeksPerYear;
  const commuteCostAnnual = inputs.includeCommute
    ? inputs.commuteCostPerDay * 2 * commuteDaysPerYear
    : 0;
  const hourlyNetAfterCommute = annualHours > 0
    ? (result.netAnnual - commuteCostAnnual) / annualHours
    : 0;

  const resultsSummary = `Gross: £${inputs.grossAnnual.toLocaleString()} | Net: ${formatGBP2(result.netMonthly)}/mo | ${formatGBP2(result.netAnnual)}/yr`;

  return (
    <>
      <CalculatorActions calculatorName="UK Salary & Hourly Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-accent/10 border border-primary/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-accent/10 rounded-full blur-2xl" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg shadow-primary/20">
              <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-primary">Salary to Hourly Calculator</h2>
                {isLoading && (
                  <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                    syncing
                  </span>
                )}
              </div>
              <p className="text-sm text-secondary mt-0.5">Convert annual salary to hourly rate with tax calculations</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={inputs.grossAnnual > 0 ? inputs.grossAnnual.toString() : ""}
            onChange={(v) => handleFieldChange("grossAnnual", v)}
            onBlur={() => handleFieldBlur("grossAnnual")}
            error={getFieldErrorMsg("grossAnnual")}
            helper="Total annual salary before any deductions"
          />
          <SliderInput
            label="Hours per week"
            value={inputs.hoursPerWeek}
            onChange={(v) => update("hoursPerWeek", v)}
            onBlur={() => handleFieldBlur("hoursPerWeek")}
            error={getFieldErrorMsg("hoursPerWeek")}
            min={5}
            max={60}
            step={0.5}
            formatValue={(v) => `${v} hrs/week`}
            helper={getFieldErrorMsg("hoursPerWeek") || `${inputs.hoursPerWeek} hours/week = ${(inputs.hoursPerWeek * inputs.weeksPerYear).toFixed(0)} hours/year`}
          />
          <SliderInput
            label="Weeks worked per year"
            value={inputs.weeksPerYear}
            onChange={(v) => update("weeksPerYear", v)}
            onBlur={() => handleFieldBlur("weeksPerYear")}
            error={getFieldErrorMsg("weeksPerYear")}
            min={1}
            max={52}
            step={1}
            formatValue={(v) => `${v} weeks`}
          />
          <SelectField
            label="Country"
            value={inputs.country}
            onChange={(e) => update("country", e.target.value as Country)}
            options={COUNTRY_OPTIONS}
          />
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-primary">Include commute cost</span>
              <button
                onClick={() => update("includeCommute", !inputs.includeCommute)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
                  inputs.includeCommute ? "bg-primary" : "bg-primary/20"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                    inputs.includeCommute ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
            <p className="text-xs text-secondary">Subtract return commute from your real hourly rate</p>
          </div>
          {inputs.includeCommute && (
            <div className="flex flex-col gap-4 p-4 bg-surface border border-primary/20 rounded-card">
              <SliderInput
                label="Return commute cost"
                value={inputs.commuteCostPerDay}
                onChange={(v) => update("commuteCostPerDay", v)}
                min={0}
                max={20}
                step={0.50}
                formatValue={(v) => `£${v.toFixed(2)}/day`}
              />
              <p className="text-xs text-secondary">
                Annual commute: {formatGBP(Math.round(commuteCostAnnual))}/yr — reduces hourly net to {formatGBP2(hourlyNetAfterCommute)}/hr
              </p>
            </div>
          )}
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Real Hourly Rate"
              value={formatGBP2(inputs.includeCommute ? hourlyNetAfterCommute : hourlyNet)}
              sublabel={inputs.includeCommute ? "After commute costs" : "Net (after tax & NI)"}
              variant="primary"
            />
          </div>

          <ResultCard
            label="Gross Hourly Rate"
            value={formatGBP2(hourlyGross)}
            sublabel={`${formatGBP2(inputs.grossAnnual / 12)}/month gross`}
            variant="neutral"
          />

          <div className="rounded-2xl border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:bg-primary/5 transition-colors">
            <LazyTaxBreakdownChart
              data={{
                incomeTax: result.incomeTax,
                nationalInsurance: result.nationalInsurance,
                studentLoan: 0,
                pension: 0,
                netAnnual: result.netAnnual,
              }}
              grossAnnual={result.grossAnnual}
            />
          </div>

          <div className="rounded-2xl border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:bg-primary/5 transition-colors">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M9 7h6m-6 4h6m-6 4h4" />
                <rect x="3" y="3" width="18" height="18" rx="2" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Key Numbers</p>
            </div>
            {[
              { label: "Annual hours", value: Math.round(annualHours).toLocaleString() },
              { label: "Monthly take-home", value: `${formatGBP2(result.netMonthly)}/mo` },
              { label: "Effective tax rate", value: `${(result.effectiveRate * 100).toFixed(1)}%` },
              ...(inputs.includeCommute ? [{ label: "Commute cost/yr", value: `-${formatGBP(Math.round(commuteCostAnnual))}` }] : []),
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">{label}</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{value}</span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-primary/20 bg-surface p-5 hover:bg-primary/5 transition-colors">
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">
                UK Average Comparison
              </p>
            </div>
            <div className="w-full bg-primary/10 rounded-full h-2 mb-2">
              <div
                className="bg-primary h-2 rounded-full"
                style={{ width: `${Math.min(100, (inputs.grossAnnual / 55000) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between">
              <span className="text-xs text-secondary">UK avg: £38,400</span>
              <span className="text-xs font-semibold text-primary">
                {inputs.grossAnnual >= 38400 ? "+" : ""}{formatGBP(inputs.grossAnnual - 38400)}
              </span>
            </div>
          </div>
        </>
      }
    />
    </>
  );
}
