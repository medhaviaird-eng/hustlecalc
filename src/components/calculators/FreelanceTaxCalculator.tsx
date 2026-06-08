"use client";

import { useState, useCallback } from "react";
import { Card } from "@/components/ui/Card";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";
import { validateCurrency, validatePositiveNumber, clampNumber } from "@/lib/validation";

interface FreelanceTaxState {
  grossIncome: number;
  expenses: number;
  homeOfficeEnabled: boolean;
  homeOfficeSqFt: number;
  filingStatus: "single" | "married_jointly" | "head_of_household";
  stateRate: number;
}

const INITIAL: FreelanceTaxState = {
  grossIncome: 60000,
  expenses: 5000,
  homeOfficeEnabled: false,
  homeOfficeSqFt: 200,
  filingStatus: "single",
  stateRate: 5,
};

const FILING_STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married_jointly", label: "Married Filing Jointly" },
  { value: "head_of_household", label: "Head of Household" },
];

const SS_WAGE_BASE = 168600;
const SS_RATE = 0.124;
const MEDICARE_RATE = 0.029;

// 2024 federal tax brackets
type TaxBracket = { threshold: number; rate: number; taxOnBase: number };

const TAX_BRACKETS: Record<string, TaxBracket[]> = {
  single: [
    { threshold: 11600, rate: 0.10, taxOnBase: 0 },
    { threshold: 47150, rate: 0.12, taxOnBase: 1160 },
    { threshold: 100525, rate: 0.22, taxOnBase: 5426 },
    { threshold: 191950, rate: 0.24, taxOnBase: 17208.5 },
    { threshold: 243725, rate: 0.32, taxOnBase: 39110.5 },
    { threshold: 609350, rate: 0.35, taxOnBase: 55678.5 },
    { threshold: Infinity, rate: 0.37, taxOnBase: 183647.25 },
  ],
  married_jointly: [
    { threshold: 23200, rate: 0.10, taxOnBase: 0 },
    { threshold: 94300, rate: 0.12, taxOnBase: 2320 },
    { threshold: 201050, rate: 0.22, taxOnBase: 10852 },
    { threshold: 383900, rate: 0.24, taxOnBase: 34417 },
    { threshold: 487450, rate: 0.32, taxOnBase: 78221 },
    { threshold: 731200, rate: 0.35, taxOnBase: 111383 },
    { threshold: Infinity, rate: 0.37, taxOnBase: 196951.5 },
  ],
  head_of_household: [
    { threshold: 16550, rate: 0.10, taxOnBase: 0 },
    { threshold: 63100, rate: 0.12, taxOnBase: 1655 },
    { threshold: 100500, rate: 0.22, taxOnBase: 7241 },
    { threshold: 191950, rate: 0.24, taxOnBase: 15389 },
    { threshold: 243700, rate: 0.32, taxOnBase: 37317 },
    { threshold: 609350, rate: 0.35, taxOnBase: 56037 },
    { threshold: Infinity, rate: 0.37, taxOnBase: 185057.5 },
  ],
};

function computeFederalTax(taxableIncome: number, filingStatus: string): number {
  // Guard against non-finite values
  if (!Number.isFinite(taxableIncome) || taxableIncome <= 0) return 0;
  const brackets = TAX_BRACKETS[filingStatus] ?? TAX_BRACKETS.single;
  let tax = 0;
  let prevThreshold = 0;
  for (const bracket of brackets) {
    if (taxableIncome <= bracket.threshold) {
      tax = bracket.taxOnBase + (taxableIncome - prevThreshold) * bracket.rate;
      break;
    }
    prevThreshold = bracket.threshold;
  }
  return tax;
}

function getEffectiveColor(rate: number): string {
  if (rate < 0.25) return "var(--color-safe)";
  if (rate < 0.35) return "var(--color-stretch)";
  return "var(--color-error)";
}

