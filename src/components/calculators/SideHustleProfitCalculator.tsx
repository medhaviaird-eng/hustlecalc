"use client";

import { useState, useCallback } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";
import { validateCurrency, validatePositiveNumber } from "@/lib/validation";

type Platform = "none" | "uber" | "upwork" | "fiverr" | "etsy" | "doordash" | "taskrabbit" | "other";

interface PlatformPreset {
  label: string;
  fee: number; // percentage
}

const PLATFORMS: { value: Platform; label: string; fee: number }[] = [
  { value: "none", label: "None / Custom", fee: 0 },
  { value: "uber", label: "Uber / Lyft (25%)", fee: 25 },
  { value: "upwork", label: "Upwork (10%)", fee: 10 },
  { value: "fiverr", label: "Fiverr (10%)", fee: 10 },
  { value: "etsy", label: "Etsy (6%)", fee: 6 },
  { value: "doordash", label: "DoorDash (20%)", fee: 20 },
  { value: "taskrabbit", label: "TaskRabbit (15%)", fee: 15 },
  { value: "other", label: "Other", fee: 0 },
];

interface SideHustleState {
  grossMonthly: number;
  platform: Platform;
  platformFeeOverride: number; // 0-50, shown as %
  vehicleExpenses: number; // monthly
  equipmentCosts: number; // monthly
  hoursPerWeek: number;
  taxRate: number; // 0-100, shown as %
}

const INITIAL_STATE: SideHustleState = {
  grossMonthly: 2000,
  platform: "none",
  platformFeeOverride: 10,
  vehicleExpenses: 300,
  equipmentCosts: 50,
  hoursPerWeek: 10,
  taxRate: 25,
};

// Shows vehicle expenses only for rideshare platforms
const RIDESHARE_PLATFORMS: Platform[] = ["uber", "doordash"];

function calcWorthItScore(netHourly: number): { score: number; label: string; color: string } {
  // Guard against NaN, Infinity, and negative values
  if (!Number.isFinite(netHourly) || netHourly < 0) {
    return { score: 0, label: "Invalid calculation", color: "error" };
  }
  if (netHourly < 15) return { score: 3, label: "Maybe worth it", color: "error" };
  if (netHourly < 30) return { score: 5, label: "Decent side income", color: "warning" };
  if (netHourly < 50) return { score: 7, label: "Worth your time", color: "success" };
  return { score: 9, label: "Great side income", color: "success" };
}

