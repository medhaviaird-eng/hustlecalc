"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2, getMarginalRate, computeEmployeeNI } from "@/lib/uk-tax-engine";
import { STUDENT_LOAN_THRESHOLDS, STUDENT_LOAN_REPAYMENT_RATE, ISA_LIMITS } from "@/lib/uk-tax-data";
import { validateCurrency, clampNumber } from "@/lib/validation";

type StudentLoanPlan = "none" | "plan1" | "plan2" | "plan4" | "postgraduate";
type TaxBand = "basic" | "higher" | "additional";

// Childcare voucher exemptions 2024/25
const VOUCHER_EXEMPTIONS: Record<TaxBand, { weekly: number; annual: number }> = {
  basic: { weekly: 55, annual: 2860 },
  higher: { weekly: 28, annual: 1456 },
  additional: { weekly: 25, annual: 1300 },
};

const NI_SAVING_RATE: Record<TaxBand, number> = {
  basic: 0.1385,
  higher: 0.0285,
  additional: 0.0285,
};

export function UkSalarySacrificeOptimizer() {
  // Core inputs
  const [grossAnnual, setGrossAnnual] = useState(50000);
  const [taxBand, setTaxBand] = useState<TaxBand>("basic");

  // Pension inputs
  const [pensionContribution, setPensionContribution] = useState(0);
  const [employerPensionMatch, setEmployerPensionMatch] = useState(3); // % match

  // Student loan inputs
  const [studentLoanPlan, setStudentLoanPlan] = useState<StudentLoanPlan>("none");
  const [studentLoanBalance, setStudentLoanBalance] = useState(30000);

  // Childcare inputs
  const [annualChildcareCost, setAnnualChildcareCost] = useState(0);
  const [employerVoucherWeekly, setEmployerVoucherWeekly] = useState(0);
  const [usingTaxFreeChildcare, setUsingTaxFreeChildcare] = useState(false);

  // Yearly projection
  const [projectionYears, setProjectionYears] = useState(5);

  // Calculate marginal rate
  const marginalRate = getMarginalRate(grossAnnual - pensionContribution, "england");

  // ===== PENSION CALCULATIONS =====
  const pensionTaxSaving = pensionContribution * marginalRate;
  const pensionNISaving = computeEmployeeNI(grossAnnual) - computeEmployeeNI(grossAnnual - pensionContribution);
  const employerNISavingOnSacrifice = pensionContribution > 0 ? pensionContribution * 0.138 : 0; // Approximate employer NI saving passed as extra contribution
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
  const studentLoanRepaymentRate = studentLoanPlan === "none" ? 0 : studentLoanPlan === "postgraduate" ? 0.07 : STUDENT_LOAN_REPAYMENT_RATE;

  // Without salary sacrifice
  const annualRepaymentWithout = studentLoanPlan === "none" ? 0 :
    Math.max(0, (grossAnnual - studentLoanThreshold) * studentLoanRepaymentRate);

  // With salary sacrifice (lower gross = lower repayment)
  const reducedGross = Math.max(0, grossAnnual - pensionContribution);
  const annualRepaymentWith = studentLoanPlan === "none" ? 0 :
    Math.max(0, (reducedGross - studentLoanThreshold) * studentLoanRepaymentRate);
  const studentLoanMonthlySaving = (annualRepaymentWithout - annualRepaymentWith) / 12;

  // ===== CHILDCARE CALCULATIONS =====
  const voucherExemption = VOUCHER_EXEMPTIONS[taxBand];
  const annualVoucherBenefit = Math.min(employerVoucherWeekly * 52, voucherExemption.annual);
  const voucherTaxSaving = annualVoucherBenefit * (taxBand === "basic" ? 0.20 : taxBand === "higher" ? 0.40 : 0.45);
  const voucherNISaving = annualVoucherBenefit * NI_SAVING_RATE[taxBand];

  // Tax-Free Childcare (20% government top-up on costs up to £10,000/child)
  const tfcEligibleCost = usingTaxFreeChildcare ? Math.min(annualChildcareCost, 10000) : 0;
  const tfcTopUp = tfcEligibleCost * 0.20;

  // Childcare total benefit
  const childcareTaxSaving = voucherTaxSaving;
  const childcareNISaving = voucherNISaving;
  const childcareTotalBenefit = childcareTaxSaving + childcareNISaving + tfcTopUp;

  // ===== COMBINED CALCULATIONS =====
  const totalTaxNISaving = pensionTaxSaving + pensionNISaving + studentLoanMonthlySaving * 12 + childcareTotalBenefit;
  const effectiveCost = pensionRealCost - (studentLoanMonthlySaving * 12);

  // Monthly figures
  const monthlyGross = grossAnnual / 12;
  const monthlyPension = pensionContribution / 12;
  const monthlyStudentLoan = annualRepaymentWithout / 12;
  const monthlyChildcare = annualChildcareCost / 12;
  const monthlyNet = monthlyGross - monthlyPension - monthlyStudentLoan - monthlyChildcare + (tfcTopUp / 12);

  // Marginal rate band info
  const taxBandInfo: Record<TaxBand, { rate: number; label: string }> = {
    basic: { rate: 0.20, label: "Basic Rate (20%)" },
    higher: { rate: 0.40, label: "Higher Rate (40%)" },
    additional: { rate: 0.45, label: "Additional Rate (45%)" },
  };

  // Validate and clamp projection years to prevent excessive loop iterations
  const safeProjectionYears = clampNumber(projectionYears, 1, 50);

  // Simple projection of pension growth
  const projectPensionGrowth = (years: number) => {
    const results = [];
    let fund = pensionContribution + employerContribExtra;
    const growthRate = 0.07; // 7% annual return
    for (let y = 1; y <= years; y++) {
      fund = (fund + pensionContribution + employerContribExtra) * (1 + growthRate);
      results.push({ year: y, fund: Math.round(fund), totalContributed: (pensionContribution + employerContribExtra) * y });
    }
    return results;
  };
  const pensionProjection = useMemo(() => projectPensionGrowth(safeProjectionYears), [safeProjectionYears, pensionContribution, employerContribExtra]);

  return (
    <div className="flex flex-col gap-10">
      {/* Enhanced Header */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-primary/10 p-6 animate-slide-up">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-primary/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shadow-sm border border-primary/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              <path d="M9 13l2 2 4-4" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-0.5">Tax Optimization</p>
            <h2 className="font-serif text-2xl text-primary">Salary Sacrifice Optimizer</h2>
            <p className="text-sm text-secondary mt-0.5">Compare pension, student loan, and childcare salary sacrifice benefits</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          {/* Income Section */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 animate-slide-up">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Income Details</p>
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

          {/* Pension Section */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 animate-slide-up" style={{ animationDelay: '50ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Pension Contribution</p>
            </div>
            <SliderInput
              label="Annual contribution"
              value={pensionContribution}
              onChange={(v) => setPensionContribution(clampNumber(v, 0, 60000))}
              min={0}
              max={60000}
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
            <div className="flex items-start justify-between gap-3 bg-primary/5 rounded-lg p-3">
              <span className="text-xs text-secondary">Tax relief at {taxBandInfo[taxBand].rate * 100}%</span>
              <span className="text-xs font-semibold text-green-700">+{formatGBP(Math.round(pensionTaxSaving))}/yr</span>
            </div>
            <div className="flex items-start justify-between gap-3 bg-primary/5 rounded-lg p-3">
              <span className="text-xs text-secondary">NI savings</span>
              <span className="text-xs font-semibold text-green-700">+{formatGBP(Math.round(pensionNISaving))}/yr</span>
            </div>
          </div>

          {/* Student Loan Section */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 animate-slide-up" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2zM22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Student Loan</p>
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
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-xs text-blue-800">
                    <strong>Threshold:</strong> {studentLoanPlan === "postgraduate" ? "£21,000" : studentLoanPlan === "plan4" ? "£26,944" : studentLoanPlan === "plan2" ? "£27,295" : "£22,015"}/year
                  </p>
                  <p className="text-xs text-blue-800 mt-1">
                    <strong>Repayment:</strong> {studentLoanPlan === "postgraduate" ? "6%" : "9%"} of income above threshold
                  </p>
                </div>
                {pensionContribution > 0 && (
                  <div className="flex items-start justify-between gap-3 bg-green-50 border border-green-200 rounded-lg p-3">
                    <span className="text-xs text-green-800">NI/loan saving from sacrifice</span>
                    <span className="text-xs font-semibold text-green-700">+{formatGBP(Math.round(studentLoanMonthlySaving * 12))}/yr</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Childcare Section */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 animate-slide-up" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Childcare</p>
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
                className="w-4 h-4 rounded border-primary/30 text-primary focus:ring-primary"
              />
              <label htmlFor="tfc" className="text-sm text-secondary">Using Tax-Free Childcare (20% top-up)</label>
            </div>
            {annualChildcareCost > 0 && (
              <div className="flex items-start justify-between gap-3 bg-primary/5 rounded-lg p-3">
                <span className="text-xs text-secondary">Total childcare benefit</span>
                <span className="text-xs font-semibold text-green-700">+{formatGBP(Math.round(childcareTotalBenefit))}/yr</span>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="hover:scale-[1.02] transition-transform duration-200">
            <ResultCard
              label="Total Annual Benefit"
              value={formatGBP(Math.round(totalTaxNISaving))}
              sublabel={`From salary sacrifice schemes`}
              variant="primary"
            />
          </div>

          <div className="hover:scale-[1.02] transition-transform duration-200">
            <ResultCard
              label="Net Monthly Take-Home"
              value={formatGBP2(Math.round(monthlyNet))}
              sublabel={`After all contributions`}
              variant="accent"
            />
          </div>

          {/* Breakdown Card */}
          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:scale-[1.01] hover:shadow-md transition-all duration-200" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M9 7h6M9 11h6M9 15h4" />
                <rect x="3" y="3" width="18" height="18" rx="2" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Savings Breakdown</p>
            </div>

            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all">
              <span className="text-sm text-secondary">Pension tax relief</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">+{formatGBP(Math.round(pensionTaxSaving))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all">
              <span className="text-sm text-secondary">Pension NI saving</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">+{formatGBP(Math.round(pensionNISaving))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all">
              <span className="text-sm text-secondary">Student loan reduction</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">+{formatGBP(Math.round(studentLoanMonthlySaving * 12))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all">
              <span className="text-sm text-secondary">Childcare vouchers tax-free</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">+{formatGBP(Math.round(childcareTaxSaving))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all">
              <span className="text-sm text-secondary">Childcare NI saving</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">+{formatGBP(Math.round(childcareNISaving))}</span>
            </div>
            {tfcTopUp > 0 && (
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all">
                <span className="text-sm text-secondary">Tax-Free Childcare top-up</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">+{formatGBP(Math.round(tfcTopUp))}</span>
              </div>
            )}

            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total annual benefit</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(totalTaxNISaving))}</span>
            </div>
          </div>

          {/* Monthly Breakdown */}
          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:scale-[1.01] hover:shadow-md transition-all duration-200" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Monthly Breakdown</p>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross monthly</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(monthlyGross)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Pension contribution</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP2(monthlyPension)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Student loan</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP2(monthlyStudentLoan)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Childcare costs</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP2(monthlyChildcare)}</span>
            </div>
            {tfcTopUp > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">TFC top-up (monthly)</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">+{formatGBP2(tfcTopUp / 12)}</span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net monthly</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP2(Math.round(monthlyNet))}</span>
            </div>
          </div>

          {/* Pension Projection */}
          {pensionContribution > 0 && (
            <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:scale-[1.01] hover:shadow-md transition-all duration-200" style={{ animationDelay: '200ms' }}>
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                  <polyline points="16 7 22 7 22 13" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Pension Projection ({projectionYears}yr)</p>
              </div>
              {pensionProjection.map((p) => (
                <div key={p.year} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">Year {p.year}</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(p.fund)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
