// src/components/calculators/UkEmergencyTaxCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2, computeIncomeTax, getPersonalAllowance } from "@/lib/uk-tax-engine";

const FREQUENCY_OPTIONS = [
  { value: "monthly", label: "Monthly" },
  { value: "weekly", label: "Weekly" },
  { value: "fortnightly", label: "Fortnightly (bi-weekly)" },
];

const TAX_CODE_OPTIONS = [
  { value: "BR", label: "BR — Basic Rate (20%)" },
  { value: "D0", label: "D0 — Higher Rate (40%)" },
  { value: "D1", label: "D1 — Additional Rate (45%)" },
  { value: "0T", label: "0T — No tax-free allowance" },
  { value: "NT", label: "NT — No tax" },
  { value: "1257L", label: "1257L — Standard code (adjusted)" },
  { value: "WX", label: "W1/M1 — Week1/Month1 (emergency)" },
  { value: "other", label: "Other emergency code" },
];

// Convert any pay to monthly equivalent
function toMonthly(gross: number, freq: string): number {
  switch (freq) {
    case "weekly": return gross * 52 / 12;
    case "fortnightly": return gross * 26 / 12;
    default: return gross;
  }
}

// Convert any pay to annual equivalent
function toAnnual(gross: number, freq: string): number {
  switch (freq) {
    case "weekly": return gross * 52;
    case "fortnightly": return gross * 26;
    default: return gross * 12;
  }
}

// Tax under BR/D0/D1 emergency codes
function taxAtSpecialCode(annualGross: number, code: string): number {
  const rate = code === "BR" ? 0.2 : code === "D0" ? 0.4 : code === "D1" ? 0.45 : 0;
  return annualGross * rate;
}

// Tax under Week1/Month1 emergency basis
function emergencyTax(monthlyGross: number): number {
  // Week1/Month1: no cumulative allowance, taxed as if this is your only income
  // Personal allowance = 12570/yr = ~1047.50/month
  const monthlyPA = 12570 / 12;
  const taxable = Math.max(0, monthlyGross - monthlyPA);
  // Basic rate band = 37700/yr = ~3141.67/month
  const monthlyBasicBand = 37700 / 12;
  const basicTax = Math.min(taxable, monthlyBasicBand) * 0.2;
  const higherTax = Math.max(0, taxable - monthlyBasicBand) * 0.4;
  return basicTax + higherTax;
}

// Correct tax with standard code
function correctTax(annualGross: number, codeUsed: string): number {
  if (codeUsed === "1257L") {
    return computeIncomeTax(annualGross, "england");
  }
  return taxAtSpecialCode(annualGross, codeUsed);
}

