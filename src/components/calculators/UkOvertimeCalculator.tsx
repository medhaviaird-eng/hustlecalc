"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";

interface OvertimeConfig {
  multiplier: number;
  label: string;
  description: string;
}

const OVERTIME_PRESETS: OvertimeConfig[] = [
  { multiplier: 1.5, label: "Time and a half", description: "Standard overtime rate" },
  { multiplier: 2.0, label: "Double time", description: "Weekend or bank holiday" },
  { multiplier: 2.5, label: "Double and a half", description: "Premium overtime" },
  { multiplier: 3.0, label: "Triple time", description: "Public holidays, Christmas" },
];

const UK_BANK_HOLIDAYS = 8;

export function UkOvertimeCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(35000);
  const [normalHoursPerWeek, setNormalHoursPerWeek] = useState(37.5);
  const [overtimeMultiplier, setOvertimeMultiplier] = useState(1.5);
  const [overtimeHoursPerWeek, setOvertimeHoursPerWeek] = useState(5);
  const [bankHolidaysWorked, setBankHolidaysWorked] = useState(2);
  const [country, setCountry] = useState<Country>("england");

  // Basic hourly rate
  const weeksPerYear = 52;
  const totalNormalHoursAnnual = normalHoursPerWeek * 52;
  const basicHourlyRate = grossAnnual / totalNormalHoursAnnual;

  // Overtime rates
  const standardOTRate = basicHourlyRate * overtimeMultiplier;
  const doubleTimeRate = basicHourlyRate * 2;

  // Standard OT income (non-bank-holiday weeks)
  const nonBHWeeks = weeksPerYear - UK_BANK_HOLIDAYS;
  const standardOTHoursPerYear = overtimeHoursPerWeek * nonBHWeeks;
  const standardOTIncomeAnnual = standardOTHoursPerYear * standardOTRate;

  // Bank holiday overtime (double time)
  const bhOTHoursPerYear = bankHolidaysWorked;
  const bhOTIncomeAnnual = bhOTHoursPerYear * doubleTimeRate;

  // Total gross overtime income
  const totalGrossOT = standardOTIncomeAnnual + bhOTIncomeAnnual;

  // Weekly / monthly breakdown
  const weeklyOTIncome = totalGrossOT / 52;
  const monthlyOTIncome = totalGrossOT / 12;

  // Effective extra hourly rate (net / hours)
  const totalOTHoursAnnual = standardOTHoursPerYear + bhOTHoursPerYear;

  // Tax impact: simulate adding OT to salary
  const baseTax = computeFullUkTaxBreakdown({
    grossAnnual,
    country,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const withOTGross = grossAnnual + totalGrossOT;
  const withOTTax = computeFullUkTaxBreakdown({
    grossAnnual: withOTGross,
    country,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const netOTIncome = withOTTax.netAnnual - baseTax.netAnnual;
  const effectiveNetHourlyOTRate = totalOTHoursAnnual > 0 ? netOTIncome / totalOTHoursAnnual : 0;

  // Employer cost: gross OT + employer NI saving from salary sacrifice
  const baseEmployerNI = withOTGross > 0
    ? Math.max(0, withOTGross - 9100) * 0.138
    : 0;
  const otGrossEmployerNI = grossAnnual > 0
    ? Math.max(0, grossAnnual - 9100) * 0.138
    : 0;
  const additionalEmployerNI = baseEmployerNI - otGrossEmployerNI;
  const totalEmployerOTCost = totalGrossOT + additionalEmployerNI;

  // Marginal rate for tax context
  const marginalRate =
    withOTGross > 125140 ? 0.45 : withOTGross > 37700 ? 0.40 : 0.20;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* Left: Inputs */}
        <div className="flex flex-col gap-5">
          <InputField
            label="Annual salary"
            prefix="£"
            value={grossAnnual.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
            helper="Your total annual gross salary before any deductions"
          />

          <SliderInput
            label="Normal working hours per week"
            value={normalHoursPerWeek}
            onChange={setNormalHoursPerWeek}
            min={20}
            max={48}
            step={0.5}
            formatValue={(v) => `${v} hrs`}
          />

          <SelectField
            label="Overtime rate"
            value={overtimeMultiplier.toString()}
            onChange={(e) => setOvertimeMultiplier(Number(e.target.value))}
            options={OVERTIME_PRESETS.map((p) => ({
              value: p.multiplier.toString(),
              label: `${p.label} (${p.multiplier}×)`,
            }))}
            helper="Time-and-a-half (1.5×) is the most common UK overtime rate"
          />

          <SliderInput
            label="Overtime hours per week"
            value={overtimeHoursPerWeek}
            onChange={setOvertimeHoursPerWeek}
            min={0}
            max={20}
            step={0.5}
            formatValue={(v) => `${v} hrs/wk`}
          />

          <SliderInput
            label="Bank holidays worked (per year)"
            value={bankHolidaysWorked}
            onChange={setBankHolidaysWorked}
            min={0}
            max={UK_BANK_HOLIDAYS}
            step={1}
            formatValue={(v) => `${v} of ${UK_BANK_HOLIDAYS} days`}
            helper={`England & Wales have ${UK_BANK_HOLIDAYS} bank holidays per year`}
          />

          <SelectField
            label="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value as Country)}
            options={[
              { value: "england", label: "England & Wales" },
              { value: "scotland", label: "Scotland" },
              { value: "northern_ireland", label: "Northern Ireland" },
            ]}
          />

          {/* Rate summary box */}
          <div className="bg-surface border border-primary/20 rounded-card p-4 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Calculated Rates
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Basic hourly rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(basicHourlyRate)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">
                Overtime ({overtimeMultiplier}×)
              </span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(standardOTRate)}/hr
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Bank holiday rate (2×)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(doubleTimeRate)}/hr
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Normal weeks/year</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {nonBHWeeks} wks
              </span>
            </div>
          </div>
        </div>

        {/* Right: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Annual Overtime Income"
            value={formatGBP(Math.round(totalGrossOT))}
            sublabel={`£${(totalGrossOT / 52).toFixed(0)}/wk gross before tax`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Overtime Breakdown
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Standard OT income</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(standardOTIncomeAnnual))}/yr
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Bank holiday OT</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(bhOTIncomeAnnual))}/yr
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total gross OT</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP(Math.round(totalGrossOT))}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              After Tax & NI
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Net overtime (annual)</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {formatGBP(Math.round(netOTIncome))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly net</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {formatGBP2(netOTIncome / 12)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Effective OT hourly rate (net)</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {formatGBP2(effectiveNetHourlyOTRate)}/hr
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">You keep</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {totalGrossOT > 0 ? ((netOTIncome / totalGrossOT) * 100).toFixed(0) : 0}%
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Employer Cost
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross overtime</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(totalGrossOT))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Additional employer NI</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                +{formatGBP2(additionalEmployerNI)}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total employer cost</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP(Math.round(totalEmployerOTCost))}
              </span>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-300 rounded-card p-4 flex flex-col gap-2">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>UK context:</strong> 8 bank holidays in England & Wales annually. Overtime is typically voluntary and paid at 1.5× for most workers. Always check your employment contract for guaranteed OT provisions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}