"use client";

import { useState, useCallback } from "react";
import { Card } from "@/components/ui/Card";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { ResultCard } from "@/components/ui/ResultCard";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

interface RealHourlyRateState {
  annualIncome: number;
  weeklyHours: number;
  commuteTime: number;
  commuteCost: number;
  workCosts: number;
  taxRate: number;
}

const INITIAL_STATE: RealHourlyRateState = {
  annualIncome: 60000,
  weeklyHours: 40,
  commuteTime: 30,
  commuteCost: 150,
  workCosts: 200,
  taxRate: 25,
};

export function RealHourlyRateCalculator() {
  const [inputs, setInputs] = useState<RealHourlyRateState>(INITIAL_STATE);

  const update = useCallback(<K extends keyof RealHourlyRateState>(
    key: K,
    value: RealHourlyRateState[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  // Nominal hourly rate
  const nominalHourly =
    inputs.annualIncome / (inputs.weeklyHours * 52);

  // Total hours per week = desk hours + round-trip commute
  const totalHoursPerWeek =
    inputs.weeklyHours + (inputs.commuteTime * 2 * 5) / 60;

  const afterTaxIncome = inputs.annualIncome * (1 - inputs.taxRate / 100);
  const annualWorkCosts = (inputs.commuteCost + inputs.workCosts) * 12;
  const realHourly = (afterTaxIncome - annualWorkCosts) / (totalHoursPerWeek * 52);

  const taxesOnIncome = (inputs.annualIncome * inputs.taxRate) / 100;
  const hiddenWorkHoursPercent = (inputs.commuteTime * 2 * 5) / 60 / inputs.weeklyHours;

  const shareUrl = buildShareUrl("/tools/real-hourly-rate", {
    annualIncome: inputs.annualIncome,
    weeklyHours: inputs.weeklyHours,
    commuteTime: inputs.commuteTime,
    commuteCost: inputs.commuteCost,
    workCosts: inputs.workCosts,
    taxRate: inputs.taxRate,
  });

  const handleCopyShare = useCallback(async () => {
    await copyToClipboard(`My Real Hourly Rate is ${formatCurrency(realHourly)}/hr (via GrindStack)`);
  }, [realHourly]);

  // ── Render ───────────────────────────────────────────────────────────────────

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-teal-10)] border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-teal-10)] rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-teal)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Income</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Real Hourly Rate Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Discover your true hourly rate after taxes and expenses</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <Card className="space-y-6">
      <h2 className="font-serif text-xl text-[var(--color-text-primary)]">Your Details</h2>

      <InputField
        label="Annual salary / income"
        prefix="$"
        value={inputs.annualIncome.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("annualIncome", Number(raw));
        }}
        helper="Your total gross annual income before any deductions"
      />

      <SliderInput
        label="Hours worked per week"
        value={inputs.weeklyHours}
        onChange={(v) => update("weeklyHours", v)}
        min={1}
        max={80}
        step={1}
        formatValue={(v) => `${v}h/week`}
      />

      <SliderInput
        label="Commute time (each way)"
        value={inputs.commuteTime}
        onChange={(v) => update("commuteTime", v)}
        min={0}
        max={90}
        step={5}
        formatValue={(v) => `${v} min`}
        helper="Round-trip commute time is factored in as unpaid work hours"
      />

      <SliderInput
        label="Monthly commute costs"
        value={inputs.commuteCost}
        onChange={(v) => update("commuteCost", v)}
        min={0}
        max={1000}
        step={10}
        formatValue={(v) => formatCurrency(v)}
      />

      <SliderInput
        label="Other work costs"
        value={inputs.workCosts}
        onChange={(v) => update("workCosts", v)}
        min={0}
        max={1000}
        step={10}
        formatValue={(v) => formatCurrency(v)}
        helper="Clothes, gym, food out, gear — anything work-related"
      />

      <SliderInput
        label="Estimated tax rate"
        value={inputs.taxRate}
        onChange={(v) => update("taxRate", v)}
        min={0}
        max={50}
        step={1}
        formatValue={(v) => `${v}%`}
        helper="Federal + state combined marginal rate"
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
          <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">
            Shares all {Object.keys(inputs).length} inputs via URL
          </p>
        )}
      </div>
    </Card>
  );

  const right = (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ResultCard
          label="Real Hourly Rate"
          value={`${formatCurrency(realHourly)}/hr`}
          sublabel="After taxes, commute, and work costs"
          variant="primary"
        />

        <ResultCard
          label="Nominal Hourly Rate"
          value={`${formatCurrency(nominalHourly)}/hr`}
          sublabel="Before taxes and work costs"
          variant="neutral"
        />
      </div>

      <Card className="flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Hidden Cost Breakdown
        </p>

        {/* Hidden work hours */}
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Hidden work hours</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatPercent(hiddenWorkHoursPercent, 0)} of your time
          </span>
        </div>

        {/* Divider */}
        <div className="border-t border-[var(--color-primary)]/10" />

        {/* Annual work costs */}
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Annual work costs</span>
          <span className="text-sm font-semibold text-[var(--color-warning)] tabular-nums">
            {formatCurrency(annualWorkCosts)}/yr
          </span>
        </div>

        {/* Taxes on income */}
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Taxes on income</span>
          <span className="text-sm font-semibold text-[var(--color-error)] tabular-nums">
            {formatCurrency(taxesOnIncome)}/yr
          </span>
        </div>
      </Card>
    </>
  );

  const resultsSummary = `Real Hourly Rate: ${formatCurrency(realHourly)}/hr, Nominal: ${formatCurrency(nominalHourly)}/hr`;

  return (
    <>
      <CalculatorActions calculatorName="Real Hourly Rate Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
