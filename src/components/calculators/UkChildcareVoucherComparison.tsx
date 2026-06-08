"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { UK_INCOME_TAX_BANDS, NI_BANDS, EMPLOYER_NI_BANDS, CHILDCARE_VOUCHER_LIMITS, TAX_FREE_CHILDCARE } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

type TaxBand = "basic" | "higher" | "additional";
type SchemeOption = "vouchers_only" | "tfc_only" | "both";

const TAX_BAND_OPTIONS = [
  { value: "basic", label: `Basic rate (${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}%)` },
  { value: "higher", label: `Higher rate (${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}%)` },
  { value: "additional", label: `Additional rate (${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}%)` },
];

const VOUCHER_EXEMPTIONS: Record<TaxBand, { weekly: number; annual: number }> = {
  basic: { weekly: CHILDCARE_VOUCHER_LIMITS.basic, annual: CHILDCARE_VOUCHER_LIMITS.basic * 52 },
  higher: { weekly: CHILDCARE_VOUCHER_LIMITS.higher, annual: CHILDCARE_VOUCHER_LIMITS.higher * 52 },
  additional: { weekly: CHILDCARE_VOUCHER_LIMITS.additional, annual: CHILDCARE_VOUCHER_LIMITS.additional * 52 },
};

// Combined NI saving: employee (6%) + employer (13.8%) = 19.8% basic, 15.8% higher/additional
const NI_SAVING_RATE: Record<TaxBand, number> = {
  basic: NI_BANDS.rate + EMPLOYER_NI_BANDS.rate,
  higher: NI_BANDS.upperRate + EMPLOYER_NI_BANDS.rate,
  additional: NI_BANDS.upperRate + EMPLOYER_NI_BANDS.rate,
};

