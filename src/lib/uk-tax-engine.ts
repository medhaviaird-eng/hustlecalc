// src/lib/uk-tax-engine.ts
import { UK_INCOME_TAX_BANDS, SCOTTISH_TAX_BANDS, NI_BANDS, STUDENT_LOAN_THRESHOLDS, EMPLOYER_NI_BANDS, STUDENT_LOAN_REPAYMENT_RATE, POSTGRADUATE_LOAN_REPAYMENT_RATE, PENSION_ANNUAL_ALLOWANCE, PENSION_ALLOWANCE_TAPER_THRESHOLD, PENSION_ALLOWANCE_TAPER_MIN, MARRIAGE_ALLOWANCE } from './uk-tax-data';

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
  if (taxableIncome <= UK_INCOME_TAX_BANDS.paTaperThreshold) return PA;
  const excess = taxableIncome - UK_INCOME_TAX_BANDS.paTaperThreshold;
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

  // Basic rate: first £37,700 of taxable income (20%)
  const basicBandWidth = UK_INCOME_TAX_BANDS.basicRate.threshold;
  const basicTaxable = Math.min(remaining, basicBandWidth);
  tax += basicTaxable * UK_INCOME_TAX_BANDS.basicRate.rate;
  remaining -= basicTaxable;

  // Higher rate: £37,701 to £125,140 (40%)
  const higherBandWidth = UK_INCOME_TAX_BANDS.higherRate.threshold - UK_INCOME_TAX_BANDS.basicRate.threshold;
  const higherTaxable = Math.min(remaining, higherBandWidth);
  tax += higherTaxable * UK_INCOME_TAX_BANDS.higherRate.rate;
  remaining -= higherTaxable;

  // Additional rate: above £125,140 (45%)
  tax += remaining * UK_INCOME_TAX_BANDS.additionalRate.rate;

  return tax;
}

function computeScottishTax(taxable: number): number {
  let tax = 0;
  const { starterRate, basicRate, intermediateRate, higherRate, advancedRate, topRate } = SCOTTISH_TAX_BANDS;

  if (taxable <= starterRate.threshold) {
    return taxable * starterRate.rate;
  }
  tax += starterRate.threshold * starterRate.rate;
  let remaining = taxable - starterRate.threshold;

  if (remaining <= basicRate.threshold - starterRate.threshold) {
    return tax + remaining * basicRate.rate;
  }
  tax += (basicRate.threshold - starterRate.threshold) * basicRate.rate;
  remaining -= basicRate.threshold - starterRate.threshold;

  if (remaining <= intermediateRate.threshold - basicRate.threshold) {
    return tax + remaining * intermediateRate.rate;
  }
  tax += (intermediateRate.threshold - basicRate.threshold) * intermediateRate.rate;
  remaining -= intermediateRate.threshold - basicRate.threshold;

  if (remaining <= higherRate.threshold - intermediateRate.threshold) {
    return tax + remaining * higherRate.rate;
  }
  tax += (higherRate.threshold - intermediateRate.threshold) * higherRate.rate;
  remaining -= higherRate.threshold - intermediateRate.threshold;

  if (remaining <= advancedRate.threshold - higherRate.threshold) {
    return tax + remaining * advancedRate.rate;
  }
  tax += (advancedRate.threshold - higherRate.threshold) * advancedRate.rate;
  remaining -= advancedRate.threshold - higherRate.threshold;

  return tax + remaining * topRate.rate;
}

export interface TaxBandEntry {
  band: string;
  rate: number;
  taxableInBand: number;
  taxInBand: number;
  cumulativeTax: number;
}

export function computeTaxBands(grossAnnual: number, country: Country = 'england'): TaxBandEntry[] {
  const personalAllowance = getPersonalAllowance(grossAnnual);
  const taxableIncome = Math.max(0, grossAnnual - personalAllowance);

  if (country === 'scotland') {
    const { starterRate, basicRate, intermediateRate, higherRate, advancedRate, topRate } = SCOTTISH_TAX_BANDS;
    const bands = [
      { name: "Starter Rate", ...starterRate },
      { name: "Basic Rate", threshold: basicRate.threshold - starterRate.threshold, rate: basicRate.rate },
      { name: "Intermediate Rate", threshold: intermediateRate.threshold - basicRate.threshold, rate: intermediateRate.rate },
      { name: "Higher Rate", threshold: higherRate.threshold - intermediateRate.threshold, rate: higherRate.rate },
      { name: "Advanced Rate", threshold: advancedRate.threshold - higherRate.threshold, rate: advancedRate.rate },
      { name: "Top Rate", threshold: Infinity, rate: topRate.rate },
    ];
    return buildTaxBands(taxableIncome, bands);
  }

  // England & Wales
  const bands = [
    { name: "Personal Allowance", threshold: personalAllowance, rate: 0 },
    { name: "Basic Rate", threshold: UK_INCOME_TAX_BANDS.basicRate.threshold - personalAllowance, rate: UK_INCOME_TAX_BANDS.basicRate.rate },
    { name: "Higher Rate", threshold: UK_INCOME_TAX_BANDS.higherRate.threshold - UK_INCOME_TAX_BANDS.basicRate.threshold, rate: UK_INCOME_TAX_BANDS.higherRate.rate },
    { name: "Additional Rate", threshold: Infinity, rate: UK_INCOME_TAX_BANDS.additionalRate.rate },
  ];
  return buildTaxBands(taxableIncome, bands);
}

