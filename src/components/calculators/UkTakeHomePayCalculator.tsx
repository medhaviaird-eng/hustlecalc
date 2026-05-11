"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { LazyTaxBreakdownChart } from "@/components/lazy-components";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import {
  computeFullUkTaxBreakdown,
  formatGBP,
  formatGBP2,
  getMarginalRate,
  type Country,
  type StudentLoanPlan,
  type UkTaxInput,
} from "@/lib/uk-tax-engine";
import { STUDENT_LOAN_THRESHOLDS, STUDENT_LOAN_REPAYMENT_RATE } from "@/lib/uk-tax-data";
import { validateCurrency } from "@/lib/validation";

const MAX_GROSS_ANNUAL = 10_000_000;

const STORAGE_KEY = "uk-take-home-pay-scenario";

const COUNTRY_OPTIONS = [
  { value: "england", label: "England" },
  { value: "wales", label: "Wales" },
  { value: "scotland", label: "Scotland" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

const STUDENT_LOAN_OPTIONS = [
  { value: "none", label: "No student loan" },
  { value: "plan2", label: "Plan 2 (post-2012 England & EU)" },
  { value: "plan1", label: "Plan 1 (pre-2012 England, NI, Scotland, EU)" },
  { value: "plan4", label: "Plan 4 (Scotland)" },
  { value: "postgraduate", label: "Postgraduate loan" },
];

const INITIAL = {
  grossAnnual: 35000,
  country: "england" as Country,
  studentLoanPlan: "none" as StudentLoanPlan,
  pensionContributionAnnual: 0,
  showAnniversaryMode: false,
};

// 2023-24 tax year data for comparison
const PREV_TAX_YEAR_BANDS = {
  personalAllowance: 12570,
  basicRate: { threshold: 37700, rate: 0.20 },
  higherRate: { threshold: 125140, rate: 0.40 },
  additionalRate: { threshold: Infinity, rate: 0.45 },
};

const PREV_NI_BANDS = {
  primaryThreshold: 12570,
  upperEarningsLimit: 50270,
  rate: 0.08,
  upperRate: 0.02,
};

function sanitizeFilename(name: string): string {
  return name.replace(/[\/\\..]/g, "-").replace(/[^a-zA-Z0-9_\-. ]/g, "");
}

function exportCSV(inputs: typeof INITIAL, result: ReturnType<typeof computeFullUkTaxBreakdown>) {
  const lines: string[] = [
    "UK Take-Home Pay Tax Breakdown",
    `Generated,${new Date().toISOString()}`,
    "",
    "Input",
    `Gross Annual Salary,£${inputs.grossAnnual}`,
    `Country,${inputs.country}`,
    `Student Loan Plan,${inputs.studentLoanPlan}`,
    `Pension Contribution (Annual),£${inputs.pensionContributionAnnual}`,
    "",
    "Results",
    `Monthly Take-Home,£${result.netMonthly.toFixed(2)}`,
    `Weekly Take-Home,£${result.netWeekly.toFixed(2)}`,
    `Annual Take-Home,£${result.netAnnual.toFixed(2)}`,
    "",
    "Tax Breakdown",
    `Income Tax (Annual),£${result.incomeTax}`,
    `National Insurance (Annual),£${result.nationalInsurance}`,
    `Student Loan Repayment (Annual),£${result.studentLoanRepayment}`,
    `Total Deductions (Annual),£${result.totalTax}`,
    "",
    "Allowances",
    `Personal Allowance,£${result.personalAllowance}`,
    `Effective Tax Rate,${(result.effectiveRate * 100).toFixed(2)}%`,
    `Take-Home Percentage,${(result.takeHomePercent * 100).toFixed(2)}%`,
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const safeGross = sanitizeFilename(String(inputs.grossAnnual));
  a.download = `uk-tax-breakdown-${safeGross}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function validateStoredInputs(raw: unknown): typeof INITIAL {
  if (typeof raw !== "object" || raw === null) return INITIAL;
  const obj = raw as Record<string, unknown>;

  const validCountries: Country[] = ["england", "scotland", "northern_ireland"];
  const validLoanPlans: StudentLoanPlan[] = ["none", "plan2", "plan1", "plan4", "postgraduate"];

  const MAX_GROSS_ANNUAL = 10_000_000;
  const MAX_PENSION_CONTRIBUTION = 1_000_000;

  return {
    grossAnnual:
      typeof obj.grossAnnual === "number" && obj.grossAnnual >= 0
        ? Math.min(obj.grossAnnual, MAX_GROSS_ANNUAL)
        : INITIAL.grossAnnual,
    country: validCountries.includes(obj.country as Country) ? (obj.country as Country) : INITIAL.country,
    studentLoanPlan: validLoanPlans.includes(obj.studentLoanPlan as StudentLoanPlan) ? (obj.studentLoanPlan as StudentLoanPlan) : INITIAL.studentLoanPlan,
    pensionContributionAnnual:
      typeof obj.pensionContributionAnnual === "number" && obj.pensionContributionAnnual >= 0
        ? Math.min(obj.pensionContributionAnnual, MAX_PENSION_CONTRIBUTION)
        : INITIAL.pensionContributionAnnual,
    showAnniversaryMode: typeof obj.showAnniversaryMode === "boolean" ? obj.showAnniversaryMode : false,
  };
}

function computePrevYearBreakdown(grossAnnual: number, pensionAnnual: number) {
  const grossAfterPension = Math.max(0, grossAnnual - pensionAnnual);

  let pa = PREV_TAX_YEAR_BANDS.personalAllowance;
  if (grossAfterPension > 100000) {
    const excess = grossAfterPension - 100000;
    const reduction = Math.floor(excess / 2);
    pa = Math.max(0, pa - reduction);
  }

  const taxableIncome = Math.max(0, grossAfterPension - pa);
  let tax = 0;
  let remaining = taxableIncome;
  const basicRateBand = Math.min(remaining, PREV_TAX_YEAR_BANDS.basicRate.threshold);
  tax += basicRateBand * PREV_TAX_YEAR_BANDS.basicRate.rate;
  remaining = Math.max(0, remaining - PREV_TAX_YEAR_BANDS.basicRate.threshold);
  const higherRateBandWidth = PREV_TAX_YEAR_BANDS.higherRate.threshold - PREV_TAX_YEAR_BANDS.basicRate.threshold;
  const higherRateBand = Math.min(remaining, higherRateBandWidth);
  tax += higherRateBand * PREV_TAX_YEAR_BANDS.higherRate.rate;
  remaining = Math.max(0, remaining - higherRateBandWidth);
  tax += remaining * PREV_TAX_YEAR_BANDS.additionalRate.rate;

  const niableIncome = Math.max(0, grossAfterPension - PREV_NI_BANDS.primaryThreshold);
  let ni = 0;
  if (niableIncome > 0) {
    const lowerBand = Math.min(niableIncome, PREV_NI_BANDS.upperEarningsLimit - PREV_NI_BANDS.primaryThreshold);
    const upperBand = Math.max(0, niableIncome - (PREV_NI_BANDS.upperEarningsLimit - PREV_NI_BANDS.primaryThreshold));
    ni = lowerBand * PREV_NI_BANDS.rate + upperBand * PREV_NI_BANDS.upperRate;
  }

  const totalTax = tax + ni;
  const netAnnual = grossAnnual - totalTax;

  return {
    incomeTax: tax,
    nationalInsurance: ni,
    totalTax,
    netAnnual,
    netMonthly: netAnnual / 12,
    netWeekly: netAnnual / 52,
    personalAllowance: pa,
    totalTaxDifference: 0,
  };
}

type UkTaxApiResult = ReturnType<typeof computeFullUkTaxBreakdown>;

export function UkTakeHomePayCalculator() {
  const [inputs, setInputs] = useState(INITIAL);
  const [savedLabel, setSavedLabel] = useState<string | null>(null);
  const [apiResult, setApiResult] = useState<UkTaxApiResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const validated = validateStoredInputs(parsed?.inputs);
        setInputs(validated);
        setSavedLabel(typeof parsed?.label === "string" ? parsed.label : null);
      }
    } catch {
      // Corrupt localStorage data — ignore and use defaults
    }
  }, []);

  // Wire to backend API with client-side fallback
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    const payload = {
      grossAnnual: inputs.grossAnnual,
      country: inputs.country,
      studentLoanPlan: inputs.studentLoanPlan,
      pensionContributionAnnual: inputs.pensionContributionAnnual,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    };

    // Use client-side computation for instant feedback, then update with API result
    const clientResult = computeFullUkTaxBreakdown(payload);
    setApiResult(clientResult);

    // Call API in background for rate limiting / server-side validation
    fetch("/api/uk-tax", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error("API error");
        return res.json();
      })
      .then((data) => {
        if (data.result) {
          setApiResult(data.result);
        }
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        // Silently fall back to client result
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [inputs.grossAnnual, inputs.country, inputs.studentLoanPlan, inputs.pensionContributionAnnual]);

  const update = <K extends keyof typeof INITIAL>(
    key: K,
    value: (typeof INITIAL)[K]
  ) => setInputs((prev) => ({ ...prev, [key]: value }));

  const result = apiResult ?? computeFullUkTaxBreakdown({
    grossAnnual: inputs.grossAnnual,
    country: inputs.country,
    studentLoanPlan: inputs.studentLoanPlan,
    pensionContributionAnnual: inputs.pensionContributionAnnual,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const prevYearResult = computePrevYearBreakdown(inputs.grossAnnual, inputs.pensionContributionAnnual);
  const prevYearResultWithDiff = {
    ...prevYearResult,
    totalTaxDifference: result.totalTax - prevYearResult.totalTax,
    netDifference: result.netAnnual - prevYearResult.netAnnual,
  };

  function saveScenario() {
    const label = `Scenario ${new Date().toLocaleDateString()} £${inputs.grossAnnual.toLocaleString()}`;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ inputs, label })); } catch { /* storage full */ }
    setSavedLabel(label);
  }

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-emerald-500/10 border border-primary/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-emerald-500/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-emerald-600 flex items-center justify-center shadow-lg shadow-primary/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
          </svg>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="text-xs uppercase tracking-widest text-secondary mb-1">UK Tax</p>
            {isLoading && (
              <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                syncing
              </span>
            )}
          </div>
          <h2 className="font-serif text-2xl text-primary mb-1">Take-Home Pay Calculator</h2>
          <p className="text-sm text-secondary leading-relaxed">See exactly what hits your bank account after tax, NI, and student loans</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <>
      <InputField
        label="Gross annual salary"
        prefix="£"
        value={inputs.grossAnnual > 0 ? inputs.grossAnnual.toString() : ""}
        onChange={(v) => {
          const raw = v.replace(/[^0-9]/g, "");
          update("grossAnnual", validateCurrency(Number(raw) || 0, MAX_GROSS_ANNUAL));
        }}
        helper="Your total annual salary before any deductions"
      />

      <SelectField
        label="Country"
        value={inputs.country}
        onChange={(e) => {
          const validCountries: Country[] = ["england", "wales", "scotland", "northern_ireland"];
          const val = e.target.value as Country;
          update("country", validCountries.includes(val) ? val : INITIAL.country);
        }}
        options={COUNTRY_OPTIONS}
      />

      <SelectField
        label="Student loan plan"
        value={inputs.studentLoanPlan}
        onChange={(e) => {
          const validLoanPlans: StudentLoanPlan[] = ["none", "plan2", "plan1", "plan4", "postgraduate"];
          const val = e.target.value as StudentLoanPlan;
          update("studentLoanPlan", validLoanPlans.includes(val) ? val : INITIAL.studentLoanPlan);
        }}
        options={STUDENT_LOAN_OPTIONS}
      />

      <SliderInput
        label="Pension contribution (annual)"
        value={inputs.pensionContributionAnnual}
        onChange={(v) => update("pensionContributionAnnual", v)}
        min={0}
        max={60000}
        step={500}
        formatValue={(v) => `£${v.toLocaleString()}`}
        helper={
          inputs.pensionContributionAnnual > 0
            ? `Relief at source: ${(getMarginalRate(inputs.grossAnnual, inputs.country) * 100).toFixed(0)}% marginal rate saves £${Math.round(inputs.pensionContributionAnnual * getMarginalRate(inputs.grossAnnual, inputs.country)).toLocaleString()}/yr`
            : "Relief at source: pension provider claims basic rate relief for you"
        }
      />

      {inputs.studentLoanPlan !== "none" && (
        <div className="bg-primary/5 border border-primary/20 rounded-card p-4">
          <p className="text-xs text-primary font-medium mb-1">Student loan repayment rate</p>
          <p className="text-xs text-secondary leading-relaxed">
            Repaying {(STUDENT_LOAN_REPAYMENT_RATE * 100).toFixed(0)}% of income above £
            {STUDENT_LOAN_THRESHOLDS[inputs.studentLoanPlan as keyof typeof STUDENT_LOAN_THRESHOLDS].toLocaleString()}
            /yr. Written off after 30 years (Plan 2) or when income drops.
          </p>
        </div>
      )}

      {/* Anniversary Mode Toggle */}
      <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span className="text-sm font-medium text-primary">Anniversary Mode</span>
          </div>
          <button
            onClick={() => update("showAnniversaryMode", !inputs.showAnniversaryMode)}
            className={`w-12 h-6 rounded-full transition-colors ${inputs.showAnniversaryMode ? "bg-primary" : "bg-primary/20"}`}
          >
            <div className={`w-5 h-5 rounded-full bg-white transition-transform ${inputs.showAnniversaryMode ? "translate-x-6" : "translate-x-0.5"}`} />
          </button>
        </div>

        {inputs.showAnniversaryMode && (
          <div className="flex flex-col gap-4">
            <p className="text-xs text-secondary">
              Compare your take-home pay between 2024-25 and 2023-24 tax years.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-card border border-primary/20 bg-surface p-4">
                <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">2023-24</p>
                <p className="font-serif text-xl text-primary">{formatGBP2(prevYearResultWithDiff.netMonthly)}</p>
                <p className="text-xs text-secondary mt-1">/month</p>
                <div className="mt-3 pt-3 border-t border-primary/10">
                  <p className="text-xs text-secondary">Income tax: {formatGBP(Math.round(prevYearResultWithDiff.incomeTax))}</p>
                  <p className="text-xs text-secondary">NI: {formatGBP(Math.round(prevYearResultWithDiff.nationalInsurance))}</p>
                </div>
              </div>
              <div className={`rounded-card border p-4 ${prevYearResultWithDiff.netDifference > 0 ? "border-error bg-error/5" : prevYearResultWithDiff.netDifference < 0 ? "border-green-400 bg-green-50" : "border-primary/20 bg-surface"}`}>
                <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">2024-25</p>
                <p className="font-serif text-xl text-primary">{formatGBP2(result.netMonthly)}</p>
                <p className="text-xs text-secondary mt-1">/month</p>
                <div className="mt-3 pt-3 border-t border-primary/10">
                  <p className="text-xs text-secondary">Income tax: {formatGBP(Math.round(result.incomeTax))}</p>
                  <p className="text-xs text-secondary">NI: {formatGBP(Math.round(result.nationalInsurance))}</p>
                </div>
              </div>
            </div>

            {prevYearResultWithDiff.netDifference !== 0 && (
              <div className={`rounded-card p-3 ${prevYearResultWithDiff.netDifference > 0 ? "bg-error/5 border border-error/30" : "bg-green-50 border border-green-400/40"}`}>
                <p className="text-xs font-medium" style={{ color: prevYearResultWithDiff.netDifference > 0 ? "var(--color-error)" : "#16a34a" }}>
                  {prevYearResultWithDiff.netDifference > 0
                    ? `You take home ${formatGBP(Math.round(Math.abs(prevYearResultWithDiff.netDifference)))} LESS per year in 2024-25`
                    : `You take home ${formatGBP(Math.round(Math.abs(prevYearResultWithDiff.netDifference)))} MORE per year in 2024-25`
                  }
                </p>
              </div>
            )}

            <div className="bg-primary/5 rounded-card p-3">
              <p className="text-xs text-primary font-medium mb-1">Why the difference?</p>
              <p className="text-xs text-secondary">
                The personal allowance has been frozen at £12,570 since 2021-22. In previous years it would have increased with inflation. This &quot;fiscal drag&quot; means more income is taxed at higher rates.
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );

  const annualBreakdownRows: { label: string; value: string; isHighlight?: boolean; isPension?: boolean }[] = [
    { label: "Income tax", value: `-${formatGBP(result.incomeTax)}` },
    { label: "National Insurance", value: `-${formatGBP(result.nationalInsurance)}` },
    ...(result.studentLoanRepayment > 0 ? [{ label: "Student loan", value: `-${formatGBP(result.studentLoanRepayment)}` }] : []),
    ...(inputs.pensionContributionAnnual > 0 ? [{ label: "Pension (gross)", value: `+£${inputs.pensionContributionAnnual.toLocaleString()}`, isPension: true }] : []),
    { label: "Total deductions", value: formatGBP(result.totalTax), isHighlight: true },
  ];

  const right = (
    <>
      {/* Tax breakdown chart */}
      <div className="rounded-card border border-primary/20 bg-surface p-5 hover:border-primary/30 transition-colors">
        <LazyTaxBreakdownChart
          data={{
            incomeTax: result.incomeTax,
            nationalInsurance: result.nationalInsurance,
            studentLoan: result.studentLoanRepayment,
            pension: inputs.pensionContributionAnnual,
            netAnnual: result.netAnnual,
          }}
          grossAnnual={result.grossAnnual}
        />
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => exportCSV(inputs, result)}
          className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-primary/20 bg-surface text-xs font-medium text-primary hover:bg-primary/10 hover:scale-105 active:scale-95 transition-all"
        >
          Export CSV
        </button>
        <button
          onClick={saveScenario}
          className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-primary/20 bg-surface text-xs font-medium text-primary hover:bg-primary/10 hover:scale-105 active:scale-95 transition-all"
        >
          {savedLabel ? "Update Scenario" : "Save Scenario"}
        </button>
      </div>
      {savedLabel && (
        <p className="text-xs text-green-700 bg-green-50 border border-green-200 rounded px-3 py-2">
          Saved: {savedLabel}
        </p>
      )}

      <ResultCard
        label="Monthly Take-Home"
        value={formatGBP2(result.netMonthly)}
        sublabel={`From £${(result.grossAnnual / 12).toFixed(0)}/month gross`}
        variant="primary"
      />

      <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:scale-[1.01] hover:shadow-md transition-all duration-200">
        <p className="text-xs uppercase tracking-wider text-primary font-medium">
          Annual Breakdown
        </p>
        {annualBreakdownRows.map((row) => (
          <div
            key={row.label}
            className={`flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded ${row.isHighlight ? "border-t border-primary/10 pt-3" : ""}`}
          >
            <span className={`text-sm ${row.isHighlight ? "font-semibold text-primary" : "text-secondary"}`}>{row.label}</span>
            <span className={`text-sm font-semibold tabular-nums ${row.isHighlight ? "text-red-600" : row.isPension ? "text-green-700" : "text-primary"}`}>
              {row.value}
            </span>
          </div>
        ))}
      </div>

      <ResultCard
        label="Weekly Take-Home"
        value={formatGBP2(result.netWeekly)}
        sublabel={`${(result.takeHomePercent * 100).toFixed(1)}% of gross`}
        variant="neutral"
      />

      <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 text-center hover:scale-[1.01] hover:shadow-md transition-all duration-200">
        <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">
          Effective Tax Rate
        </p>
        <div className="relative w-20 h-20 mx-auto mb-2">
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3" className="text-primary/10" />
            <circle
              cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3"
              strokeDasharray={`${Math.min(result.effectiveRate * 100 * 0.97, 97)} 100`}
              className="text-primary transition-all duration-500 ease-out"
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-serif text-lg text-primary font-bold">
            {(result.effectiveRate * 100).toFixed(0)}%
          </span>
        </div>
        <p className="text-xs text-secondary">
          {result.effectiveRate < 0.2
            ? "Low effective rate — income below higher rate threshold"
            : result.effectiveRate < 0.3
            ? "Moderate rate — basic rate payer"
            : "Higher rate payer — consider pension/sacrifice options"}
        </p>
      </div>

      <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-2 hover:scale-[1.01] hover:shadow-md transition-all duration-200">
        <p className="text-xs uppercase tracking-wider text-primary font-medium">
          Tax-Free Allowances
        </p>
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-secondary">Personal Allowance</span>
          <span className="text-sm font-semibold text-green-700 tabular-nums">
            {formatGBP(result.personalAllowance)}/yr
          </span>
        </div>
        <p className="text-xs text-secondary leading-relaxed">
          Tapered if income exceeds £100,000 (£1 per £2 over).
        </p>
      </div>
    </>
  );

  const resultsSummary = `Gross: £${inputs.grossAnnual.toLocaleString()} | Net: ${formatGBP2(result.netMonthly)}/mo | Tax: ${formatGBP2(result.totalTax)}/yr`;

  return (
    <>
      <CalculatorActions calculatorName="UK Take-Home Pay Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