export function UkChildcareVoucherComparison() {
  const [annualChildcareCost, setAnnualChildcareCost] = useState(12000);
  const [numChildren, setNumChildren] = useState(1);
  const [taxBand, setTaxBand] = useState<TaxBand>("higher");
  const [employerVoucherWeekly, setEmployerVoucherWeekly] = useState(55);
  const [annualChildcareGrowth, setAnnualChildcareGrowth] = useState(3);
  const [yearsToCompare, setYearsToCompare] = useState(5);

  const voucherExemption = VOUCHER_EXEMPTIONS[taxBand];
  const niSavingRate = NI_SAVING_RATE[taxBand];

  const annualVoucherBenefit = Math.min(employerVoucherWeekly * 52, voucherExemption.annual);
  const voucherIncomeTaxSaving = annualVoucherBenefit * (taxBand === "basic" ? UK_INCOME_TAX_BANDS.basicRate.rate : taxBand === "higher" ? UK_INCOME_TAX_BANDS.higherRate.rate : UK_INCOME_TAX_BANDS.additionalRate.rate);
  const voucherNISaving = annualVoucherBenefit * niSavingRate;
  const voucherTotalAnnualSaving = voucherIncomeTaxSaving + voucherNISaving;

  const tfcEligibleCost = Math.min(annualChildcareCost, TAX_FREE_CHILDCARE.maxAnnualCostPerChild * numChildren);
  const tfcTopUp = tfcEligibleCost * UK_INCOME_TAX_BANDS.basicRate.rate;
  const tfcTotalAnnualSaving = tfcTopUp;

  const costsCoveredByVouchers = annualVoucherBenefit;
  const costsRemainingForTfc = Math.max(0, annualChildcareCost - costsCoveredByVouchers);
  const tfcEligibleCostCombined = Math.min(costsRemainingForTfc, TAX_FREE_CHILDCARE.maxAnnualCostPerChild * numChildren);
  const tfcTopUpCombined = tfcEligibleCostCombined * UK_INCOME_TAX_BANDS.basicRate.rate;
  const combinedTotalAnnualSaving = voucherTotalAnnualSaving + tfcTopUpCombined;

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

  const projectYearSaving = (baseAnnual: number, year: number) => {
    return baseAnnual * Math.pow(1 + annualChildcareGrowth / 100, year - 1);
  };

  const years = Array.from({ length: yearsToCompare }, (_, i) => i + 1);
  const totalVouchers5yr = years.reduce((sum, y) => sum + projectYearSaving(voucherTotalAnnualSaving, y), 0);
  const totalTfc5yr = years.reduce((sum, y) => sum + projectYearSaving(tfcTotalAnnualSaving, y), 0);
  const totalBoth5yr = years.reduce((sum, y) => sum + projectYearSaving(combinedTotalAnnualSaving, y), 0);

  const totalAnnualChildcare = annualChildcareCost * numChildren;

  const resultsSummary = `Childcare: ${formatGBP(annualChildcareCost)}/yr | Children: ${numChildren} | Tax band: ${taxBand} | Best scheme: ${bestSchemeLabel} | Saving: ${formatGBP(Math.round(bestSchemeSaving))}/yr`;

  return (
    <>
      <CalculatorActions calculatorName="Childcare Voucher" resultsSummary={resultsSummary} />
      <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-rose)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-rose)]10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-rose)]30 rounded-full" />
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
              <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Childcare Voucher Comparison</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Employer vouchers vs. Tax-Free Childcare — which saves you more?</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Annual childcare cost (per child)"
            prefix="£"
            value={annualChildcareCost > 0 ? annualChildcareCost.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAnnualChildcareCost(Number(raw) || 0);
            }}
            helper={numChildren > 1 ? `Total across all children: ${formatGBP(annualChildcareCost * numChildren)}/year` : undefined}
          />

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

          <SelectField
            label="Your tax band"
            value={taxBand}
            onChange={(e) => setTaxBand(e.target.value as TaxBand)}
            options={TAX_BAND_OPTIONS}
            helper={
              taxBand === "basic"
                ? `Voucher exemption: £${CHILDCARE_VOUCHER_LIMITS.basic}/week (£${CHILDCARE_VOUCHER_LIMITS.basic * 52}/year)`
                : taxBand === "higher"
                ? `Voucher exemption: £${CHILDCARE_VOUCHER_LIMITS.higher}/week (£${CHILDCARE_VOUCHER_LIMITS.higher * 52}/year)`
                : `Voucher exemption: £${CHILDCARE_VOUCHER_LIMITS.additional}/week (£${CHILDCARE_VOUCHER_LIMITS.additional * 52}/year)`
            }
          />

          <SliderInput
            label="Employer voucher contribution (weekly)"
            value={employerVoucherWeekly}
            onChange={setEmployerVoucherWeekly}
            min={0}
            max={55}
            step={1}
            formatValue={(v) => `£${v}/week`}
          />

          {employerVoucherWeekly > voucherExemption.weekly && (
            <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4 hover:shadow-md hover:bg-[var(--color-warning)]/10 transition-all">
              <div className="flex items-start gap-2">
                <svg className="w-4 h-4 text-[var(--color-warning)] mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                  <strong>Above exemption:</strong> The first {formatGBP(voucherExemption.weekly * 52)}/year is tax and NI-free. Amounts above this are treated as taxable income and attract full tax and NI — consider limiting to the exemption amount.
                </p>
              </div>
            </div>
          )}

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4 hover:shadow-lg hover:border-[var(--color-primary)]/30 transition-all">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Multi-Year Projection</p>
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

          <div className="bg-gradient-to-br from-[var(--color-primary)]/5 to-[var(--color-primary)]/0 border border-[var(--color-primary)]/20 rounded-card p-4 hover:shadow-md hover:border-[var(--color-primary)]/30 transition-all">
            <div className="flex items-center gap-2 mb-2">
              <svg className="w-4 h-4 text-[var(--color-text-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs text-[var(--color-text-primary)] font-medium">Key rules</p>
            </div>
            <ul className="text-xs text-[var(--color-text-secondary)] space-y-1.5">
              <li className="flex items-start gap-2"><span className="text-[var(--color-text-primary)] mt-0.5">•</span><span>You cannot use both schemes for the same childcare costs</span></li>
              <li className="flex items-start gap-2"><span className="text-[var(--color-text-primary)] mt-0.5">•</span><span>Tax-Free Childcare: 20% top-up on up to {formatGBP(TAX_FREE_CHILDCARE.maxAnnualCostPerChild)}/child/year</span></li>
              <li className="flex items-start gap-2"><span className="text-[var(--color-text-primary)] mt-0.5">•</span><span>Vouchers: tax+NI exempt within your band's weekly limit</span></li>
              <li className="flex items-start gap-2"><span className="text-[var(--color-text-primary)] mt-0.5">•</span><span>Both parents can each receive voucher exemption if both have employers</span></li>
              <li className="flex items-start gap-2"><span className="text-[var(--color-text-primary)] mt-0.5">•</span><span>Vouchers are deducted from childcare costs before TFC is calculated</span></li>
            </ul>
          </div>
        </>
      }
      right={
        <>
          <div className={`rounded-card border p-5 text-center transition-all ${bestScheme === "both" ? "border-[var(--color-success)]/60 bg-[var(--color-success)]/10 shadow-md hover:shadow-lg hover:border-[var(--color-success)]/60" : "border-[var(--color-primary)]/20 bg-[var(--color-surface)] shadow-sm hover:shadow-lg hover:border-[var(--color-primary)]/30"}`}>
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-1">Recommended Strategy</p>
            <p className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">{bestSchemeLabel}</p>
            <p className="text-sm text-[var(--color-text-secondary)]">Save {formatGBP(Math.round(bestSchemeSaving))}/year</p>
          </div>

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/30 transition-all">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Annual Savings Comparison</p>
            </div>

            {[
              { scheme: "vouchers_only" as SchemeOption, label: "Employer Vouchers", sublabel: `Tax (${taxBand === "basic" ? `${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}%` : taxBand === "higher" ? `${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}%` : `${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}%`}) + NI saved`, saving: voucherTotalAnnualSaving, detail: `Income tax: ${formatGBP(Math.round(voucherIncomeTaxSaving))} · NI: ${formatGBP(Math.round(voucherNISaving))}` },
              { scheme: "tfc_only" as SchemeOption, label: "Tax-Free Childcare", sublabel: `${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}% government top-up on eligible costs`, saving: tfcTotalAnnualSaving, detail: `${formatGBP(Math.round(tfcTopUp))} on ${formatGBP(Math.round(tfcEligibleCost))} eligible spend` },
              { scheme: "both" as SchemeOption, label: "Both Schemes Combined", sublabel: "Vouchers + TFC on remaining costs", saving: combinedTotalAnnualSaving, detail: `Vouchers: ${formatGBP(Math.round(annualVoucherBenefit))} · TFC on remainder: ${formatGBP(Math.round(tfcTopUpCombined))}` },
            ].map(({ scheme, label, sublabel, saving, detail }) => (
              <div key={scheme} className={`rounded-card p-3 border transition-all ${bestScheme === scheme ? "border-[var(--color-success)]/40 bg-[var(--color-success)]/10 shadow-md" : "border-[var(--color-primary)]/10 bg-[var(--color-primary)]/5 hover:border-[var(--color-primary)]/30 hover:shadow-sm"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-text-primary)]">{label}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">{sublabel}</p>
                  </div>
                  <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">{formatGBP(Math.round(saving))}</span>
                </div>
                <div className="mt-1 text-xs text-[var(--color-text-secondary)]"><span>{detail}</span></div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Best Annual Saving"
              value={formatGBP(Math.round(bestSchemeSaving))}
              sublabel={`on ${formatGBP(Math.round(totalAnnualChildcare))}/year childcare costs`}
              variant="primary"
            />
          </div>

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/30 transition-all">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">{yearsToCompare}-Year Projection ({annualChildcareGrowth}% inflation)</p>
            </div>
            {[
              { label: "Employer vouchers total", value: totalVouchers5yr },
              { label: "Tax-Free Childcare total", value: totalTfc5yr },
              { label: "Both schemes combined total", value: totalBoth5yr, bold: true },
            ].map(({ label, value, bold }) => (
              <div key={label} className={`flex items-start justify-between gap-3 group ${bold ? "border-t border-[var(--color-primary)]/10 pt-3" : ""}`}>
                <span className="text-sm text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] transition-colors">{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${bold ? "font-bold text-[var(--color-success)]" : "text-[var(--color-text-primary)]"}`}>{formatGBP(Math.round(value))}</span>
              </div>
            ))}
            {totalBoth5yr > totalTfc5yr + 500 && totalBoth5yr > totalVouchers5yr + 500 && (
              <div className="bg-[var(--color-success)]/10 border border-[var(--color-success)]/40 rounded-card p-3 mt-1 shadow-sm">
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-[var(--color-success)] mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-xs text-[var(--color-success)]">
                    <strong>Using both schemes</strong> saves an extra {formatGBP(Math.round(Math.max(0, totalBoth5yr - Math.max(totalVouchers5yr, totalTfc5yr))))} over {yearsToCompare} years vs. the next best option.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 p-6">
            <ResultCard
              label="Monthly Saving (Best Scheme)"
              value={formatGBP(Math.round(bestSchemeSaving / 12))}
              sublabel={`${formatGBP(Math.round(bestSchemeSaving))}/year`}
              variant="neutral"
            />
          </div>
        </>
      }
    />
    </>
  );
}
