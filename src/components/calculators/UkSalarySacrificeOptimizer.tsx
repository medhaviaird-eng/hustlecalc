"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { CalculatorShell } from "@/components/CalculatorShell";
import { formatGBP, formatGBP2, getMarginalRate, computeEmployeeNI } from "@/lib/uk-tax-engine";
import { STUDENT_LOAN_THRESHOLDS, STUDENT_LOAN_REPAYMENT_RATE, POSTGRADUATE_LOAN_REPAYMENT_RATE, NI_BANDS, EMPLOYER_NI_BANDS, UK_INCOME_TAX_BANDS, PENSION_ANNUAL_ALLOWANCE, MISC_RATES, CHILDCARE_VOUCHER_LIMITS } from "@/lib/uk-tax-data";
import { validateCurrency, clampNumber } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";

type StudentLoanPlan = "none" | "plan1" | "plan2" | "plan4" | "postgraduate";
type TaxBand = "basic" | "higher" | "additional";

// Childcare voucher exemptions 2026-27 (frozen since 2024-25)
const VOUCHER_EXEMPTIONS: Record<TaxBand, { weekly: number; annual: number }> = {
  basic: { weekly: CHILDCARE_VOUCHER_LIMITS.basic, annual: CHILDCARE_VOUCHER_LIMITS.basic * 52 },
  higher: { weekly: CHILDCARE_VOUCHER_LIMITS.higher, annual: CHILDCARE_VOUCHER_LIMITS.higher * 52 },
  additional: { weekly: CHILDCARE_VOUCHER_LIMITS.additional, annual: CHILDCARE_VOUCHER_LIMITS.additional * 52 },
};

// Combined NI saving from salary sacrifice: employee (6%) + employer (13.8%) = 19.8% for basic, 15.8% for higher/additional
const NI_SAVING_RATE: Record<TaxBand, number> = {
  basic: NI_BANDS.rate + EMPLOYER_NI_BANDS.rate,  // 0.06 + 0.138 = 0.198 (2026-27)
  higher: NI_BANDS.upperRate + EMPLOYER_NI_BANDS.rate,  // 0.02 + 0.138 = 0.158 (2026-27)
  additional: NI_BANDS.upperRate + EMPLOYER_NI_BANDS.rate,  // same as higher for additional
};

