"use client";

import { useState, useCallback, useRef } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent, formatYears, formatNumber } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

type InputSource = "salary" | "hourly";

interface SalaryHourlyState {
  annualSalary: number;
  hourlyRate: number;
  hoursPerWeek: number;
  weeksPerYear: number;
  source: InputSource;
}

const INITIAL_STATE: SalaryHourlyState = {
  annualSalary: 65000,
  hourlyRate: 35,
  hoursPerWeek: 40,
  weeksPerYear: 52,
  source: "salary",
};

// 2024 FICA rates and wage base
const FICA_SS_RATE = 0.062;
const FICA_MEDICARE_RATE = 0.0145;
const FICA_SS_WAGE_BASE = 168600; // 2024

// 2024 Federal tax brackets (single filer)
const FEDERAL_BRACKETS = [
  { max: 11600, rate: 0.10 },
  { max: 47150, rate: 0.12 },
  { max: 100525, rate: 0.22 },
  { max: 191950, rate: 0.24 },
  { max: 243725, rate: 0.32 },
  { max: 609350, rate: 0.35 },
  { max: Infinity, rate: 0.37 },
];

function calcFederalTax(annual: number): number {
  let tax = 0;
  let prevMax = 0;
  for (const bracket of FEDERAL_BRACKETS) {
    const taxableInBracket = Math.min(annual, bracket.max) - prevMax;
    if (taxableInBracket <= 0) break;
    tax += taxableInBracket * bracket.rate;
    prevMax = bracket.max;
    if (annual <= bracket.max) break;
  }
  return tax;
}

function calcFICA(annual: number): { ss: number; medicare: number; total: number } {
  const ssTaxable = Math.min(annual, FICA_SS_WAGE_BASE);
  const ss = ssTaxable * FICA_SS_RATE;
  const medicare = annual * FICA_MEDICARE_RATE;
  return { ss, medicare, total: ss + medicare };
}