function buildTaxBands(taxableIncome: number, bands: { name: string; threshold: number; rate: number }[]): TaxBandEntry[] {
  if (!Number.isFinite(taxableIncome)) return [];
  const result: TaxBandEntry[] = [];
  let remaining = taxableIncome;
  let cumulativeTax = 0;

  for (const band of bands) {
    if (remaining <= 0) break;
    const bandSize = Math.min(remaining, band.threshold);
    if (bandSize > 0) {
      const bandTax = bandSize * band.rate;
      cumulativeTax += bandTax;
      result.push({ band: band.name, rate: band.rate, taxableInBand: bandSize, taxInBand: bandTax, cumulativeTax });
      remaining -= bandSize;
    }
  }
  return result;
}

export function computeEmployeeNI(grossAnnual: number): number {
  if (!Number.isFinite(grossAnnual) || grossAnnual <= 0) return 0;
  const niableIncome = Math.max(0, grossAnnual - NI_BANDS.primaryThreshold);
  if (niableIncome <= 0) return 0;
  const lowerBand = Math.min(niableIncome, NI_BANDS.upperEarningsLimit - NI_BANDS.primaryThreshold);
  const upperBand = Math.max(0, niableIncome - (NI_BANDS.upperEarningsLimit - NI_BANDS.primaryThreshold));
  return lowerBand * NI_BANDS.rate + upperBand * NI_BANDS.upperRate;
}

export function computeEmployerNI(grossAnnual: number): number {
  if (!Number.isFinite(grossAnnual)) return 0;
  const niableIncome = Math.max(0, grossAnnual - EMPLOYER_NI_BANDS.secondaryThreshold);
  return niableIncome * EMPLOYER_NI_BANDS.rate;
}

