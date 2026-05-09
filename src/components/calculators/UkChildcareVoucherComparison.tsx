"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

type TaxBand = "basic" | "higher" | "additional";
type SchemeOption = "vouchers_only" | "tfc_only" | "both";

const TAX_BAND_OPTIONS = [
  { value: "basic", label: "Basic rate (20%)" },
  { value: "higher", label: "Higher rate (40%)" },
  { value: "additional", label: "Additional rate (45%)" },
];

// Employer childcare voucher exemptions (2024/25)
const VOUCHER_EXEMPTIONS: Record<TaxBand, { weekly: number; annual: number }> = {
  basic: { weekly: 55, annual: 2860 },
  higher: { weekly: 28, annual: 1456 },
  additional: { weekly: 25, annual: 1300 },
};

// NI saving per £1 of vouchers redeemed (employer + employee combined Class 1 savings)
const NI_SAVING_RATE: Record<TaxBand, number> = {
  basic: 0.1385,  // 12% employee NI + 13.85% employer NI on covered amount
  higher: 0.0285, // 2% employee NI only above £50,270
  additional: 0.0285,
};

export function UkChildcareVoucherComparison() {
  // Annual childcare cost per child (total across all children)
  const [annualChildcareCost, setAnnualChildcareCost] = useState(12000);
  const [numChildren, setNumChildren] = useState(1);
  const [taxBand, setTaxBand] = useState<TaxBand>("higher");
  const [employerVoucherWeekly, setEmployerVoucherWeekly] = useState(55);
  const [annualChildcareGrowth, setAnnualChildcareGrowth] = useState(3);
  const [yearsToCompare, setYearsToCompare] = useState(5);

  const voucherExemption = VOUCHER_EXEMPTIONS[taxBand];
  const niSavingRate = NI_SAVING_RATE[taxBand];

  // ---- Scheme 1: Employer Childcare Vouchers only ----
  // Employee gets tax+NI free vouchers up to weekly exemption
  // Employer also saves NI on the voucher amount
  const annualVoucherBenefit = Math.min(
    employerVoucherWeekly * 52,
    voucherExemption.annual
  );
  const voucherIncomeTaxSaving = annualVoucherBenefit * (taxBand === "basic" ? 0.20 : taxBand === "higher" ? 0.40 : 0.45);
  const voucherNISaving = annualVoucherBenefit * niSavingRate;
  const voucherTotalAnnualSaving = voucherIncomeTaxSaving + voucherNISaving;

  // ---- Scheme 2: Tax-Free Childcare only ----
  // Government tops up 20p per £1 spent, on costs up to £10,000/child/year
  const tfcEligibleCost = Math.min(annualChildcareCost, 10000 * numChildren);
  const tfcTopUp = tfcEligibleCost * 0.20;
  const tfcTotalAnnualSaving = tfcTopUp;

  // ---- Combined: Both schemes ----
  // TFC applies to costs AFTER vouchers are deducted (they can't double-cover same cost)
  // Strategy: use vouchers for as much as possible within exemption, TFC on remainder
  const costsCoveredByVouchers = annualVoucherBenefit;
  const costsRemainingForTfc = Math.max(0, annualChildcareCost - costsCoveredByVouchers);
  const tfcEligibleCostCombined = Math.min(costsRemainingForTfc, 10000 * numChildren);
  const tfcTopUpCombined = tfcEligibleCostCombined * 0.20;
  const combinedTotalAnnualSaving = voucherTotalAnnualSaving + tfcTopUpCombined;

  // Determine best scheme
  const bestScheme: SchemeOption =
    combinedTotalAnnualSaving > tfcTotalAnnualSaving + 1 &&
    combinedTotalAnnualSaving > voucherTotalAnnualSaving + 1
      ? "both"
      : tfcTotalAnnualSaving > voucherTotalAnnualSaving
      ? "tfc_only"
      : "vouchers_only";

  const bestSchemeLabel =
    bestScheme === "both"
      ? "Best: Use Both"
      : bestScheme === "tfc_only"
      ? "Best: Tax-Free Childcare"
      : "Best: Employer Vouchers";

  const bestSchemeSaving =
    bestScheme === "both"
      ? combinedTotalAnnualSaving
      : bestScheme === "tfc_only"
      ? tfcTotalAnnualSaving
      : voucherTotalAnnualSaving;

  // Multi-year projection (simple compounding of childcare costs)
  const projectYearSaving = (baseAnnual: number, year: number) => {
    return baseAnnual * Math.pow(1 + annualChildcareGrowth / 100, year - 1);
  };

  const years = Array.from({ length: yearsToCompare }, (_, i) => i + 1);
  const totalVouchers5yr = years.reduce(
    (sum, y) => sum + projectYearSaving(voucherTotalAnnualSaving, y),
    0
  );
  const totalTfc5yr = years.reduce(
    (sum, y) => sum + projectYearSaving(tfcTotalAnnualSaving, y),
    0
  );
  const totalBoth5yr = years.reduce(
    (sum, y) => sum + projectYearSaving(combinedTotalAnnualSaving, y),
    0
  );

  const totalAnnualChildcare = annualChildcareCost * numChildren;

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header */}
      <div className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: "0ms" }}>
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 via-primary/10 to-accent/10 flex items-center justify-center shadow-lg border border-primary/20 hover:shadow-xl hover:border-primary/30 transition-all duration-300 transform hover:scale-105">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-primary"
          >
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
          </svg>
        </div>
        <div>
          <h2 className="font-serif text-xl text-primary">Childcare Voucher Comparison</h2>
          <p className="text-xs text-secondary">
            Employer vouchers vs. Tax-Free Childcare — which saves you more?
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: "50ms" }}>
            <InputField
              label="Annual childcare cost (per child)"
              prefix="£"
              value={annualChildcareCost > 0 ? annualChildcareCost.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setAnnualChildcareCost(Number(raw) || 0);
              }}
              helper={
                numChildren > 1
                  ? `Total across all children: ${formatGBP(annualChildcareCost * numChildren)}/year`
                  : undefined
              }
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: "100ms" }}>
            <InputField
              label="Number of children in childcare"
              value={numChildren > 0 ? numChildren.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setNumChildren(Math.min(10, Math.max(1, Number(raw) || 1)));
              }}
              helper="Tax-Free Childcare caps at £10,000/child/year. Vouchers apply per parent."
              max={10}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: "150ms" }}>
            <SelectField
              label="Your tax band"
              value={taxBand}
              onChange={(e) => setTaxBand(e.target.value as TaxBand)}
              options={TAX_BAND_OPTIONS}
              helper={
                taxBand === "basic"
                  ? "Voucher exemption: £55/week (£2,860/year)"
                  : taxBand === "higher"
                  ? "Voucher exemption: £28/week (£1,456/year)"
                  : "Voucher exemption: £25/week (£1,300/year)"
              }
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: "200ms" }}>
            <SliderInput
              label="Employer voucher contribution (weekly)"
              value={employerVoucherWeekly}
              onChange={setEmployerVoucherWeekly}
              min={0}
              max={55}
              step={1}
              formatValue={(v) => `£${v}/week`}
            />
          </div>

          {employerVoucherWeekly > voucherExemption.weekly && (
            <div className="bg-amber-50/80 border border-amber-300/60 rounded-card p-4 animate-slide-up shadow-sm hover:shadow-md hover:bg-amber-50 transition-all duration-300 transform hover:-translate-y-0.5" style={{ animationDelay: "225ms" }}>
              <div className="flex items-start gap-2">
                <svg className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-xs text-amber-800 leading-relaxed">
                  <strong>Above exemption:</strong> The first{" "}
                  {formatGBP(voucherExemption.weekly * 52)}/year is tax and NI-free.
                  Amounts above this are treated as taxable income and attract full tax
                  and NI — consider limiting to the exemption amount.
                </p>
              </div>
            </div>
          )}

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 animate-slide-up shadow-sm hover:shadow-lg hover:border-primary/30 transition-all duration-300 transform hover:-translate-y-0.5" style={{ animationDelay: "250ms" }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">
                Multi-Year Projection
              </p>
            </div>

            <SliderInput
              label="Annual childcare cost inflation"
              value={annualChildcareGrowth}
              onChange={setAnnualChildcareGrowth}
              min={0}
              max={10}
              step={0.5}
              formatValue={(v) => `${v}%`}
            />

            <SliderInput
              label="Years to compare"
              value={yearsToCompare}
              onChange={setYearsToCompare}
              min={1}
              max={10}
              step={1}
              formatValue={(v) => `${v}yr`}
            />
          </div>

          <div className="bg-gradient-to-br from-primary/5 to-primary/0 border border-primary/20 rounded-card p-4 animate-slide-up shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-300" style={{ animationDelay: "275ms" }}>
            <div className="flex items-center gap-2 mb-2">
              <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs text-primary font-medium">Key rules</p>
            </div>
            <ul className="text-xs text-secondary space-y-1.5">
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>You cannot use both schemes for the same childcare costs</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>Tax-Free Childcare: 20% top-up on up to £10,000/child/year</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>Vouchers: tax+NI exempt within your band&apos;s weekly limit</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>Both parents can each receive voucher exemption if both have employers</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>Vouchers are deducted from childcare costs before TFC is calculated</span>
              </li>
            </ul>
          </div>
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {/* Best option highlight */}
          <div
            className={`rounded-card border p-5 text-center animate-slide-up transition-all duration-300 transform hover:-translate-y-0.5 ${
              bestScheme === "both"
                ? "border-green-400/60 bg-gradient-to-br from-green-50 to-green-50/50 shadow-md hover:shadow-lg hover:border-green-400"
                : "border-primary/20 bg-surface shadow-sm hover:shadow-lg hover:border-primary/30"
            }`}
            style={{ animationDelay: "100ms" }}
          >
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-1">
              Recommended Strategy
            </p>
            <p className="font-serif text-2xl text-primary mb-1">{bestSchemeLabel}</p>
            <p className="text-sm text-secondary">
              Save {formatGBP(Math.round(bestSchemeSaving))}/year
            </p>
          </div>

          {/* Three-scheme comparison */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up shadow-sm hover:shadow-lg hover:border-primary/30 transition-all duration-300" style={{ animationDelay: "150ms" }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">
                Annual Savings Comparison
              </p>
            </div>

            {/* Employer Vouchers */}
            <div className={`rounded-card p-3 border transition-all duration-200 group ${bestScheme === "vouchers_only" ? "border-green-400 bg-green-50 shadow-md" : "border-primary/10 bg-primary/5 hover:border-primary/30 hover:shadow-sm"}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-primary group-hover:text-primary/80 transition-colors">Employer Vouchers</p>
                  <p className="text-xs text-secondary">
                    Tax ({taxBand === "basic" ? "20%" : taxBand === "higher" ? "40%" : "45%"}) + NI saved
                  </p>
                </div>
                <span className="text-sm font-bold text-green-700 tabular-nums">
                  {formatGBP(Math.round(voucherTotalAnnualSaving))}
                </span>
              </div>
              <div className="mt-1 text-xs text-secondary">
                <span>Income tax: {formatGBP(Math.round(voucherIncomeTaxSaving))} · NI:{" "}
                  {formatGBP(Math.round(voucherNISaving))}
                </span>
              </div>
            </div>

            {/* Tax-Free Childcare */}
            <div className={`rounded-card p-3 border transition-all duration-200 group ${bestScheme === "tfc_only" ? "border-green-400 bg-green-50 shadow-md" : "border-primary/10 bg-primary/5 hover:border-primary/30 hover:shadow-sm"}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-primary group-hover:text-primary/80 transition-colors">Tax-Free Childcare</p>
                  <p className="text-xs text-secondary">20% government top-up on eligible costs</p>
                </div>
                <span className="text-sm font-bold text-green-700 tabular-nums">
                  {formatGBP(Math.round(tfcTotalAnnualSaving))}
                </span>
              </div>
              <div className="mt-1 text-xs text-secondary">
                <span>
                  {formatGBP(Math.round(tfcTopUp))} on {formatGBP(Math.round(tfcEligibleCost))} eligible spend
                </span>
              </div>
            </div>

            {/* Both Combined */}
            <div className={`rounded-card p-3 border transition-all duration-200 group ${bestScheme === "both" ? "border-green-400 bg-green-50 shadow-md" : "border-primary/10 bg-primary/5 hover:border-primary/30 hover:shadow-sm"}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-primary group-hover:text-primary/80 transition-colors">Both Schemes Combined</p>
                  <p className="text-xs text-secondary">Vouchers + TFC on remaining costs</p>
                </div>
                <span className="text-sm font-bold text-green-700 tabular-nums">
                  {formatGBP(Math.round(combinedTotalAnnualSaving))}
                </span>
              </div>
              <div className="mt-1 text-xs text-secondary">
                <span>
                  Vouchers: {formatGBP(Math.round(annualVoucherBenefit))} · TFC on remainder:{" "}
                  {formatGBP(Math.round(tfcTopUpCombined))}
                </span>
              </div>
            </div>
          </div>

          {/* Annual summary */}
          <div className="animate-slide-up" style={{ animationDelay: "200ms" }}>
            <ResultCard
              label="Best Annual Saving"
              value={formatGBP(Math.round(bestSchemeSaving))}
              sublabel={`on ${formatGBP(Math.round(totalAnnualChildcare))}/year childcare costs`}
              variant="primary"
            />
          </div>

          {/* Multi-year */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up shadow-sm hover:shadow-lg hover:border-primary/30 transition-all duration-300 transform hover:-translate-y-0.5" style={{ animationDelay: "250ms" }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">
                {yearsToCompare}-Year Projection ({annualChildcareGrowth}% inflation)
              </p>
            </div>

            <div className="flex items-start justify-between gap-3 group">
              <span className="text-sm text-secondary group-hover:text-primary transition-colors">Employer vouchers total</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(totalVouchers5yr))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group">
              <span className="text-sm text-secondary group-hover:text-primary transition-colors">Tax-Free Childcare total</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(totalTfc5yr))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group">
              <span className="text-sm text-secondary group-hover:text-primary transition-colors">Both schemes combined total</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">
                {formatGBP(Math.round(totalBoth5yr))}
              </span>
            </div>

            {totalBoth5yr > totalTfc5yr + 500 && totalBoth5yr > totalVouchers5yr + 500 && (
              <div className="bg-green-50 border border-green-300 rounded-card p-3 mt-1 shadow-sm">
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-xs text-green-800">
                    <strong>Using both schemes</strong> saves an extra{" "}
                    {formatGBP(Math.round(Math.max(0, totalBoth5yr - Math.max(totalVouchers5yr, totalTfc5yr))))}{" "}
                    over {yearsToCompare} years vs. the next best option.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Monthly equivalent */}
          <div className="animate-slide-up" style={{ animationDelay: "300ms" }}>
            <ResultCard
              label="Monthly Saving (Best Scheme)"
              value={formatGBP(Math.round(bestSchemeSaving / 12))}
              sublabel={`${formatGBP(Math.round(bestSchemeSaving))}/year`}
              variant="neutral"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