export function UkEmergencyTaxCalculator() {
  const [grossPay, setGrossPay] = useState(3000);
  const [frequency, setFrequency] = useState<"weekly" | "fortnightly" | "monthly">("monthly");
  const [hasOtherEmployer, setHasOtherEmployer] = useState(false);
  const [taxCodeUsed, setTaxCodeUsed] = useState("BR");

  const monthlyGross = toMonthly(grossPay, frequency);
  const annualGross = toAnnual(grossPay, frequency);

  // Tax under emergency code
  const emergencyTaxAmt = taxAtSpecialCode(annualGross, taxCodeUsed);
  const emergencyMonthlyTax = emergencyTaxAmt / 12;
  const emergencyWeeklyTax = emergencyTaxAmt / 52;

  // Correct tax for full year
  const correctTaxAmt = correctTax(annualGross, taxCodeUsed);
  const correctMonthlyTax = correctTaxAmt / 12;

  const difference = emergencyTaxAmt - correctTaxAmt;
  const isOverpaid = difference > 0;

  // Cumulative error for the year (difference × periods elapsed is rough; show total difference)
  // For a single period: show the difference for this period
  const periodsPerYear = frequency === "weekly" ? 52 : frequency === "fortnightly" ? 26 : 12;
  const periodTaxDiff = difference / periodsPerYear;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* ── Input ── */}
        <div className="flex flex-col gap-6">
          <InputField
            label="Gross pay this period"
            prefix="£"
            value={grossPay > 0 ? grossPay.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossPay(Number(raw) || 0);
            }}
            helper="Enter your pay before tax for this pay period"
          />

          <SelectField
            label="Pay frequency"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as typeof frequency)}
            options={FREQUENCY_OPTIONS}
          />

          <SelectField
            label="Tax code used this period"
            value={taxCodeUsed}
            onChange={(e) => setTaxCodeUsed(e.target.value)}
            options={TAX_CODE_OPTIONS}
          />

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="otherEmployer"
              checked={hasOtherEmployer}
              onChange={(e) => setHasOtherEmployer(e.target.checked)}
              className="accent-primary w-4 h-4"
            />
            <label htmlFor="otherEmployer" className="text-sm text-secondary cursor-pointer">
              I have had another employer this tax year
            </label>
          </div>

          {/* Context info */}
          <div className="bg-blue-50 border border-blue-300 rounded-card p-4">
            <p className="text-xs text-blue-800 leading-relaxed">
              <strong>Emergency codes:</strong> BR, D0, D1, 0T, NT are emergency (non-cumulative) codes.
              Your employer does not track your cumulative tax to date — each pay period is treated as
              if it&apos;s your only income. If you had a previous employer, you may have over or underpaid
              tax overall. Use P46 or contact HMRC to correct.
            </p>
          </div>

          {isOverpaid && (
            <div className="bg-green-50 border border-green-300 rounded-card p-4">
              <p className="text-xs text-green-800 leading-relaxed">
                <strong>Possible over-deduction:</strong> At this code you&apos;re paying more tax than
                the correct amount based on your annual salary. You should receive a refund when HMRC
                issues your corrected tax code (usually within weeks of a P46 form).
              </p>
            </div>
          )}

          {!isOverpaid && difference !== 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Possible under-deduction:</strong> Your code is deducting less tax than the
                correct amount. This may be corrected in future periods or require a payment to HMRC.
              </p>
            </div>
          )}
        </div>

        {/* ── Results ── */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Tax Deducted This Period"
            value={formatGBP(Math.round(emergencyTaxAmt / periodsPerYear))}
            sublabel={`${formatGBP(Math.round(emergencyTaxAmt))}/yr equivalent`}
            variant="neutral"
          />

          <ResultCard
            label="Correct Annual Tax"
            value={formatGBP(Math.round(correctTaxAmt))}
            sublabel={isOverpaid ? `You may reclaim ${formatGBP(Math.round(Math.abs(difference)))}` : `Underpayment: ${formatGBP(Math.round(Math.abs(difference)))}`}
            variant={isOverpaid ? "primary" : "primary"}
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Annual vs Correct</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Annual gross salary</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(annualGross))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Emergency tax (annual)</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP(Math.round(emergencyTaxAmt))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Correct tax (annual)</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">-{formatGBP(Math.round(correctTaxAmt))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Difference</span>
              <span className={`text-sm font-bold tabular-nums ${difference > 0 ? "text-green-700" : "text-red-600"}`}>
                {difference > 0 ? `+${formatGBP(Math.round(Math.abs(difference)))} refund` : `-${formatGBP(Math.round(Math.abs(difference)))} owed`}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Frequency Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross this period</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(grossPay)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Tax this period</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP2(emergencyTaxAmt / periodsPerYear)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Net this period</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {formatGBP2(grossPay - emergencyTaxAmt / periodsPerYear)}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-amber-400 bg-amber-50 p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-amber-700 font-medium">Cumulative Adjustment Estimate</p>
            <p className="text-xs text-amber-800 leading-relaxed">
              If this code persists for the full year, you may be over/underpaid by approximately
              <strong className="ml-1">{formatGBP(Math.round(Math.abs(difference)))}</strong>.
              This resolves when HMRC issues a cumulative correct code or via a P46 form.
            </p>
          </div>
        </div>
      </div>

      {/* ── Explanation section ── */}
      <div className="border-t border-primary/10 pt-8">
        <h3 className="font-serif text-xl text-primary mb-4">How Emergency Tax Works</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-surface rounded-card border border-primary/20 p-5">
            <h4 className="text-sm font-semibold text-primary mb-3">Week 1 / Month 1 Basis</h4>
            <p className="text-xs text-secondary leading-relaxed mb-3">
              Each pay period is taxed as if it&apos;s your only job. Your employer calculates tax
              using the standard PA (£12,570/yr) and basic rate band (£37,700) for that single period.
            </p>
            <p className="text-xs text-secondary leading-relaxed">
              Good if you started mid-year with no previous income — you won&apos;t overpay.
              But if you had earnings already, you may underpay.
            </p>
          </div>
          <div className="bg-surface rounded-card border border-primary/20 p-5">
            <h4 className="text-sm font-semibold text-primary mb-3">Non-Cumulative Codes (BR, D0, 0T)</h4>
            <p className="text-xs text-secondary leading-relaxed mb-3">
              Employer ignores how much you&apos;ve already earned this year. Tax is applied fresh
              each period — typically because another job or pension is using your full personal allowance.
            </p>
            <p className="text-xs text-secondary leading-relaxed">
              BR means basic rate (20%) with no PA. D0 means higher rate (40%) with no PA.
              Results are rarely exactly right — reconciliation needed at year end.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}