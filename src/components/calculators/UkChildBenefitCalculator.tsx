"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency, clampNumber } from "@/lib/validation";
import { CHILD_BENEFIT_RATES } from "@/lib/uk-tax-data";
import { TaxBreakdownChart, TaxBreakdownData } from "@/components/ui/TaxBreakdownChart";
import { CalculatorActions } from "@/components/CalculatorActions";

export function UkChildBenefitCalculator() {
  const [numChildren, setNumChildren] = useState(2);
  const [householdIncome, setHouseholdIncome] = useState(65000);

  const firstChildRate = CHILD_BENEFIT_RATES.firstChild;
  const additionalChildRate = CHILD_BENEFIT_RATES.additionalChild;
  const hctcThreshold = CHILD_BENEFIT_RATES.hctcThreshold;
  const hctcCutoff = CHILD_BENEFIT_RATES.hctcCutoff;
  const hctcRate = CHILD_BENEFIT_RATES.hctcRate;

  const firstChild = firstChildRate;
  const additionalChildren = Math.max(0, numChildren - 1) * additionalChildRate;
  const grossBenefit = firstChild + additionalChildren;
  const incomeOverThreshold = Math.max(0, householdIncome - hctcThreshold);
  const clawbackBand = hctcCutoff - hctcThreshold;
  const clawbackPercentPerHundred = clawbackBand > 0
    ? Math.min(1, incomeOverThreshold / clawbackBand * hctcRate)
    : (householdIncome >= hctcCutoff ? 1 : 0);
  const annualClawback = grossBenefit * clawbackPercentPerHundred;
  const netBenefit = Math.max(0, grossBenefit - annualClawback);
  const monthlyNet = netBenefit / 12;

  // Client-side computed values
  const displayGrossBenefit = grossBenefit;
  const displayAnnualClawback = annualClawback;
  const displayNetBenefit = netBenefit;
  const displayMonthlyNet = monthlyNet;
  const displayClawbackPercentPerHundred = clawbackPercentPerHundred * 100;

  const resultsSummary = `Children: ${numChildren} | Income: ${formatGBP(householdIncome)} | Net benefit: ${formatGBP(Math.round(displayNetBenefit))}/yr`;

  const childBenefitChartData: TaxBreakdownData = {
    incomeTax: displayAnnualClawback,
    nationalInsurance: 0,
    studentLoan: 0,
    pension: 0,
    netAnnual: displayNetBenefit,
  };

  return (
    <>
      <CalculatorActions calculatorName="UK Child Benefit Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-rose)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-rose)]/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-rose)]/30 rounded-full" />
          <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-rose)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Family Support</p>
              <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Child Benefit Calculator</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate your child benefit and see any HCTC clawback</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <SliderInput
            label="Number of children"
            value={numChildren}
            onChange={(v) => setNumChildren(clampNumber(v, 1, 5))}
            min={1}
            max={5}
            step={1}
            formatValue={(v) => `${v} child${v > 1 ? "ren" : ""}`}
          />
          <InputField
            label="Household adjusted income"
            prefix="£"
            value={householdIncome.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setHouseholdIncome(validateCurrency(Number(raw) || 0));
            }}
            helper="The higher earner's income. If you're the only earner, this is your income."
          />
          <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 rounded-card p-4 hover:bg-[var(--color-warning)]/20 hover:border-[var(--color-warning)]/40 hover:shadow-md transition-all duration-300">
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)] mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                <strong>2026-27 Child Benefit:</strong> {formatGBP(firstChildRate)}/yr for first child, {formatGBP(additionalChildRate)}/yr for each additional child. The "tax charge" (HCTC taper) claws back {Math.round(hctcRate * 100)}% of child benefit for every £100 your income exceeds {formatGBP(hctcThreshold)} — fully clawed back at {formatGBP(hctcCutoff)}+.
              </p>
            </div>
          </div>
          {householdIncome > hctcCutoff && (
            <div className="bg-[var(--color-error)]/10 border border-[var(--color-error)]/20 rounded-card p-4 hover:bg-[var(--color-error)]/20 hover:border-[var(--color-error)]/40 hover:shadow-md transition-all duration-300">
              <div className="flex items-start gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-error)] mt-0.5 flex-shrink-0">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
                <p className="text-xs text-[var(--color-error)] leading-relaxed">
                  <strong>Full clawback:</strong> At {formatGBP(householdIncome)}/yr, HMRC will reclaim all {formatGBP(displayGrossBenefit)}/yr of child benefit through your tax return. You're effectively paying the charge to HMRC.
                </p>
              </div>
            </div>
          )}
        </>
      }
      right={
        <>
          <ResultCard
            label="Monthly Child Benefit"
            value={formatGBP(Math.round(displayMonthlyNet))}
            sublabel={displayNetBenefit < displayGrossBenefit ? `£${Math.round(displayGrossBenefit - displayNetBenefit)}/yr clawed back` : "Tax-free"}
            variant="primary"
          />
          {displayAnnualClawback > 0 && (
            <TaxBreakdownChart data={childBenefitChartData} grossAnnual={Math.round(displayGrossBenefit)} />
          )}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/40 transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Child Benefit Breakdown</p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-[var(--color-text-secondary)]">First child ({formatGBP(firstChildRate)}/yr)</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(firstChild)}</span>
            </div>
            {additionalChildren > 0 && (
              <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-[var(--color-text-secondary)]">{numChildren - 1}× additional ({formatGBP(additionalChildRate)}/yr)</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(additionalChildren)}</span>
              </div>
            )}
            <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Gross annual benefit</span>
              <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">{formatGBP(displayGrossBenefit)}</span>
            </div>
            {displayAnnualClawback > 0 && (
              <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-[var(--color-text-secondary)]">HCTC clawback ({Math.round(displayClawbackPercentPerHundred)}%)</span>
                <span className="text-sm font-semibold text-[var(--color-error)] tabular-nums">-{formatGBP(Math.round(displayAnnualClawback))}</span>
              </div>
            )}
            <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Net annual benefit</span>
              <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">{formatGBP(Math.round(displayNetBenefit))}</span>
            </div>
          </div>
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/40 transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">HCTC Taper at Your Income</p>
            </div>
            {[
              { income: 55000, label: "£55,000 — below taper" },
              { income: 65000, label: "£65,000 — partial clawback" },
              { income: 75000, label: "£75,000 — significant clawback" },
              { income: 85000, label: "£85,000 — full clawback" },
            ].map(({ income, label }) => {
              const excess = Math.max(0, income - hctcThreshold);
              const pct = Math.min(1, excess / clawbackBand);
              const clawback = grossBenefit * pct;
              const net = grossBenefit - clawback;
              return (
                <div key={income} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className={`text-sm font-semibold tabular-nums ${income === householdIncome ? "text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]"}`}>
                    {formatGBP(Math.round(net))}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      }
    />
    </>
  );
}