export function SideHustleProfitCalculator() {
  const [inputs, setInputs] = useState<SideHustleState>(INITIAL_STATE);

  const update = useCallback(<K extends keyof SideHustleState>(
    key: K,
    value: SideHustleState[K]
  ) => {
    setInputs((prev) => {
      switch (key) {
        case "grossMonthly":
        case "vehicleExpenses":
        case "equipmentCosts":
          // Validate currency inputs: non-negative, finite
          return { ...prev, [key]: validateCurrency(value as number, 10_000_000) };
        case "hoursPerWeek": {
          // Validate hours: positive integer, capped at 168 (24*7)
          const hours = validatePositiveNumber(value as number, 168);
          return { ...prev, [key]: Math.max(1, Math.round(hours)) };
        }
        case "taxRate":
        case "platformFeeOverride":
          // Validate percentages: 0-100
          return { ...prev, [key]: Math.max(0, Math.min(100, value as number)) };
        case "platform":
          return { ...prev, [key]: value };
        default:
          return prev;
      }
    });
  }, []);

  const selectedPlatform = PLATFORMS.find((p) => p.value === inputs.platform)!;
  const platformFeePct =
    selectedPlatform.value === "other"
      ? inputs.platformFeeOverride
      : selectedPlatform.fee;

  const platformFeeAmount = inputs.grossMonthly * (platformFeePct / 100);
  const netBeforeExpenses = inputs.grossMonthly - platformFeeAmount;

  const showVehicle = RIDESHARE_PLATFORMS.includes(inputs.platform);
  const totalExpenses = (showVehicle ? inputs.vehicleExpenses : 0) + inputs.equipmentCosts;

  const netMonthly = netBeforeExpenses - totalExpenses;
  const netAnnual = netMonthly * 12;

  // Guard against overflow: cap annual hours at a reasonable maximum (max 100 hours/week * 52 weeks)
  const annualHours = Math.min(inputs.hoursPerWeek, 100) * 52;
  const netHourly = annualHours > 0 ? netAnnual / annualHours : 0;

  // After-tax net
  const taxAmount = netMonthly * (inputs.taxRate / 100);
  const afterTaxMonthly = netMonthly - taxAmount;
  const afterTaxAnnual = afterTaxMonthly * 12;
  const afterTaxHourly = annualHours > 0 ? afterTaxAnnual / annualHours : 0;

  // Cache annual platform fees to avoid repeated calculation
  const platformFeesAnnual = platformFeeAmount * 12;
  const totalExpensesAnnual = totalExpenses * 12;
  const worthIt = calcWorthItScore(afterTaxHourly);

  const worthItColorClasses: Record<string, string> = {
    error: "text-[var(--color-error)]",
    warning: "text-[var(--color-warning)]",
    success: "text-[var(--color-success)]",
  };

  const shareUrl = buildShareUrl("/tools/side-hustle-profit", {
    grossMonthly: inputs.grossMonthly,
    platform: inputs.platform,
    platformFeeOverride: inputs.platformFeeOverride,
    vehicleExpenses: inputs.vehicleExpenses,
    equipmentCosts: inputs.equipmentCosts,
    hoursPerWeek: inputs.hoursPerWeek,
    taxRate: inputs.taxRate,
  });

  const handleCopyShare = useCallback(async () => {
    await copyToClipboard(
      `My side hustle nets ${formatCurrency(afterTaxMonthly)}/mo (${formatCurrency(afterTaxHourly)}/hr after taxes) via GrindStack`
    );
  }, [afterTaxMonthly, afterTaxHourly]);

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-purple)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-purple)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-purple)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20 text-white">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14,2 14,8 20,8" />
            <line x1="12" y1="18" x2="12" y2="12" />
            <line x1="9" y1="15" x2="15" y2="15" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Income</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Side Hustle Profit Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate your true side hustle profits after expenses</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <div className="flex flex-col gap-7">
      {/* Gross monthly income */}
      <InputField
        label="Gross monthly income"
        prefix="$"
        value={inputs.grossMonthly > 0 ? inputs.grossMonthly.toString() : ""}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          // Use validateCurrency for robust parsing (handles NaN, Infinity)
          update("grossMonthly", validateCurrency(Number(raw), 10_000_000));
        }}
        helper="Your total revenue before any deductions"
      />

      {/* Platform selector */}
      <SelectField
        label="Platform"
        options={PLATFORMS.map((p) => ({ value: p.value, label: p.label }))}
        value={inputs.platform}
        onChange={(e) => {
          const val = e.target.value as Platform;
          const preset = PLATFORMS.find((p) => p.value === val)!;
          update("platform", val);
          if (val !== "other") {
            update("platformFeeOverride", preset.fee);
          }
        }}
        helper="Select a platform to auto-fill its fee percentage"
      />

      {/* Platform fee override — shown when "Other" is selected */}
      {inputs.platform === "other" && (
        <SliderInput
          label="Platform fee override"
          value={inputs.platformFeeOverride}
          onChange={(v) => update("platformFeeOverride", v)}
          min={0}
          max={50}
          step={1}
          formatValue={(v) => `${v}%`}
          helper="Enter your platform's fee percentage"
        />
      )}

      {/* Vehicle expenses — shown for rideshare platforms */}
      {showVehicle && (
        <SliderInput
          label="Monthly vehicle expenses"
          value={inputs.vehicleExpenses}
          onChange={(v) => update("vehicleExpenses", v)}
          min={0}
          max={1000}
          step={10}
          formatValue={(v) => formatCurrency(v)}
          helper="Gas, insurance, maintenance, depreciation"
        />
      )}

      {/* Equipment / technology costs */}
      <SliderInput
        label="Equipment / technology costs"
        value={inputs.equipmentCosts}
        onChange={(v) => update("equipmentCosts", v)}
        min={0}
        max={500}
        step={5}
        formatValue={(v) => formatCurrency(v)}
        helper="Tools, software subscriptions, phone, internet"
      />

      {/* Hours per week */}
      <SliderInput
        label="Hours per week"
        value={inputs.hoursPerWeek}
        onChange={(v) => update("hoursPerWeek", v)}
        min={1}
        max={60}
        step={1}
        formatValue={(v) => `${v}h / week`}
      />

      {/* Estimated tax rate */}
      <SliderInput
        label="Estimated tax rate"
        value={inputs.taxRate}
        onChange={(v) => update("taxRate", v)}
        min={0}
        max={40}
        step={1}
        formatValue={(v) => `${v}%`}
        helper="Federal + state combined marginal rate"
      />
    </div>
  );

  const right = (
    <div className="flex flex-col gap-4">
      {/* Net monthly income — primary */}
      <ResultCard
        label="Net Monthly Income"
        value={formatCurrency(afterTaxMonthly)}
        sublabel="After platform fees, expenses, and taxes"
        variant="primary"
      />

      {/* Net hourly rate — primary */}
      <ResultCard
        label="Net Hourly Rate"
        value={`${formatCurrency(afterTaxHourly)}/hr`}
        sublabel="After all deductions and taxes"
        variant="primary"
      />

      {/* Annual net income — neutral */}
      <ResultCard
        label="Annual Net Income"
        value={formatCurrency(afterTaxAnnual)}
        sublabel={`Based on ${inputs.hoursPerWeek}h/week · ${annualHours.toLocaleString()}h/year`}
        variant="neutral"
      />

      {/* Is it worth your time? score card */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Is It Worth Your Time?
        </p>

        {/* Score bar */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-3 bg-[var(--color-primary)]/10 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                worthIt.color === "error"
                  ? "bg-[var(--color-error)]"
                  : worthIt.color === "warning"
                  ? "bg-[var(--color-warning)]"
                  : "bg-[var(--color-success)]"
              }`}
              style={{ width: `${(worthIt.score / 10) * 100}%` }}
            />
          </div>
          <span className={`text-xl font-bold tabular-nums ${worthItColorClasses[worthIt.color]}`}>
            {worthIt.score}/10
          </span>
        </div>

        <p className={`text-sm font-medium ${worthItColorClasses[worthIt.color]}`}>
          {worthIt.label}
        </p>

        {/* Rate context */}
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          {afterTaxHourly < 15
            ? "Below $15/hr — consider whether the time could be better spent elsewhere."
            : afterTaxHourly < 30
            ? "Between $15–30/hr — decent supplemental income. Track it against alternatives."
            : afterTaxHourly < 50
            ? "Between $30–50/hr — solid return. Consider scaling if margins improve."
            : "Above $50/hr — excellent. You're earning well above minimum wage."}
        </p>
      </div>

      {/* Fee breakdown table */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Fee Breakdown
        </p>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-primary)]/10">
              <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] pb-2">Item</th>
              <th className="text-right text-xs font-medium text-[var(--color-text-secondary)] pb-2">Monthly</th>
              <th className="text-right text-xs font-medium text-[var(--color-text-secondary)] pb-2">Annual</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-primary)]/5">
            <tr>
              <td className="py-2 text-[var(--color-text-secondary)]">Gross income</td>
              <td className="py-2 text-right font-medium text-[var(--color-text-primary)] tabular-nums">
                {formatCurrency(inputs.grossMonthly)}
              </td>
              <td className="py-2 text-right font-medium text-[var(--color-text-primary)] tabular-nums">
                {formatCurrency(inputs.grossMonthly * 12)}
              </td>
            </tr>
            {platformFeePct > 0 && (
              <tr>
                <td className="py-2 text-[var(--color-text-secondary)]">Platform fee ({platformFeePct}%)</td>
                <td className="py-2 text-right font-medium text-[var(--color-warning)] tabular-nums">
                  -{formatCurrency(platformFeeAmount)}
                </td>
                <td className="py-2 text-right font-medium text-[var(--color-warning)] tabular-nums">
                  -{formatCurrency(platformFeeAmount * 12)}
                </td>
              </tr>
            )}
            {totalExpenses > 0 && (
              <tr>
                <td className="py-2 text-[var(--color-text-secondary)]">Expenses</td>
                <td className="py-2 text-right font-medium text-[var(--color-warning)] tabular-nums">
                  -{formatCurrency(totalExpenses)}
                </td>
                <td className="py-2 text-right font-medium text-[var(--color-warning)] tabular-nums">
                  -{formatCurrency(totalExpensesAnnual)}
                </td>
              </tr>
            )}
            {inputs.taxRate > 0 && (
              <tr>
                <td className="py-2 text-[var(--color-text-secondary)]">Taxes ({inputs.taxRate}%)</td>
                <td className="py-2 text-right font-medium text-[var(--color-error)] tabular-nums">
                  -{formatCurrency(taxAmount)}
                </td>
                <td className="py-2 text-right font-medium text-[var(--color-error)] tabular-nums">
                  -{formatCurrency(taxAmount * 12)}
                </td>
              </tr>
            )}
            <tr className="border-t border-[var(--color-primary)]/20">
              <td className="pt-2 font-semibold text-[var(--color-text-primary)]">Net income</td>
              <td className="pt-2 text-right font-bold text-[var(--color-text-primary)] tabular-nums">
                {formatCurrency(afterTaxMonthly)}
              </td>
              <td className="pt-2 text-right font-bold text-[var(--color-text-primary)] tabular-nums">
                {formatCurrency(afterTaxAnnual)}
              </td>
            </tr>
          </tbody>
        </table>

        {platformFeePct > 0 && (
          <div className="mt-2 p-3 rounded-input bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20">
            <p className="text-xs text-[var(--color-warning)] font-medium">
              {formatCurrency(platformFeesAnnual)}/yr paid in platform fees
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <CalculatorActions
        calculatorName="Side Hustle Profit Calculator"
        resultsSummary={`Net: ${formatCurrency(afterTaxMonthly)}/mo · ${formatCurrency(afterTaxHourly)}/hr after taxes`}
      />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
