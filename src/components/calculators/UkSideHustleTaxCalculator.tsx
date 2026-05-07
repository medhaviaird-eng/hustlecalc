// src/components/calculators/UkSideHustleTaxCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";

type BusinessType = "gig" | "delivery" | "creative" | "professional";

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: "gig", label: "Gig economy (rideshare, task-based)" },
  { value: "delivery", label: "Delivery (food, parcels)" },
  { value: "creative", label: "Creative (design, photography, writing)" },
  { value: "professional", label: "Professional services (consulting, tutoring)" },
];

const TRADING_ALLOWANCE = 1000;

export function UkSideHustleTaxCalculator() {
  const [annualIncome, setAnnualIncome] = useState(5000);
  const [mainEmploymentIncome, setMainEmploymentIncome] = useState(35000);
  const [expenses, setExpenses] = useState(0);
  const [businessType, setBusinessType] = useState<BusinessType>("gig");
  const [hasExpenses, setHasExpenses] = useState(false);

  // Determine which expenses are actually used
  const actualExpenses = hasExpenses ? expenses : 0;

  // Trading allowance vs actual expenses
  const useTradingAllowance = !hasExpenses || expenses <= TRADING_ALLOWANCE;
  const deduction = useTradingAllowance ? TRADING_ALLOWANCE : actualExpenses;

  // Taxable profit
  const taxableProfit = Math.max(0, annualIncome - deduction);

  // Must register for Self Assessment if income (before trading allowance) > £1,000
  // or if HMRC has notified you, or if trading as a partnership
  const mustRegister = annualIncome > TRADING_ALLOWANCE;

  // Income tax — side hustle profit taxed at your marginal rate
  // Marginal rate depends on total income (employment + side hustle)
  const totalIncome = mainEmploymentIncome + annualIncome;
  const basicRateEnd = 37700;
  const higherRateEnd = 125140;

  let sideTax: number;
  if (totalIncome <= basicRateEnd) {
    sideTax = taxableProfit * 0.20;
  } else if (totalIncome <= higherRateEnd) {
    // Only part of side hustle income is in basic rate
    const remainingBasic = Math.max(0, basicRateEnd - mainEmploymentIncome);
    const basicPortion = Math.min(taxableProfit, remainingBasic);
    const higherPortion = taxableProfit - basicPortion;
    sideTax = basicPortion * 0.20 + higherPortion * 0.40;
  } else {
    // Additional rate
    const remainingBasic = Math.max(0, basicRateEnd - mainEmploymentIncome);
    const remainingHigher = Math.max(0, higherRateEnd - mainEmploymentIncome);
    const basicPortion = Math.min(taxableProfit, remainingBasic);
    const higherPortion = Math.min(taxableProfit - basicPortion, remainingHigher - remainingBasic);
    const additionalPortion = taxableProfit - basicPortion - higherPortion;
    sideTax = basicPortion * 0.20 + higherPortion * 0.40 + additionalPortion * 0.45;
  }

  // Class 2 NIC — flat rate £3.45/week if profit >= £12,570 (2024-25 threshold)
  // Abated: if total profits above Small Profits Threshold, pay Class 2 in full
  const CLASS2_NIC_THRESHOLD = 12570;
  const class2NIC = taxableProfit >= CLASS2_NIC_THRESHOLD
    ? 3.45 * 52  // £179.40 per year
    : 0;

  // Class 4 NIC — 9% on profits between £12,570 and £50,270, 2% above
  const CLASS4_LOWER = 12570;
  const CLASS4_UPPER = 50270;
  const class4Lower = Math.max(0, Math.min(taxableProfit, CLASS4_UPPER) - CLASS4_LOWER);
  const class4Upper = Math.max(0, taxableProfit - CLASS4_UPPER);
  const class4NIC = class4Lower * 0.09 + class4Upper * 0.02;

  const totalTax = sideTax + class2NIC + class4NIC;
  const netIncome = annualIncome - totalTax;
  const effectiveRate = annualIncome > 0 ? (totalTax / annualIncome) * 100 : 0;

  // Net profit after trading allowance deduction
  const netProfitAfterDeduction = annualIncome - deduction;

  // MTD requirement — if registered, MTD is mandatory for ITSA
  const needsMTD = mustRegister;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Annual side hustle income (gross)"
            prefix="£"
            value={annualIncome > 0 ? annualIncome.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAnnualIncome(Number(raw) || 0);
            }}
          />

          <InputField
            label="Main employment income (annual)"
            prefix="£"
            value={mainEmploymentIncome > 0 ? mainEmploymentIncome.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setMainEmploymentIncome(Number(raw) || 0);
            }}
          />

          <SelectField
            label="Business type"
            value={businessType}
            onChange={(e) => setBusinessType(e.target.value as BusinessType)}
            options={BUSINESS_TYPES}
          />

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="hasExpenses"
              checked={hasExpenses}
              onChange={(e) => setHasExpenses(e.target.checked)}
              className="w-4 h-4 rounded border-primary/30 text-primary focus:ring-primary"
            />
            <label htmlFor="hasExpenses" className="text-sm text-primary font-medium">
              I have actual business expenses (receipts available)
            </label>
          </div>

          {hasExpenses && (
            <InputField
              label="Total allowable business expenses"
              prefix="£"
              value={expenses > 0 ? expenses.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setExpenses(Number(raw) || 0);
              }}
            />
          )}

          <div className="bg-surface rounded-card border border-primary/20 p-4 text-xs text-secondary leading-relaxed space-y-2">
            <p><strong>Trading allowance (£1,000):</strong> Every UK taxpayer gets a £1,000 tax-free trading allowance. You can use this instead of claiming actual expenses — no receipts needed.</p>
            <p><strong>Self Assessment:</strong> If your side income (before expenses/allowance) exceeds £1,000, you <em>must</em> register for Self Assessment with HMRC by 5 October after the tax year.</p>
            <p><strong>MTD (Making Tax Digital):</strong> Once registered for Income Tax Self Assessment with profits over £10,000, you must keep digital records and submit quarterly reports via MTD-compatible software.</p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Net income after tax"
            value={formatGBP2(netIncome)}
            sublabel={`${effectiveRate.toFixed(1)}% effective rate`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Tax on Side Hustle</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Income tax</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                {formatGBP2(sideTax)}
              </span>
            </div>
            {class2NIC > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Class 2 NIC (£3.45/wk)</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">
                  {formatGBP2(class2NIC)}
                </span>
              </div>
            )}
            {class4NIC > 0.01 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Class 4 NIC</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">
                  {formatGBP2(class4NIC)}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total tax</span>
              <span className="text-sm font-bold text-red-600 tabular-nums">
                {formatGBP2(totalTax)}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Deduction Used</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Method</span>
              <span className={`text-sm font-semibold tabular-nums ${useTradingAllowance ? "text-green-700" : "text-primary"}`}>
                {useTradingAllowance ? "Trading allowance (£1,000)" : "Actual expenses"}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Amount deducted</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(deduction)}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Taxable profit</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP2(taxableProfit)}
              </span>
            </div>
          </div>

          {mustRegister && (
            <div className="rounded-card border border-amber-400 bg-amber-50 p-5 flex flex-col gap-2">
              <p className="text-xs uppercase tracking-wider text-amber-800 font-medium">HMRC Registration Required</p>
              <p className="text-sm font-semibold text-amber-900">You must register for Self Assessment</p>
              <p className="text-xs text-amber-700 leading-relaxed">
                Register at <strong>gov.uk/self-assessment-tax-returns</strong> before 5 October after the tax year ends.
              </p>
              {needsMTD && (
                <p className="text-xs text-amber-700 leading-relaxed mt-1">
                  MTD (Making Tax Digital) applies — use approved software to submit quarterly updates.
                </p>
              )}
            </div>
          )}

          {!mustRegister && (
            <div className="rounded-card border border-green-300 bg-green-50 p-5 flex flex-col gap-2">
              <p className="text-xs uppercase tracking-wider text-green-800 font-medium">No Registration Required</p>
              <p className="text-xs text-green-700 leading-relaxed">
                Your side income is below the £1,000 trading allowance threshold — no Self Assessment needed yet. Keep records in case your income grows.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Detailed breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
          <p className="text-xs uppercase tracking-wider text-primary font-medium">Trading Allowance vs Expenses</p>
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm text-secondary">Trading allowance</span>
            <span className="text-sm font-semibold text-primary tabular-nums">£1,000</span>
          </div>
          {hasExpenses && (
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Your actual expenses</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(expenses)}</span>
            </div>
          )}
          <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
            <span className="text-sm text-secondary">Better option</span>
            <span className={`text-sm font-bold tabular-nums ${useTradingAllowance ? "text-green-700" : "text-primary"}`}>
              {useTradingAllowance ? "Trading allowance ✓" : "Actual expenses ✓"}
            </span>
          </div>
          {!hasExpenses && (
            <div className="mt-2 bg-blue-50 border border-blue-200 rounded p-3 text-xs text-blue-800">
              With no expenses, the £1,000 trading allowance saves you <strong>{formatGBP2(Math.min(annualIncome, 1000) * 0.20)}</strong> in income tax alone. You do not need to keep receipts to use it.
            </div>
          )}
        </div>

        <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
          <p className="text-xs uppercase tracking-wider text-primary font-medium">Marginal Rate Context</p>
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm text-secondary">Total income</span>
            <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(totalIncome)}</span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm text-secondary">Side hustle in basic rate</span>
            <span className="text-sm font-semibold text-primary tabular-nums">
              {(() => {
                const basicEnd = 37700;
                const inBasic = Math.max(0, Math.min(totalIncome, basicEnd) - mainEmploymentIncome);
                return formatGBP(Math.max(0, inBasic));
              })()}
            </span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm text-secondary">Side hustle in higher/additional rate</span>
            <span className="text-sm font-semibold text-primary tabular-nums">
              {formatGBP(Math.max(0, taxableProfit - Math.max(0, Math.min(totalIncome, 37700) - mainEmploymentIncome)))}
            </span>
          </div>
          <div className="mt-2 bg-blue-50 border border-blue-200 rounded p-3 text-xs text-blue-800">
            Side hustle income is taxed at your <strong>marginal rate</strong> — the same rate as your employment income. Every extra £1 earns the same tax rate as your last £1 of salary.
          </div>
        </div>
      </div>

      {/* NIC detail */}
      {(class2NIC > 0 || class4NIC > 0.01) && (
        <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4">
          <p className="text-xs uppercase tracking-wider text-primary font-medium">National Insurance Detail</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <p className="text-xs text-secondary">Class 2 NIC</p>
              <p className="text-sm text-secondary leading-relaxed">
                Flat rate of <strong>£3.45/week</strong> (£179.40/year) if your profits are above the Small Profits Threshold of <strong>£12,570</strong>. Helps build your State Pension entitlement.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-xs text-secondary">Class 4 NIC</p>
              <p className="text-sm text-secondary leading-relaxed">
                9% on profits between <strong>£12,570–£50,270</strong>, then 2% above £50,270. Deductible against Income Tax. Does not count towards State Pension.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}