// src/lib/uk-tax-data.ts

// 2024-25 UK Income Tax Bands (England & Wales)
export const UK_INCOME_TAX_BANDS = {
  personalAllowance: 12570,
  basicRate: { threshold: 37700, rate: 0.20 },
  higherRate: { threshold: 125140, rate: 0.40 },
  additionalRate: { threshold: Infinity, rate: 0.45 },
};

// Scotland has its own bands
export const SCOTTISH_TAX_BANDS = {
  starterRate: { threshold: 7500, rate: 0.19 },
  basicRate: { threshold: 43137, rate: 0.20 },
  intermediateRate: { threshold: 125140, rate: 0.21 },
  higherRate: { threshold: Infinity, rate: 0.42 },
};

// National Insurance 2024-25 (Employee — Class 1)
export const NI_BANDS = {
  primaryThreshold: 12570,
  upperEarningsLimit: 50270,
  rate: 0.08,
  upperRate: 0.02,
};

// Employer NI 2024-25
export const EMPLOYER_NI_BANDS = {
  secondaryThreshold: 9100,
  rate: 0.138,
};

// Student Loan Thresholds 2024-25
export const STUDENT_LOAN_THRESHOLDS = {
  plan1: 22015,
  plan2: 25000,
  plan4: 26944,
  postgraduate: 21000,
};

// Capital Gains Tax 2024-25
export const CGT_RATES = {
  basicRate: 0.18,
  higherRate: 0.24,
  propertyAdditional: 0.08,
  annualExemption: 3000,
};

// Dividend Tax 2024-25
export const DIVIDEND_RATES = {
  allowance: 500,
  basicRate: 0.08,
  higherRate: 0.33,
  additionalRate: 0.39,
};

// Child Benefit 2024-25
export const CHILD_BENEFIT_RATES = {
  firstChild: 1394,
  additionalChild: 927,
  hctcThreshold: 60000,
  hctcCutoff: 80000,
  hctcRate: 0.10,
};

// SMP 2024-25
export const SMP_RATES = {
  flatRate: 184.03,
  standardRateWeeks: 6,
  flatRateWeeks: 33,
};

// ISA limits 2024-25
export const ISA_LIMITS = {
  stocksAndShares: 20000,
  lifetime: 4000,
  junior: 9000,
  cash: 2000,
};
