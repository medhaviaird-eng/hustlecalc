// src/lib/uk-tax-engine.ts
import { UK_INCOME_TAX_BANDS, SCOTTISH_TAX_BANDS, NI_BANDS, STUDENT_LOAN_THRESHOLDS, EMPLOYER_NI_BANDS } from './uk-tax-data';

export type Country = 'england' | 'scotland' | 'wales' | 'northern_ireland';
export type StudentLoanPlan = 'none' | 'plan1' | 'plan2' | 'plan4' | 'postgraduate';

export interface UkTaxInput {
  grossAnnual: number;
  country: Country;
  studentLoanPlan: StudentLoanPlan;
  pensionContributionAnnual: number;
  salarySacrificeAnnual: number;
  giftAidAnnual: number;
}

export function getPersonalAllowance(taxableIncome: number): number {
  const PA = UK_INCOME_TAX_BANDS.personalAllowance;
  if (taxableIncome <= 100000) return PA;
  const excess = taxableIncome - 100000;
  const reduction = Math.floor(excess / 2);
  return Math.max(0, PA - reduction);
}

export function computeIncomeTax(taxableIncome: number, country: Country = 'england'): number {
  const pa = getPersonalAllowance(taxableIncome);
  const taxable = Math.max(0, taxableIncome - pa);

  if (country === 'scotland') {
    return computeScottishTax(taxable);
  }

  let tax = 0;
  let remaining = taxable;
  remaining -= Math.min(remaining, UK_INCOME_TAX_BANDS.basicRate.threshold);
  tax += Math.max(0, remaining) * UK_INCOME_TAX_BANDS.basicRate.rate;
  remaining = Math.max(0, remaining - UK_INCOME_TAX_BANDS.basicRate.threshold);
  remaining -= Math.min(remaining, UK_INCOME_TAX_BANDS.higherRate.threshold - UK_INCOME_TAX_BANDS.basicRate.threshold);
  tax += Math.max(0, remaining) * UK_INCOME_TAX_BANDS.higherRate.rate;
  remaining = Math.max(0, remaining - (UK_INCOME_TAX_BANDS.higherRate.threshold - UK_INCOME_TAX_BANDS.basicRate.threshold));
  tax += remaining * UK_INCOME_TAX_BANDS.additionalRate.rate;
  return tax;
}

function computeScottishTax(taxable: number): number {
  let tax = 0;
  if (taxable <= SCOTTISH_TAX_BANDS.starterRate.threshold) {
    return taxable * SCOTTISH_TAX_BANDS.starterRate.rate;
  }
  tax += SCOTTISH_TAX_BANDS.starterRate.threshold * SCOTTISH_TAX_BANDS.starterRate.rate;
  let remaining = taxable - SCOTTISH_TAX_BANDS.starterRate.threshold;
  if (remaining <= SCOTTISH_TAX_BANDS.basicRate.threshold - SCOTTISH_TAX_BANDS.starterRate.threshold) {
    return tax + remaining * SCOTTISH_TAX_BANDS.basicRate.rate;
  }
  tax += (SCOTTISH_TAX_BANDS.basicRate.threshold - SCOTTISH_TAX_BANDS.starterRate.threshold) * SCOTTISH_TAX_BANDS.basicRate.rate;
  remaining -= SCOTTISH_TAX_BANDS.basicRate.threshold - SCOTTISH_TAX_BANDS.starterRate.threshold;
  if (remaining <= SCOTTISH_TAX_BANDS.intermediateRate.threshold - SCOTTISH_TAX_BANDS.basicRate.threshold) {
    return tax + remaining * SCOTTISH_TAX_BANDS.intermediateRate.rate;
  }
  tax += (SCOTTISH_TAX_BANDS.intermediateRate.threshold - SCOTTISH_TAX_BANDS.basicRate.threshold) * SCOTTISH_TAX_BANDS.intermediateRate.rate;
  remaining -= SCOTTISH_TAX_BANDS.intermediateRate.threshold - SCOTTISH_TAX_BANDS.basicRate.threshold;
  if (remaining <= 0) return tax;
  return tax + remaining * SCOTTISH_TAX_BANDS.higherRate.rate;
}

export function computeEmployeeNI(grossAnnual: number): number {
  const niableIncome = Math.max(0, grossAnnual - NI_BANDS.primaryThreshold);
  if (niableIncome <= 0) return 0;
  const lowerBand = Math.min(niableIncome, NI_BANDS.upperEarningsLimit - NI_BANDS.primaryThreshold);
  const upperBand = Math.max(0, niableIncome - (NI_BANDS.upperEarningsLimit - NI_BANDS.primaryThreshold));
  return lowerBand * NI_BANDS.rate + upperBand * NI_BANDS.upperRate;
}

export function computeEmployerNI(grossAnnual: number): number {
  const niableIncome = Math.max(0, grossAnnual - EMPLOYER_NI_BANDS.secondaryThreshold);
  return niableIncome * EMPLOYER_NI_BANDS.rate;
}

export function computeStudentLoanRepayment(grossAnnual: number, plan: StudentLoanPlan): number {
  if (plan === 'none') return 0;
  const threshold = STUDENT_LOAN_THRESHOLDS[plan];
  const niableIncome = Math.max(0, grossAnnual - threshold);
  return niableIncome * 0.09;
}

export interface UkTaxBreakdown {
  grossAnnual: number;
  taxableIncome: number;
  personalAllowance: number;
  incomeTax: number;
  nationalInsurance: number;
  studentLoanRepayment: number;
  totalTax: number;
  netAnnual: number;
  netMonthly: number;
  netWeekly: number;
  effectiveRate: number;
  takeHomePercent: number;
}

export function computeFullUkTaxBreakdown(input: UkTaxInput): UkTaxBreakdown {
  const { grossAnnual } = input;
  const grossAfterPension = Math.max(0, grossAnnual - input.pensionContributionAnnual - input.salarySacrificeAnnual - input.giftAidAnnual);
  const taxableIncome = grossAfterPension;
  const personalAllowance = getPersonalAllowance(taxableIncome);
  const incomeTax = computeIncomeTax(taxableIncome, input.country);
  const ni = computeEmployeeNI(grossAnnual);
  const studentLoan = computeStudentLoanRepayment(grossAnnual, input.studentLoanPlan);
  const totalTax = incomeTax + ni + studentLoan;
  const netAnnual = grossAnnual - totalTax;
  return {
    grossAnnual,
    taxableIncome,
    personalAllowance,
    incomeTax,
    nationalInsurance: ni,
    studentLoanRepayment: studentLoan,
    totalTax,
    netAnnual,
    netMonthly: netAnnual / 12,
    netWeekly: netAnnual / 52,
    effectiveRate: grossAnnual > 0 ? totalTax / grossAnnual : 0,
    takeHomePercent: grossAnnual > 0 ? netAnnual / grossAnnual : 0,
  };
}

export function formatGBP(n: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}