export function UkSalarySacrificeOptimizer() {
  // Core inputs
  const [grossAnnual, setGrossAnnual] = useState(50000);
  const [taxBand, setTaxBand] = useState<TaxBand>("basic");

  // Pension inputs
  const [pensionContribution, setPensionContribution] = useState(0);
  const [employerPensionMatch, setEmployerPensionMatch] = useState(3);

  // Student loan inputs
  const [studentLoanPlan, setStudentLoanPlan] = useState<StudentLoanPlan>("none");
  const [studentLoanBalance, setStudentLoanBalance] = useState(30000);

  // Childcare inputs
  const [annualChildcareCost, setAnnualChildcareCost] = useState(0);
  const [employerVoucherWeekly, setEmployerVoucherWeekly] = useState(0);
  const [usingTaxFreeChildcare, setUsingTaxFreeChildcare] = useState(false);

  // Yearly projection
  const [projectionYears, setProjectionYears] = useState(5);

  // Calculate marginal rate using client-side computation
  const marginalRate = getMarginalRate(grossAnnual - pensionContribution, "england");

  // ===== PENSION CALCULATIONS =====
  const pensionTaxSaving = pensionContribution * marginalRate;
  const pensionNISaving = computeEmployeeNI(grossAnnual) - computeEmployeeNI(grossAnnual - pensionContribution);
  const employerNISavingOnSacrifice = pensionContribution > 0 ? pensionContribution * EMPLOYER_NI_BANDS.rate : 0;
  const pensionRealCost = Math.max(0, pensionContribution - pensionTaxSaving - pensionNISaving);
  const employerContribExtra = grossAnnual * (employerPensionMatch / 100) * (pensionContribution > 0 ? 1 : 0);

  // ===== STUDENT LOAN CALCULATIONS =====
  const studentLoanThresholds: Record<StudentLoanPlan, number> = {
    none: Infinity,
    plan1: STUDENT_LOAN_THRESHOLDS.plan1,
    plan2: STUDENT_LOAN_THRESHOLDS.plan2,
    plan4: STUDENT_LOAN_THRESHOLDS.plan4,
    postgraduate: STUDENT_LOAN_THRESHOLDS.postgraduate,
  };
  const studentLoanThreshold = studentLoanThresholds[studentLoanPlan];
  const studentLoanRepaymentRate = studentLoanPlan === "none"
    ? 0
    : studentLoanPlan === "postgraduate"
    ? POSTGRADUATE_LOAN_REPAYMENT_RATE
    : STUDENT_LOAN_REPAYMENT_RATE;

  // Without salary sacrifice
  const annualRepaymentWithout = studentLoanPlan === "none" ? 0
    : Math.max(0, (grossAnnual - studentLoanThreshold) * studentLoanRepaymentRate);

  // With salary sacrifice (lower gross = lower repayment)
  const reducedGross = Math.max(0, grossAnnual - pensionContribution);
  const annualRepaymentWith = studentLoanPlan === "none" ? 0
    : Math.max(0, (reducedGross - studentLoanThreshold) * studentLoanRepaymentRate);
  const studentLoanMonthlySaving = (annualRepaymentWithout - annualRepaymentWith) / 12;

  // ===== CHILDCARE CALCULATIONS =====
  const voucherExemption = VOUCHER_EXEMPTIONS[taxBand as keyof typeof VOUCHER_EXEMPTIONS];
  const annualVoucherBenefit = Math.min(employerVoucherWeekly * 52, voucherExemption.annual);
  const voucherTaxSaving = annualVoucherBenefit * (taxBand === "basic" ? UK_INCOME_TAX_BANDS.basicRate.rate : taxBand === "higher" ? UK_INCOME_TAX_BANDS.higherRate.rate : UK_INCOME_TAX_BANDS.additionalRate.rate);
  const voucherNISaving = annualVoucherBenefit * NI_SAVING_RATE[taxBand as keyof typeof NI_SAVING_RATE];

  // Tax-Free Childcare (20% government top-up on costs up to £10,000/child)
  const tfcEligibleCost = usingTaxFreeChildcare ? Math.min(annualChildcareCost, 10000) : 0;
  const tfcTopUp = tfcEligibleCost * UK_INCOME_TAX_BANDS.basicRate.rate;

  // Childcare total benefit
  const childcareTotalBenefit = voucherTaxSaving + voucherNISaving + tfcTopUp;

  // ===== COMBINED CALCULATIONS =====
  const totalTaxNISaving = pensionTaxSaving + pensionNISaving + studentLoanMonthlySaving * 12 + childcareTotalBenefit;

  // Monthly figures
  const monthlyGross = grossAnnual / 12;
  const monthlyPension = pensionContribution / 12;
  const monthlyStudentLoan = annualRepaymentWithout / 12;
  const monthlyChildcare = annualChildcareCost / 12;
  const monthlyNet = monthlyGross - monthlyPension - monthlyStudentLoan - monthlyChildcare + (tfcTopUp / 12);

  // Marginal rate band info
  const taxBandInfo: Record<TaxBand, { rate: number; label: string }> = {
    basic: { rate: UK_INCOME_TAX_BANDS.basicRate.rate, label: `Basic Rate (${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}%)` },
    higher: { rate: UK_INCOME_TAX_BANDS.higherRate.rate, label: `Higher Rate (${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}%)` },
    additional: { rate: UK_INCOME_TAX_BANDS.additionalRate.rate, label: `Additional Rate (${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}%)` },
  };

  // Validate and clamp projection years
  const safeProjectionYears = clampNumber(projectionYears, 1, 50);

  // Simple projection of pension growth
  const projectPensionGrowth = (years: number) => {
    const results = [];
    let fund = pensionContribution + employerContribExtra;
    const growthRate = MISC_RATES.pensionProjectionGrowthRate;
    for (let y = 1; y <= years; y++) {
      fund = (fund + pensionContribution + employerContribExtra) * (1 + growthRate);
      results.push({ year: y, fund: Math.round(fund), totalContributed: (pensionContribution + employerContribExtra) * y });
    }
    return results;
  };
  const pensionProjection = useMemo(() => projectPensionGrowth(safeProjectionYears), [safeProjectionYears, pensionContribution, employerContribExtra]);

  // ===== LEFT COLUMN SECTIONS =====
  const incomeSection = (
    <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
        </svg>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Income Details</p>
      </div>
      <InputField
        label="Gross annual salary"
        prefix="£"
        value={grossAnnual.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9]/g, "");
          setGrossAnnual(validateCurrency(Number(raw) || 0));
        }}
      />
      <SelectField
        label="Income tax band"
        value={taxBand}
        onChange={(e) => setTaxBand(e.target.value as TaxBand)}
        options={[
          { value: "basic", label: "Basic rate (20%)" },
          { value: "higher", label: "Higher rate (40%)" },
          { value: "additional", label: "Additional rate (45%)" },
        ]}
      />
    </div>
  );

  const pensionSection = (
    <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
          <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Pension Contribution</p>
      </div>
      <SliderInput
        label="Annual contribution"
        value={pensionContribution}
        onChange={(v) => setPensionContribution(clampNumber(v, 0, PENSION_ANNUAL_ALLOWANCE))}
        min={0}
        max={PENSION_ANNUAL_ALLOWANCE}
        step={500}
        formatValue={(v) => `£${v.toLocaleString()}`}
      />
      <SliderInput
        label="Employer match (%)"
        value={employerPensionMatch}
        onChange={(v) => setEmployerPensionMatch(clampNumber(v, 0, 15))}
        min={0}
        max={15}
        step={1}
        formatValue={(v) => `${v}%`}
      />
      <div className="flex items-start justify-between gap-3 bg-[var(--color-primary)]/5 rounded-lg p-3">
        <span className="text-xs text-[var(--color-text-secondary)]">Tax relief at {(taxBandInfo[taxBand as keyof typeof taxBandInfo]?.rate ?? UK_INCOME_TAX_BANDS.basicRate.rate) * 100}%</span>
        <span className="text-xs font-semibold text-[var(--color-success)]">+{formatGBP(Math.round(pensionTaxSaving))}/yr</span>
      </div>
      <div className="flex items-start justify-between gap-3 bg-[var(--color-primary)]/5 rounded-lg p-3">
        <span className="text-xs text-[var(--color-text-secondary)]">NI savings</span>
        <span className="text-xs font-semibold text-[var(--color-success)]">+{formatGBP(Math.round(pensionNISaving))}/yr</span>
      </div>
    </div>
  );

  const studentLoanThresholdLabels: Record<StudentLoanPlan, string> = {
    none: "",
    plan1: `${formatGBP(STUDENT_LOAN_THRESHOLDS.plan1)}/year`,
    plan2: `${formatGBP(STUDENT_LOAN_THRESHOLDS.plan2)}/year`,
    plan4: `${formatGBP(STUDENT_LOAN_THRESHOLDS.plan4)}/year`,
    postgraduate: `${formatGBP(STUDENT_LOAN_THRESHOLDS.postgraduate)}/year`,
  };

  const studentLoanRepaymentLabels: Record<StudentLoanPlan, string> = {
    none: "",
    plan1: `${(STUDENT_LOAN_REPAYMENT_RATE * 100).toFixed(0)}%`,
    plan2: `${(STUDENT_LOAN_REPAYMENT_RATE * 100).toFixed(0)}%`,
    plan4: `${(STUDENT_LOAN_REPAYMENT_RATE * 100).toFixed(0)}%`,
    postgraduate: `${(POSTGRADUATE_LOAN_REPAYMENT_RATE * 100).toFixed(0)}%`,
  };

  const studentLoanSection = (
    <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
          <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2zM22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
        </svg>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Student Loan</p>
      </div>
      <SelectField
        label="Loan plan"
        value={studentLoanPlan}
        onChange={(e) => setStudentLoanPlan(e.target.value as StudentLoanPlan)}
        options={[
          { value: "none", label: "No student loan" },
          { value: "plan1", label: "Plan 1" },
          { value: "plan2", label: "Plan 2" },
          { value: "plan4", label: "Plan 4 (Scotland)" },
          { value: "postgraduate", label: "Postgraduate loan" },
        ]}
      />
      {studentLoanPlan !== "none" && (
        <>
          <InputField
            label="Outstanding balance"
            prefix="£"
            value={studentLoanBalance.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setStudentLoanBalance(validateCurrency(Number(raw) || 0));
            }}
          />
          <div className="bg-[var(--color-info)]/10 border border-[var(--color-info)]/30 rounded-lg p-3">
            <p className="text-xs text-[var(--color-info)]">
              <strong>Threshold:</strong> {studentLoanThresholdLabels[studentLoanPlan as keyof typeof studentLoanThresholdLabels]}/year
            </p>
            <p className="text-xs text-[var(--color-info)] mt-1">
              <strong>Repayment:</strong> {studentLoanRepaymentLabels[studentLoanPlan as keyof typeof studentLoanRepaymentLabels]} of income above threshold
            </p>
          </div>
          {pensionContribution > 0 && (
            <div className="flex items-start justify-between gap-3 bg-[var(--color-success)]/10 border border-[var(--color-success)]/30 rounded-lg p-3">
              <span className="text-xs text-[var(--color-success)]">NI/loan saving from sacrifice</span>
              <span className="text-xs font-semibold text-[var(--color-success)]">+{formatGBP(Math.round(studentLoanMonthlySaving * 12))}/yr</span>
            </div>
          )}
        </>
      )}
    </div>
  );

  const childcareSection = (
    <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
          <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
        </svg>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Childcare</p>
      </div>
      <SliderInput
        label="Annual childcare cost"
        value={annualChildcareCost}
        onChange={(v) => setAnnualChildcareCost(clampNumber(v, 0, 50000))}
        min={0}
        max={50000}
        step={500}
        formatValue={(v) => `£${v.toLocaleString()}`}
      />
      <SliderInput
        label="Employer vouchers (weekly)"
        value={employerVoucherWeekly}
        onChange={(v) => setEmployerVoucherWeekly(clampNumber(v, 0, 55))}
        min={0}
        max={55}
        step={1}
        formatValue={(v) => v === 0 ? "None" : `£${v}/week`}
      />
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id="tfc"
          checked={usingTaxFreeChildcare}
          onChange={(e) => setUsingTaxFreeChildcare(e.target.checked)}
          className="w-4 h-4 rounded border-[var(--color-primary)]/30 text-[var(--color-text-primary)] focus-visible:ring-[var(--color-primary)]"
        />
        <label htmlFor="tfc" className="text-sm text-[var(--color-text-secondary)]">Using Tax-Free Childcare (20% top-up)</label>
      </div>
      {annualChildcareCost > 0 && (
        <div className="flex items-start justify-between gap-3 bg-[var(--color-primary)]/5 rounded-lg p-3">
          <span className="text-xs text-[var(--color-text-secondary)]">Total childcare benefit</span>
          <span className="text-xs font-semibold text-[var(--color-success)]">+{formatGBP(Math.round(childcareTotalBenefit))}/yr</span>
        </div>
      )}
    </div>
  );

  // ===== RIGHT COLUMN SECTIONS =====
  const savingsBreakdownItems = [
    { label: "Pension tax relief", value: pensionTaxSaving },
    { label: "Pension NI saving", value: pensionNISaving },
    { label: "Student loan reduction", value: studentLoanMonthlySaving * 12 },
    { label: "Childcare vouchers tax-free", value: childcareTotalBenefit > 0 ? voucherTaxSaving : 0 },
    { label: "Childcare NI saving", value: childcareTotalBenefit > 0 ? voucherNISaving : 0 },
  ];

  const monthlyBreakdownItems = [
    { label: "Gross monthly", value: monthlyGross, color: "text-[var(--color-text-primary)]" },
    { label: "Pension contribution", value: -monthlyPension, color: "text-[var(--color-error)]" },
    { label: "Student loan", value: -monthlyStudentLoan, color: "text-[var(--color-error)]" },
    { label: "Childcare costs", value: -monthlyChildcare, color: "text-[var(--color-error)]" },
  ];

  const savingsBreakdownCard = (
    <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:scale-[1.01] hover:shadow-md transition-all duration-200">
      <div className="flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
          <path d="M9 7h6M9 11h6M9 15h4" />
          <rect x="3" y="3" width="18" height="18" rx="2" />
        </svg>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Savings Breakdown</p>
      </div>

      {savingsBreakdownItems.map((item, i) => (
        <div key={i} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded-lg transition-all">
          <span className="text-sm text-[var(--color-text-secondary)]">{item.label}</span>
          <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">+{formatGBP(Math.round(item.value))}</span>
        </div>
      ))}
      {tfcTopUp > 0 && (
        <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded-lg transition-all">
          <span className="text-sm text-[var(--color-text-secondary)]">Tax-Free Childcare top-up</span>
          <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">+{formatGBP(Math.round(tfcTopUp))}</span>
        </div>
      )}

      <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
        <span className="text-sm font-semibold text-[var(--color-text-primary)]">Total annual benefit</span>
        <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">{formatGBP(Math.round(totalTaxNISaving))}</span>
      </div>
    </div>
  );

  const monthlyBreakdownCard = (
    <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:scale-[1.01] hover:shadow-md transition-all duration-200">
      <div className="flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Monthly Breakdown</p>
      </div>
      {monthlyBreakdownItems.map((item, i) => (
        <div key={i} className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">{item.label}</span>
          <span className={`text-sm font-semibold tabular-nums ${item.color}`}>{formatGBP2(item.value)}</span>
        </div>
      ))}
      {tfcTopUp > 0 && (
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">TFC top-up (monthly)</span>
          <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">+{formatGBP2(tfcTopUp / 12)}</span>
        </div>
      )}
      <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
        <span className="text-sm font-semibold text-[var(--color-text-primary)]">Net monthly</span>
        <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">{formatGBP2(Math.round(monthlyNet))}</span>
      </div>
    </div>
  );

  const pensionProjectionCard = pensionContribution > 0 ? (
    <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:scale-[1.01] hover:shadow-md transition-all duration-200">
      <div className="flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
          <polyline points="16 7 22 7 22 13" />
        </svg>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Pension Projection ({projectionYears}yr)</p>
      </div>
      {pensionProjection.map((p) => (
        <div key={p.year} className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Year {p.year}</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(p.fund)}</span>
        </div>
      ))}
    </div>
  ) : null;

  const resultsSummary = `Gross: £${grossAnnual.toLocaleString()} | Benefit: ${formatGBP(Math.round(totalTaxNISaving))}/yr | Marginal: ${marginalRate}%`;

  // ===== HEADER =====
  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
            <path d="M9 13l2 2 4-4" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Tax Optimization</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Salary Sacrifice Optimizer</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Compare pension, student loan, and childcare salary sacrifice benefits</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <CalculatorActions calculatorName="UK Salary Sacrifice Optimizer" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={header}
        left={[incomeSection, pensionSection, studentLoanSection, childcareSection]}
        right={[
        <div key="result-cards" className="flex flex-col gap-4">
          <div className="hover:scale-[1.02] transition-transform duration-200">
            <ResultCard
              label="Total Annual Benefit"
              value={formatGBP(Math.round(totalTaxNISaving))}
              sublabel="From salary sacrifice schemes"
              variant="primary"
            />
          </div>
          <div className="hover:scale-[1.02] transition-transform duration-200">
            <ResultCard
              label="Net Monthly Take-Home"
              value={formatGBP2(Math.round(monthlyNet))}
              sublabel="After all contributions"
              variant="accent"
            />
          </div>
        </div>,
        savingsBreakdownCard,
        monthlyBreakdownCard,
        pensionProjectionCard,
      ].filter(Boolean)}
    />
    </>
  );
}