export function SalaryHourlyConverter() {
  const [inputs, setInputs] = useState<SalaryHourlyState>(INITIAL_STATE);
  // Track which field was last edited to know the source of truth
  const lastEditedRef = useRef<InputSource>("salary");

  const update = useCallback(<K extends keyof SalaryHourlyState>(
    key: K,
    value: SalaryHourlyState[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  const { annualSalary, hourlyRate, hoursPerWeek, weeksPerYear } = inputs;

  // -- Derived values ----------------------------------------------
  const weeklySalary = annualSalary / weeksPerYear;
  const biweeklySalary = annualSalary / (weeksPerYear / 2);
  const monthlySalary = annualSalary / 12;
  const hourlyFromSalary = annualSalary / (weeksPerYear * hoursPerWeek);

  const hourlyAnnual = hourlyRate * hoursPerWeek * weeksPerYear;
  const hourlyWeekly = hourlyRate * hoursPerWeek;
  const hourlyBiweekly = hourlyRate * hoursPerWeek * 2;
  const hourlyMonthly = hourlyRate * hoursPerWeek * 4.33;

  const displayAnnual = lastEditedRef.current === "salary" ? annualSalary : hourlyAnnual;
  const displayWeekly = lastEditedRef.current === "salary" ? weeklySalary : hourlyWeekly;
  const displayBiweekly = lastEditedRef.current === "salary" ? biweeklySalary : hourlyBiweekly;
  const displayMonthly = lastEditedRef.current === "salary" ? monthlySalary : hourlyMonthly;
  const displayHourly = lastEditedRef.current === "salary" ? hourlyFromSalary : hourlyRate;

  const fica = calcFICA(displayAnnual);
  const federalTax = calcFederalTax(displayAnnual);
  const netAnnual = displayAnnual - fica.total - federalTax;
  const netMonthly = netAnnual / 12;
  const netWeekly = netAnnual / weeksPerYear;
  const netBiweekly = netWeekly * 2;
  const netHourly = netAnnual / (weeksPerYear * hoursPerWeek);

  const shareUrl = buildShareUrl("/tools/salary-hourly-converter", {
    annualSalary,
    hourlyRate,
    hoursPerWeek,
    weeksPerYear,
    source: lastEditedRef.current,
  });

  const handleCopyShare = useCallback(async () => {
    const rate = lastEditedRef.current === "salary"
      ? `${formatCurrency(displayHourly)}/hr`
      : `${formatCurrency(displayAnnual)}/yr`;
    await copyToClipboard(
      `${formatCurrency(displayAnnual)}/yr · ${formatCurrency(displayHourly)}/hr — via GrindStack`
    );
  }, [displayAnnual, displayHourly]);

  // ── Render ──────────────────────────────────────────────────────────────────
  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-teal-10)] border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-teal-10)] rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-teal)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <line x1="12" y1="1" x2="12" y2="23"/>
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Income</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Salary to Hourly Converter</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Convert annual salary to hourly rate and vice versa</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <>
      {/* Source toggle */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-[var(--color-text-primary)]">Input type</span>
        <div className="flex gap-2">
          {(["salary", "hourly"] as InputSource[]).map((src) => (
            <button type="button"
              key={src}
              onClick={() => {
                lastEditedRef.current = src;
                update("source", src);
              }}
              className={`flex-1 h-11 rounded-input border text-sm font-medium transition-all duration-200 ${
                lastEditedRef.current === src
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-text-primary)]"
                  : "border-[var(--color-primary)]/20 text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]/40"
              }`}
            >
              {src === "salary" ? "Annual Salary" : "Hourly Rate"}
            </button>
          ))}
        </div>
      </div>

      {/* Annual salary input */}
      {lastEditedRef.current === "salary" ? (
        <InputField
          label="Annual salary"
          prefix="$"
          value={annualSalary.toString()}
          onChange={(v) => {
            lastEditedRef.current = "salary";
            const raw = v.replace(/[^0-9.]/g, "");
            const parsed = Number(raw) || 0;
            update("annualSalary", parsed);
            update("hourlyRate", parsed / (weeksPerYear * hoursPerWeek));
          }}
          helper="Your total gross annual salary before any deductions"
        />
      ) : (
        <InputField
          label="Hourly rate"
          prefix="$"
          value={hourlyRate.toString()}
          onChange={(v) => {
            lastEditedRef.current = "hourly";
            const raw = v.replace(/[^0-9.]/g, "");
            const parsed = Number(raw) || 0;
            update("hourlyRate", parsed);
            update("annualSalary", parsed * hoursPerWeek * weeksPerYear);
          }}
          helper="Your regular hourly wage or billable rate"
        />
      )}

      {/* Hours per week */}
      <SliderInput
        label="Hours per week"
        value={hoursPerWeek}
        onChange={(v) => {
          update("hoursPerWeek", v);
          if (lastEditedRef.current === "salary") {
            update("hourlyRate", annualSalary / (v * weeksPerYear));
          } else {
            update("annualSalary", hourlyRate * v * weeksPerYear);
          }
        }}
        min={1}
        max={60}
        step={1}
        formatValue={(v) => `${v}h / week`}
      />

      {/* Weeks per year */}
      <SliderInput
        label="Weeks per year"
        value={weeksPerYear}
        onChange={(v) => {
          update("weeksPerYear", v);
          if (lastEditedRef.current === "salary") {
            update("hourlyRate", annualSalary / (hoursPerWeek * v));
          } else {
            update("annualSalary", hourlyRate * hoursPerWeek * v);
          }
        }}
        min={48}
        max={52}
        step={1}
        formatValue={(v) => `${v} week${v !== 1 ? "s" : ""}`}
        helper="Standard is 52. Use 50 for 2 weeks PTO, 48 for 4 weeks PTO"
      />

      {/* Share button */}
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
          <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">
            Shares all inputs via URL
          </p>
        )}
      </div>
    </>
  );

  const right = (
    <>
      {/* Conversion grid — Annual / Monthly / Biweekly / Weekly / Hourly */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-4">
          Income Breakdown
        </p>
        <div className="grid grid-cols-2 gap-x-6 gap-y-3">
          {[
            { label: "Annual", value: formatCurrency(displayAnnual) },
            { label: "Monthly", value: formatCurrency(displayMonthly) },
            { label: "Biweekly", value: formatCurrency(displayBiweekly) },
            { label: "Weekly", value: formatCurrency(displayWeekly) },
            { label: "Hourly", value: `${formatCurrency(displayHourly)}/hr` },
          ].map((item) => (
            <div key={item.label} className="flex flex-col gap-0.5">
              <span className="text-xs text-[var(--color-text-secondary)]">{item.label}</span>
              <span className="text-lg font-semibold text-[var(--color-text-primary)] tabular-nums">
                {item.value}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-[var(--color-primary)]/10">
          <p className="text-xs text-[var(--color-text-secondary)]">
            Based on {hoursPerWeek}h/week · {weeksPerYear} weeks/year
            {lastEditedRef.current === "salary"
              ? " · derived from annual salary"
              : " · derived from hourly rate"}
          </p>
        </div>
      </div>

      {/* After-tax estimate table */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          After-Tax Estimate
        </p>

        <table className="w-full text-sm">
          <tbody className="divide-y divide-primary/5">
            <tr>
              <td className="py-2 text-[var(--color-text-secondary)]">Gross annual</td>
              <td className="py-2 text-right font-medium text-[var(--color-text-primary)] tabular-nums">
                {formatCurrency(displayAnnual)}
              </td>
            </tr>
            <tr>
              <td className="py-2 text-[var(--color-text-secondary)]">FICA (7.65%)</td>
              <td className="py-2 text-right font-medium text-[var(--color-warning)] tabular-nums">
                -{formatCurrency(fica.total)}
              </td>
            </tr>
            <tr>
              <td className="py-2 text-[var(--color-text-secondary)]">Federal est. (marginal)</td>
              <td className="py-2 text-right font-medium text-[var(--color-warning)] tabular-nums">
                -{formatCurrency(federalTax)}
              </td>
            </tr>
            <tr className="border-t border-[var(--color-primary)]/20">
              <td className="pt-2 font-semibold text-[var(--color-text-primary)]">Net annual</td>
              <td className="pt-2 text-right font-bold text-[var(--color-text-primary)] tabular-nums">
                {formatCurrency(netAnnual)}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="border-t border-[var(--color-primary)]/10 pt-3 space-y-1">
          <div className="flex justify-between">
            <span className="text-xs text-[var(--color-text-secondary)]">Net monthly</span>
            <span className="text-xs font-medium text-[var(--color-text-primary)] tabular-nums">
              {formatCurrency(netMonthly)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-xs text-[var(--color-text-secondary)]">Net weekly</span>
            <span className="text-xs font-medium text-[var(--color-text-primary)] tabular-nums">
              {formatCurrency(netWeekly)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-xs text-[var(--color-text-secondary)]">Net hourly</span>
            <span className="text-xs font-medium text-[var(--color-text-primary)] tabular-nums">
              {formatCurrency(netHourly)}/hr
            </span>
          </div>
        </div>

        <p className="text-xs text-[var(--color-text-secondary)]/70 leading-relaxed">
          Federal tax is a rough marginal estimate for a single filer. State taxes not included.
        </p>
      </div>

      {/* FICA breakdown */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          FICA Breakdown
        </p>

        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-sm text-[var(--color-text-secondary)]">Social Security</span>
              <p className="text-xs text-[var(--color-text-secondary)]/70">6.2% up to ${FICA_SS_WAGE_BASE.toLocaleString()}</p>
            </div>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
              {formatCurrency(fica.ss)}
            </span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-sm text-[var(--color-text-secondary)]">Medicare</span>
              <p className="text-xs text-[var(--color-text-secondary)]/70">1.45% (no wage base)</p>
            </div>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
              {formatCurrency(fica.medicare)}
            </span>
          </div>
        </div>

        <div className="border-t border-[var(--color-primary)]/10 pt-2 flex justify-between">
          <span className="text-sm font-medium text-[var(--color-text-primary)]">Total FICA</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatCurrency(fica.total)}
          </span>
        </div>

        {displayAnnual > FICA_SS_WAGE_BASE && (
          <div className="mt-1 p-2.5 rounded-input bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20">
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              You&apos;ve exceeded the Social Security wage base ({formatCurrency(FICA_SS_WAGE_BASE)}).
              No additional SS tax applies to income above this threshold.
            </p>
          </div>
        )}
      </div>
    </>
  );

  const resultsSummary = `${formatCurrency(displayAnnual)}/yr · ${formatCurrency(displayHourly)}/hr gross`;

  return (
    <>
      <CalculatorActions calculatorName="Salary Hourly Converter" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