export function FreelanceTaxCalculator() {
  const [inputs, setInputs] = useState<FreelanceTaxState>(INITIAL);

  const update = (key: keyof FreelanceTaxState, value: FreelanceTaxState[keyof FreelanceTaxState]) => {
    setInputs((prev) => {
      switch (key) {
        case "grossIncome":
        case "expenses":
          // Validate currency inputs: non-negative, finite
          return { ...prev, [key]: validateCurrency(value as number, 10_000_000) };
        case "homeOfficeSqFt": {
          // Validate square footage: positive integer, capped at 1000
          const sqFt = validatePositiveNumber(value as number, 1000);
          return { ...prev, [key]: Math.max(1, Math.round(sqFt)) };
        }
        case "stateRate":
          // Validate state rate: 0-20%
          return { ...prev, [key]: clampNumber(value as number, 0, 20) };
        case "filingStatus":
        case "homeOfficeEnabled":
          return { ...prev, [key]: value };
        default:
          return prev;
      }
    });
  };

  const {
    grossIncome,
    expenses,
    homeOfficeEnabled,
    homeOfficeSqFt,
    filingStatus,
    stateRate,
  } = inputs;

  const homeOfficeDeduction = homeOfficeEnabled ? Math.min(homeOfficeSqFt, 300) * 5 : 0;
  const netIncome = Math.max(0, grossIncome - expenses - homeOfficeDeduction);

  const seTaxSS = Math.min(netIncome, SS_WAGE_BASE) * SS_RATE;
  const seTaxMedicare = netIncome * MEDICARE_RATE;
  const seTaxTotal = seTaxSS + seTaxMedicare;

  const deductibleSETax = seTaxTotal * 0.5;
  const taxableIncome = Math.max(0, netIncome - deductibleSETax);

  const federalTax = computeFederalTax(taxableIncome, filingStatus);
  const stateTax = taxableIncome * (stateRate / 100);
  const totalTax = federalTax + stateTax + seTaxTotal;
  const netAfterTax = grossIncome - totalTax;
  const quarterlyPayment = totalTax / 4;
  // Guard against division by zero and invalid values
  const effectiveRate = (grossIncome > 0 && Number.isFinite(grossIncome)) ? totalTax / grossIncome : 0;

  const shareUrl = buildShareUrl("/tools/freelance-tax-calculator", {
    grossIncome: inputs.grossIncome,
    expenses: inputs.expenses,
    homeOfficeEnabled: inputs.homeOfficeEnabled,
    homeOfficeSqFt: inputs.homeOfficeSqFt,
    filingStatus: inputs.filingStatus,
    stateRate: inputs.stateRate,
  });

  const handleCopyShare = useCallback(async () => {
    const text =
      `Freelance tax estimate: ${formatCurrency(grossIncome)} gross → ` +
      `${formatCurrency(netAfterTax)} after ${formatCurrency(totalTax)} in taxes ` +
      `(${formatPercent(effectiveRate)} effective rate). Quarterly: ${formatCurrency(quarterlyPayment)}. — via GrindStack`;
    await copyToClipboard(text);
  }, [grossIncome, netAfterTax, totalTax, effectiveRate, quarterlyPayment]);

  // ── Render ───────────────────────────────────────────────────────────────────

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-purple)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-purple)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-purple)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M20 14.66V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5.34" />
            <polygon points="18 2 22 6 12 16 8 16 8 12 18 2" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Income</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Freelance Tax Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Estimate your quarterly taxes and take-home as a freelancer</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <Card className="space-y-6">
      <InputField
        label="Gross annual income"
        prefix="$"
        value={inputs.grossIncome > 0 ? inputs.grossIncome.toString() : ""}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          // Use validateCurrency for robust parsing (handles NaN, Infinity)
          update("grossIncome", validateCurrency(Number(raw), 10_000_000));
        }}
        helper="Your total gross freelance income before any deductions"
      />

      <InputField
        label="Deductible business expenses"
        prefix="$"
        value={inputs.expenses > 0 ? inputs.expenses.toString() : ""}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("expenses", validateCurrency(Number(raw), 10_000_000));
        }}
        helper="Equipment, software, marketing, supplies, etc."
      />

      {/* Home office toggle */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-[var(--color-text-primary)]">Home office deduction</span>
          <button type="button"
            onClick={() => update("homeOfficeEnabled", !inputs.homeOfficeEnabled)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
              inputs.homeOfficeEnabled ? "bg-[var(--color-primary)]" : "bg-[var(--color-primary)]/20"
            }`}
            role="switch"
            aria-checked={inputs.homeOfficeEnabled}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                inputs.homeOfficeEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Simplified method: $5/sqft, up to 300 sqft (max $1,500)
        </p>
      </div>

      {inputs.homeOfficeEnabled && (
        <SliderInput
          label="Home office square footage"
          value={inputs.homeOfficeSqFt}
          onChange={(v) => update("homeOfficeSqFt", v)}
          min={50}
          max={500}
          step={10}
          formatValue={(v) => `${v} sqft`}
          helper={`Deduction: ${formatCurrency(Math.min(inputs.homeOfficeSqFt, 300) * 5)} (max $1,500)`}
        />
      )}

      <SelectField
        label="Federal tax filing status"
        value={inputs.filingStatus}
        onChange={(e) =>
          update("filingStatus", e.target.value as unknown as FreelanceTaxState["filingStatus"])
        }
        options={FILING_STATUS_OPTIONS}
      />

      <SliderInput
        label="State income tax rate"
        value={inputs.stateRate}
        onChange={(v) => update("stateRate", v)}
        min={0}
        max={10}
        step={0.5}
        formatValue={(v) => `${v}%`}
        helper={
          stateRate > 0
            ? `${formatCurrency(netIncome * (stateRate / 100))} based on taxable income`
            : "No state income tax (e.g. Texas, Florida)"
        }
      />

      <div className="pt-2">
        <button type="button"
          onClick={handleCopyShare}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)] border border-[var(--color-primary)]/30 rounded-full px-4 py-2 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/5 transition-all duration-200"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M10 4L6 8M6 8L10 12M6 8H2a1 1 0 01-1-1V3a1 1 0 011-1h9a1 1 0 011 1v4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Share results
        </button>
        {shareUrl && (
          <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">Shares all inputs via URL</p>
        )}
      </div>
    </Card>
  );

  const right = (
    <>
      {/* Primary: Quarterly Estimated Payment */}
      <ResultCard
        label="Quarterly Estimated Payment"
        value={formatCurrency(quarterlyPayment)}
        sublabel="Due: Apr 15 / Jun 15 / Sep 15 / Jan 15"
        variant="primary"
      />

      {/* Total Annual Tax breakdown */}
      <Card className="space-y-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Total Annual Tax
        </p>
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Federal income tax</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatCurrency(federalTax)}
          </span>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">State income tax</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatCurrency(stateTax)}
          </span>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Self-employment tax</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatCurrency(seTaxTotal)}
          </span>
        </div>
        <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">Total</span>
          <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
            {formatCurrency(totalTax)}
          </span>
        </div>
      </Card>

      {/* Net Income After Tax */}
      <ResultCard
        label="Net Income After Tax"
        value={formatCurrency(netAfterTax)}
        sublabel={`From ${formatCurrency(grossIncome)} gross income`}
        variant="neutral"
      />

      {/* Effective Tax Rate with color indicator */}
      <div
        className="rounded-card border bg-[var(--color-surface)] p-5 text-center"
        style={{
          borderColor: getEffectiveColor(effectiveRate) + "40",
          backgroundColor: getEffectiveColor(effectiveRate) + "08",
        }}
      >
        <p
          className="text-xs uppercase tracking-wider font-medium mb-2"
          style={{ color: getEffectiveColor(effectiveRate) }}
        >
          Effective Tax Rate
        </p>
        <p
          className="font-serif text-3xl md:text-4xl leading-tight mb-2"
          style={{ color: getEffectiveColor(effectiveRate) }}
        >
          {formatPercent(effectiveRate)}
        </p>
        <p className="text-xs text-[var(--color-text-secondary)]">
          {effectiveRate < 0.25
            ? "Reasonable effective rate"
            : effectiveRate < 0.35
            ? "Moderate-to-high effective rate — deduct where possible"
            : "Very high effective rate — review deductions and expenses"}
        </p>
      </div>

      {/* SE Tax breakdown */}
      <Card className="space-y-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Self-Employment Tax Breakdown
        </p>
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Social Security (12.4% on first $168,600)</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatCurrency(seTaxSS)}
          </span>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Medicare (2.9% on all income)</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatCurrency(seTaxMedicare)}
          </span>
        </div>
        <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">Total SE Tax</span>
          <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
            {formatCurrency(seTaxTotal)}
          </span>
        </div>
      </Card>

      {/* Quarterly payment schedule */}
      <Card className="space-y-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Quarterly Payment Schedule
        </p>
        <div className="flex flex-col gap-2">
          {[
            { q: "Q1", due: "Apr 15", amount: quarterlyPayment },
            { q: "Q2", due: "Jun 15", amount: quarterlyPayment },
            { q: "Q3", due: "Sep 15", amount: quarterlyPayment },
            { q: "Q4", due: "Jan 15 (next year)", amount: quarterlyPayment },
          ].map(({ q, due, amount }) => (
            <div key={q} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--color-text-primary)] bg-[var(--color-primary)]/10 px-1.5 py-0.5 rounded">
                  {q}
                </span>
                <span className="text-sm text-[var(--color-text-secondary)]">{due}</span>
              </div>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                {formatCurrency(amount)}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </>
  );

  const resultsSummary = `Quarterly: ${formatCurrency(quarterlyPayment)}, Total Tax: ${formatCurrency(totalTax)}, Net: ${formatCurrency(netAfterTax)}, Effective Rate: ${formatPercent(effectiveRate)}`;

  return (
    <>
      <CalculatorActions calculatorName="Freelance Tax Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