export function computeStudentLoanRepayment(grossAnnual: number, plan: StudentLoanPlan): number {
  if (plan === 'none' || !Number.isFinite(grossAnnual)) return 0;
  const threshold = STUDENT_LOAN_THRESHOLDS[plan];
  const niableIncome = Math.max(0, grossAnnual - threshold);
  // Plan 1, 2, 4: 9% | postgraduate: 6% (from April 2026)
  const rate = plan === 'postgraduate' ? POSTGRADUATE_LOAN_REPAYMENT_RATE : STUDENT_LOAN_REPAYMENT_RATE;
  return niableIncome * rate;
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
  // Guard against invalid inputs
  if (!Number.isFinite(input.grossAnnual) || input.grossAnnual < 0) {
    return {
      grossAnnual: 0,
      taxableIncome: 0,
      personalAllowance: 0,
      incomeTax: 0,
      nationalInsurance: 0,
      studentLoanRepayment: 0,
      totalTax: 0,
      netAnnual: 0,
      netMonthly: 0,
      netWeekly: 0,
      effectiveRate: 0,
      takeHomePercent: 0,
    };
  }

  const { grossAnnual } = input;
  // Total deductions can't exceed gross income
  const totalDeductions = input.pensionContributionAnnual + input.salarySacrificeAnnual + input.giftAidAnnual;
  const grossAfterPension = Math.max(0, grossAnnual - totalDeductions);
  const taxableIncome = grossAfterPension;
  // Only show PA when there is income to apply it to
  const personalAllowance = grossAnnual > 0 ? getPersonalAllowance(taxableIncome) : 0;
  const incomeTax = computeIncomeTax(taxableIncome, input.country);
  const ni = computeEmployeeNI(grossAfterPension);
  const studentLoan = computeStudentLoanRepayment(grossAnnual, input.studentLoanPlan);
  const totalTax = incomeTax + ni + studentLoan;
  // Net annual can't be negative (edge case when deductions exceed gross)
  const netAnnual = Math.max(0, grossAnnual - totalTax);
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
    effectiveRate: grossAnnual > 0 && Number.isFinite(totalTax / grossAnnual) ? totalTax / grossAnnual : 0,
    takeHomePercent: grossAnnual > 0 && Number.isFinite(netAnnual / grossAnnual) ? netAnnual / grossAnnual : 0,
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

export interface NIBandEntry {
  band: string;
  rate: number;
  incomeInBand: number;
  contribution: number;
}

export function getMarginalRate(income: number, country: Country = 'england'): number {
  if (country === 'scotland') {
    const { starterRate, basicRate, intermediateRate, higherRate, advancedRate, topRate } = SCOTTISH_TAX_BANDS;
    if (income <= starterRate.threshold) return starterRate.rate;
    if (income <= basicRate.threshold) return basicRate.rate;
    if (income <= intermediateRate.threshold) return intermediateRate.rate;
    if (income <= higherRate.threshold) return higherRate.rate;
    if (income <= advancedRate.threshold) return advancedRate.rate;
    return topRate.rate;
  }
  // England, Wales, NI
  // UK income tax bands are thresholds on taxable income (after personal allowance)
  // Bands: Basic (≤ basicRate.threshold), Higher (≤ higherRate.threshold), Additional (above)
  const pa = getPersonalAllowance(income);
  const taxable = Math.max(0, income - pa);
  if (taxable <= UK_INCOME_TAX_BANDS.basicRate.threshold) return UK_INCOME_TAX_BANDS.basicRate.rate;
  if (taxable <= UK_INCOME_TAX_BANDS.higherRate.threshold) return UK_INCOME_TAX_BANDS.higherRate.rate;
  return UK_INCOME_TAX_BANDS.additionalRate.rate;
}

export function getIncomeTaxBands(taxableIncome: number, country: Country = 'england'): TaxBandEntry[] {
  const pa = getPersonalAllowance(taxableIncome);
  const taxable = Math.max(0, taxableIncome - pa);
  const bands: TaxBandEntry[] = [];
  let cumulativeTax = 0;

  if (country === 'scotland') {
    const { starterRate, basicRate, intermediateRate, higherRate, advancedRate, topRate } = SCOTTISH_TAX_BANDS;
    const thresholds = [
      { name: 'Starter Rate', threshold: starterRate.threshold, rate: starterRate.rate },
      { name: 'Basic Rate', threshold: basicRate.threshold, rate: basicRate.rate },
      { name: 'Intermediate Rate', threshold: intermediateRate.threshold, rate: intermediateRate.rate },
      { name: 'Higher Rate', threshold: higherRate.threshold, rate: higherRate.rate },
      { name: 'Advanced Rate', threshold: advancedRate.threshold, rate: advancedRate.rate },
      { name: 'Top Rate', threshold: Infinity, rate: topRate.rate },
    ];
    let remaining = taxable;
    for (const band of thresholds) {
      const prevThreshold = bands.length > 0 ? thresholds[bands.length - 1].threshold : 0;
      const bandWidth = band.threshold - prevThreshold;
      const taxableInBand = Math.min(remaining, bandWidth);
      if (taxableInBand <= 0) break;
      const taxInBand = taxableInBand * band.rate;
      cumulativeTax += taxInBand;
      bands.push({ band: band.name, rate: band.rate, taxableInBand, taxInBand, cumulativeTax });
      remaining -= taxableInBand;
    }
    return bands;
  }

  // England, Wales, NI
  const { basicRate, higherRate, additionalRate } = UK_INCOME_TAX_BANDS;
  const thresholds = [
    { name: 'Basic Rate', threshold: basicRate.threshold, rate: basicRate.rate },
    { name: 'Higher Rate', threshold: higherRate.threshold, rate: higherRate.rate },
    { name: 'Additional Rate', threshold: Infinity, rate: additionalRate.rate },
  ];
  let remaining = taxable;
  for (const band of thresholds) {
    const prevThreshold = bands.length > 0 ? thresholds[bands.length - 1].threshold : 0;
    const bandWidth = band.threshold - prevThreshold;
    const taxableInBand = Math.min(remaining, bandWidth);
    if (taxableInBand <= 0) break;
    const taxInBand = taxableInBand * band.rate;
    cumulativeTax += taxInBand;
    bands.push({ band: band.name, rate: band.rate, taxableInBand, taxInBand, cumulativeTax });
    remaining -= taxableInBand;
  }
  return bands;
}

export function getNIBands(grossIncome: number): NIBandEntry[] {
  if (!Number.isFinite(grossIncome)) return [];
  const niable = Math.max(0, grossIncome - NI_BANDS.primaryThreshold);
  if (niable <= 0) return [];

  const lowerBandIncome = Math.min(niable, NI_BANDS.upperEarningsLimit - NI_BANDS.primaryThreshold);
  const upperBandIncome = Math.max(0, niable - (NI_BANDS.upperEarningsLimit - NI_BANDS.primaryThreshold));

  return [
    { band: 'Primary Band (6%)', rate: NI_BANDS.rate, incomeInBand: lowerBandIncome, contribution: lowerBandIncome * NI_BANDS.rate },
    { band: 'Upper Band (2%)', rate: NI_BANDS.upperRate, incomeInBand: upperBandIncome, contribution: upperBandIncome * NI_BANDS.upperRate },
  ];
}

/**
 * Calculates the tapered pension annual allowance for high earners.
 * For every £2 of income above the threshold, the allowance reduces by £1,
 * down to a minimum of PENSION_ALLOWANCE_TAPER_MIN.
 */
export function getTaperedPensionAllowance(grossAnnual: number): number {
  if (grossAnnual <= PENSION_ALLOWANCE_TAPER_THRESHOLD) {
    return PENSION_ANNUAL_ALLOWANCE;
  }
  const excess = grossAnnual - PENSION_ALLOWANCE_TAPER_THRESHOLD;
  const reduction = Math.floor(excess / 2);
  return Math.max(PENSION_ALLOWANCE_TAPER_MIN, PENSION_ANNUAL_ALLOWANCE - reduction);
}

// Marriage Allowance calculation
export interface MarriageAllowanceResult {
  eligible: boolean;
  taxSaving: number;
  monthlySaving: number;
  lowerEarnerQualifies: boolean;
  higherEarnerQualifies: boolean;
  lowerEarnerIncome: number;
  higherEarnerIncome: number;
  transferAmount: number;
}

/**
 * Compute Marriage Allowance eligibility and tax saving.
 * Marriage Allowance is a UK-wide HMRC scheme but the higher earner's
 * basic rate band (which determines eligibility) differs by nation.
 *
 * Edge cases handled:
 * - NaN/Infinity values return ineligible result
 * - Negative incomes treated as zero
 * - Boundary conditions for tax band thresholds
 * - Scotland uses a different basic rate threshold than England & Wales
 */
export function computeMarriageAllowance(
  lowerEarnerIncome: number,
  higherEarnerIncome: number,
  country: Country = 'england'
): MarriageAllowanceResult {
  // Guard against non-finite values
  if (!Number.isFinite(lowerEarnerIncome) || !Number.isFinite(higherEarnerIncome)) {
    return {
      eligible: false,
      taxSaving: 0,
      monthlySaving: 0,
      lowerEarnerQualifies: false,
      higherEarnerQualifies: false,
      lowerEarnerIncome: 0,
      higherEarnerIncome: 0,
      transferAmount: 0,
    };
  }

  // Treat negative incomes as zero
  const lower = Math.max(0, lowerEarnerIncome);
  const higher = Math.max(0, higherEarnerIncome);

  const { transferAmount, taxReductionRate, lowerEarnerUpperLimit } = MARRIAGE_ALLOWANCE;

  // The higher earner upper limit is the top of the basic rate band for the given nation.
  // Scotland's basic rate band ends at £14,673 (2025-26), significantly lower than
  // England & Wales at £50,270. Using England's threshold for Scottish taxpayers
  // would incorrectly mark intermediate/higher rate Scottish taxpayers as eligible.
  const higherEarnerUpperLimit = country === 'scotland'
    ? SCOTTISH_TAX_BANDS.basicRate.threshold
    : UK_INCOME_TAX_BANDS.basicRate.threshold + UK_INCOME_TAX_BANDS.personalAllowance;

  // Check eligibility conditions
  const lowerEarnerQualifies = lower < lowerEarnerUpperLimit;
  // Higher earner must have income above PA and below the basic rate band ceiling
  const higherEarnerQualifies = higher > UK_INCOME_TAX_BANDS.personalAllowance && higher < higherEarnerUpperLimit;
  const eligible = lowerEarnerQualifies && higherEarnerQualifies;

  // Calculate tax saving: transfer amount × basic rate (20%)
  const taxSaving = eligible ? transferAmount * taxReductionRate : 0;
  const monthlySaving = taxSaving / 12;

  return {
    eligible,
    taxSaving,
    monthlySaving,
    lowerEarnerQualifies,
    higherEarnerQualifies,
    lowerEarnerIncome: lower,
    higherEarnerIncome: higher,
    transferAmount: eligible ? transferAmount : 0,
  };
}
