"use client";

import { useState, useEffect } from "react";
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
import { STUDENT_LOAN_THRESHOLDS, STUDENT_LOAN_REPAYMENT_RATE, POSTGRADUATE_LOAN_REPAYMENT_RATE, UK_INCOME_TAX_BANDS, SCOTTISH_TAX_BANDS, PREV_NI_BANDS, PREV_TAX_YEAR_INCOME_BANDS, PREV_SCOTTISH_TAX_BANDS } from "@/lib/uk-tax-data";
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

// Previous tax year (2025-26) income tax bands — imported from uk-tax-data.ts
const PREV_TAX_YEAR_BANDS = PREV_TAX_YEAR_INCOME_BANDS;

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

function computePrevYearBreakdown(grossAnnual: number, pensionAnnual: number, country: Country) {
  // PA taper uses gross income (pension doesn't reduce PA eligibility)
  const paTaperThreshold = UK_INCOME_TAX_BANDS.paTaperThreshold; // £100,000 for all UK nations
  let pa: number;

  if (country === 'scotland') {
    // Scotland 2025-26 PA is £12,570 (same as England — gov.uk/scottish-rate-income-tax confirmed)
    pa = grossAnnual > paTaperThreshold
      ? Math.max(0, PREV_SCOTTISH_TAX_BANDS.personalAllowance - Math.floor((grossAnnual - paTaperThreshold) / 2))
      : PREV_SCOTTISH_TAX_BANDS.personalAllowance;
  } else {
    // England, Wales, NI — 2025-26 PA is £12,570
    pa = grossAnnual > paTaperThreshold
      ? Math.max(0, PREV_TAX_YEAR_BANDS.personalAllowance - Math.floor((grossAnnual - paTaperThreshold) / 2))
      : PREV_TAX_YEAR_BANDS.personalAllowance;
  }

  const grossAfterPension = Math.max(0, grossAnnual - pensionAnnual);
  const taxableIncome = Math.max(0, grossAfterPension - pa);

  let tax = 0;

  if (country === 'scotland') {
    // Scotland 2025-26 bands
    const { starterRate, basicRate, intermediateRate, higherRate, advancedRate, topRate } = PREV_SCOTTISH_TAX_BANDS;
    let remaining = taxableIncome;
    // Starter rate: £0–£2,306 at 19%
    const starterBandWidth = starterRate.threshold;
    tax += Math.min(remaining, starterBandWidth) * starterRate.rate;
    remaining = Math.max(0, remaining - starterBandWidth);
    // Basic rate: £2,306–£14,673 at 20%
    const basicBandWidth = basicRate.threshold - starterRate.threshold;
    tax += Math.min(remaining, basicBandWidth) * basicRate.rate;
    remaining = Math.max(0, remaining - basicBandWidth);
    // Intermediate rate: £14,673–£26,205 at 21%
    const intBandWidth = intermediateRate.threshold - basicRate.threshold;
    tax += Math.min(remaining, intBandWidth) * intermediateRate.rate;
    remaining = Math.max(0, remaining - intBandWidth);
    // Higher rate: £26,205–£75,000 at 42%
    const higherBandWidth = higherRate.threshold - intermediateRate.threshold;
    tax += Math.min(remaining, higherBandWidth) * higherRate.rate;
    remaining = Math.max(0, remaining - higherBandWidth);
    // Advanced rate: £75,000–£125,570 at 45%
    const advBandWidth = advancedRate.threshold - higherRate.threshold;
    tax += Math.min(remaining, advBandWidth) * advancedRate.rate;
    remaining = Math.max(0, remaining - advBandWidth);
    // Top rate: above £125,570 at 47%
    tax += remaining * topRate.rate;
  } else {
    // England, Wales, NI — 2025-26 bands
    const { basicRate, higherRate, additionalRate } = PREV_TAX_YEAR_BANDS;
    let remaining = taxableIncome;
    const basicBandWidth = basicRate.threshold - PREV_TAX_YEAR_BANDS.personalAllowance;
    tax += Math.min(remaining, basicBandWidth) * basicRate.rate;
    remaining = Math.max(0, remaining - basicBandWidth);
    const higherBandWidth = higherRate.threshold - basicRate.threshold;
    tax += Math.min(remaining, higherBandWidth) * higherRate.rate;
    remaining = Math.max(0, remaining - higherBandWidth);
    tax += remaining * additionalRate.rate;
  }

  // NI uses same bands across all UK nations (PREV_NI_BANDS = 2025-26)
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

export function UkTakeHomePayCalculator() {
  const [inputs, setInputs] = useState(INITIAL);
  const [savedLabel, setSavedLabel] = useState<string | null>(null);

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

  const update = <K extends keyof typeof INITIAL>(
    key: K,
    value: (typeof INITIAL)[K]
  ) => setInputs((prev) => ({ ...prev, [key]: value }));

  const result = computeFullUkTaxBreakdown({
    grossAnnual: inputs.grossAnnual,
    country: inputs.country,
    studentLoanPlan: inputs.studentLoanPlan,
    pensionContributionAnnual: inputs.pensionContributionAnnual,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const prevYearResult = computePrevYearBreakdown(inputs.grossAnnual, inputs.pensionContributionAnnual, inputs.country);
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
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-success)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-success)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-success)]/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-success)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
          </svg>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">UK Tax</p>
          </div>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Take-Home Pay Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">See exactly what hits your bank account after tax, NI, and student loans</p>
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
        <div className="bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-4">
          <p className="text-xs text-[var(--color-text-primary)] font-medium mb-1">Student loan repayment rate</p>
          <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
            Repaying {((inputs.studentLoanPlan === 'postgraduate' ? POSTGRADUATE_LOAN_REPAYMENT_RATE : STUDENT_LOAN_REPAYMENT_RATE) * 100).toFixed(0)}% of income above £
            {STUDENT_LOAN_THRESHOLDS[inputs.studentLoanPlan as keyof typeof STUDENT_LOAN_THRESHOLDS].toLocaleString()}
            /yr. Written off after 30 years (Plan 2) or when income drops.
          </p>
        </div>
      )}

      {/* Anniversary Mode Toggle */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span className="text-sm font-medium text-[var(--color-text-primary)]">Anniversary Mode</span>
          </div>
          <button type="button"
            onClick={() => update("showAnniversaryMode", !inputs.showAnniversaryMode)}
            className={`w-12 h-6 rounded-full transition-colors ${inputs.showAnniversaryMode ? "bg-[var(--color-primary)]" : "bg-[var(--color-primary)]/20"}`}
          >
            <div className={`w-5 h-5 rounded-full bg-white transition-transform ${inputs.showAnniversaryMode ? "translate-x-6" : "translate-x-0.5"}`} />
          </button>
        </div>

        {inputs.showAnniversaryMode && (
          <div className="flex flex-col gap-4">
            <p className="text-xs text-[var(--color-text-secondary)]">
              Compare your take-home pay between 2026-27 and 2025-26 tax years.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-4">
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">2025-26</p>
                <p className="font-serif text-xl text-[var(--color-text-primary)]">{formatGBP2(prevYearResultWithDiff.netMonthly)}</p>
                <p className="text-xs text-[var(--color-text-secondary)] mt-1">/month</p>
                <div className="mt-3 pt-3 border-t border-[var(--color-primary)]/10">
                  <p className="text-xs text-[var(--color-text-secondary)]">Income tax: {formatGBP(Math.round(prevYearResultWithDiff.incomeTax))}</p>
                  <p className="text-xs text-[var(--color-text-secondary)]">NI: {formatGBP(Math.round(prevYearResultWithDiff.nationalInsurance))}</p>
                </div>
              </div>
              <div className={`rounded-card border p-4 ${prevYearResultWithDiff.netDifference > 0 ? "border-[var(--color-error)] bg-[var(--color-error)]/5" : prevYearResultWithDiff.netDifference < 0 ? "border-[var(--color-success)]/40 bg-[var(--color-success)]/10" : "border-[var(--color-primary)]/20 bg-[var(--color-surface)]"}`}>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">2026-27</p>
                <p className="font-serif text-xl text-[var(--color-text-primary)]">{formatGBP2(result.netMonthly)}</p>
                <p className="text-xs text-[var(--color-text-secondary)] mt-1">/month</p>
                <div className="mt-3 pt-3 border-t border-[var(--color-primary)]/10">
                  <p className="text-xs text-[var(--color-text-secondary)]">Income tax: {formatGBP(Math.round(result.incomeTax))}</p>
                  <p className="text-xs text-[var(--color-text-secondary)]">NI: {formatGBP(Math.round(result.nationalInsurance))}</p>
                </div>
              </div>
            </div>

            {prevYearResultWithDiff.netDifference !== 0 && (
              <div className={`rounded-card p-3 ${prevYearResultWithDiff.netDifference > 0 ? "bg-[var(--color-error)]/5 border border-[var(--color-error)]/30" : "bg-[var(--color-success)]/10 border border-[var(--color-success)]/40"}`}>
                <p className={`text-xs font-medium ${prevYearResultWithDiff.netDifference > 0 ? 'text-[var(--color-error)]' : 'text-[var(--color-success)]'}`}>
                  {prevYearResultWithDiff.netDifference > 0
                    ? `You take home ${formatGBP(Math.round(Math.abs(prevYearResultWithDiff.netDifference)))} LESS per year in 2026-27`
                    : `You take home ${formatGBP(Math.round(Math.abs(prevYearResultWithDiff.netDifference)))} MORE per year in 2026-27`
                  }
                </p>
              </div>
            )}

            <div className="bg-[var(--color-primary)]/5 rounded-card p-3">
              <p className="text-xs text-[var(--color-text-primary)] font-medium mb-1">Why the difference?</p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                The personal allowance has been frozen at £{UK_INCOME_TAX_BANDS.personalAllowance.toLocaleString()} since 2021-22. In previous years it would have increased with inflation. This &quot;fiscal drag&quot; means more income is taxed at higher rates.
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
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 hover:border-[var(--color-primary)]/30 transition-colors">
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
        <button type="button"
          onClick={() => exportCSV(inputs, result)}
          className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[var(--color-primary)]/20 bg-[var(--color-surface)] text-xs font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-primary)]/10 hover:scale-105 active:scale-95 transition-all"
        >
          Export CSV
        </button>
        <button type="button"
          onClick={saveScenario}
          className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[var(--color-primary)]/20 bg-[var(--color-surface)] text-xs font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-primary)]/10 hover:scale-105 active:scale-95 transition-all"
        >
          {savedLabel ? "Update Scenario" : "Save Scenario"}
        </button>
      </div>
      {savedLabel && (
        <p className="text-xs text-[var(--color-success)] bg-[var(--color-success)]/10 border border-[var(--color-success)]/40 rounded px-3 py-2">
          Saved: {savedLabel}
        </p>
      )}

      <ResultCard
        label="Monthly Take-Home"
        value={formatGBP2(result.netMonthly)}
        sublabel={`From £${(result.grossAnnual / 12).toFixed(0)}/month gross`}
        variant="primary"
      />

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:scale-[1.01] hover:shadow-md transition-all duration-200">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Annual Breakdown
        </p>
        {annualBreakdownRows.map((row) => (
          <div
            key={row.label}
            className={`flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded ${row.isHighlight ? "border-t border-[var(--color-primary)]/10 pt-3" : ""}`}
          >
            <span className={`text-sm ${row.isHighlight ? "font-semibold text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]"}`}>{row.label}</span>
            <span className={`text-sm font-semibold tabular-nums ${row.isHighlight ? "text-[var(--color-error)]" : row.isPension ? "text-[var(--color-success)]" : "text-[var(--color-text-primary)]"}`}>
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

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 text-center hover:scale-[1.01] hover:shadow-md transition-all duration-200">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
          Effective Tax Rate
        </p>
        <div className="relative w-20 h-20 mx-auto mb-2">
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3" className="text-[var(--color-text-primary)]/10" />
            <circle
              cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3"
              strokeDasharray={`${Math.min(result.effectiveRate * 100 * 0.97, 97)} 100`}
              className="text-[var(--color-text-primary)] transition-all duration-500 ease-out"
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-serif text-lg text-[var(--color-text-primary)] font-bold">
            {(result.effectiveRate * 100).toFixed(0)}%
          </span>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)]">
          {result.effectiveRate < 0.2
            ? "Low effective rate — income below higher rate threshold"
            : result.effectiveRate < 0.3
            ? "Moderate rate — basic rate payer"
            : "Higher rate payer — consider pension/sacrifice options"}
        </p>
      </div>

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-2 hover:scale-[1.01] hover:shadow-md transition-all duration-200">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Tax-Free Allowances
        </p>
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Personal Allowance</span>
          <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">
            {formatGBP(result.personalAllowance)}/yr
          </span>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          Tapered if income exceeds {formatGBP(UK_INCOME_TAX_BANDS.paTaperThreshold)} (£1 per £2 over).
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
