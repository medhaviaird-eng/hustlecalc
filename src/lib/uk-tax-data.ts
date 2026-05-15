// src/lib/uk-tax-data.ts

// 2026-27 UK Income Tax Bands (England & Wales) — from April 2026
export const UK_INCOME_TAX_BANDS = {
  personalAllowance: 12570,  // frozen until 2028
  basicRate: { threshold: 39450, rate: 0.20 },
  higherRate: { threshold: 125570, rate: 0.40 },
  additionalRate: { threshold: Infinity, rate: 0.45 },
};

// Scotland has its own bands (2025-26) — 2026-27 bands not yet confirmed by HMRC Scotland
export const SCOTTISH_TAX_BANDS = {
  starterRate: { threshold: 2306, rate: 0.19 },
  basicRate: { threshold: 14673, rate: 0.20 },
  intermediateRate: { threshold: 26205, rate: 0.21 },
  higherRate: { threshold: 75000, rate: 0.42 },
  advancedRate: { threshold: 125570, rate: 0.45 },
  topRate: { threshold: Infinity, rate: 0.47 },
};

// National Insurance 2026-27 (Employee — Class 1) — from April 2026
// Employee NIC rate cut from 8% to 6% in the April 2026 Budget
export const NI_BANDS = {
  primaryThreshold: 12570,
  upperEarningsLimit: 51810,
  rate: 0.06,
  upperRate: 0.02,
};

// Employer NI 2026-27 — from April 2026
export const EMPLOYER_NI_BANDS = {
  secondaryThreshold: 9100,
  rate: 0.138,
};

// Class 4 NIC 2026-27 (Self-employed) — from April 2026
// Main rate cut from 9% to 6% in April 2026 Budget
export const CLASS4_NI_BANDS = {
  lowerProfitLimit: 12570,
  upperProfitLimit: 51810,
  mainRate: 0.06,
  additionalRate: 0.02,
};

// Student Loan Thresholds 2025-26 — Plan 2 threshold increased from April 2025
export const STUDENT_LOAN_THRESHOLDS = {
  plan1: 22015,
  plan2: 27295,  // increased from £25,000 (April 2025)
  plan4: 26944,
  postgraduate: 21000,
};

// Capital Gains Tax 2026-27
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

// Child Benefit 2026-27 — weekly rates from April 2026
export const CHILD_BENEFIT_RATES = {
  firstChild: 1394,     // annual (£26.80/wk)
  additionalChild: 927, // annual (£17.85/wk)
  hctcThreshold: 60000,
  hctcCutoff: 80000,
  hctcRate: 0.10,
};

// SMP 2026-27
export const SMP_RATES = {
  flatRate: 184.03,
  standardRateWeeks: 6,
  flatRateWeeks: 33,
};

// State Pension 2026-27 — from April 2026
export const STATE_PENSION = {
  fullNewStatePension: 230.25,  // per week (April 2026)
  qualifyingYearsForFull: 35,
};

// Student loan repayment rate (all plans)
export const STUDENT_LOAN_REPAYMENT_RATE = 0.09;

// Trading Allowance 2026-27
export const TRADING_ALLOWANCE = 1000;

// Class 3 NI Voluntary Contributions 2026-27 (for filling gap years)
export const CLASS3_NI_RATES = {
  "2024-25": 15.85,
  "2023-24": 15.85,
  "2022-23": 15.85,
  "2021-22": 15.40,
  "2020-21": 15.30,
  "2019-20": 15.00,
  "2018-19": 14.65,
  "2017-18": 14.25,
  "2016-17": 13.90,
  "2015-16": 13.55,
  "2014-15": 13.25,
  "2013-14": 12.95,
  "2012-13": 12.60,
};

// Pension Annual Allowance 2024-25
export const PENSION_ANNUAL_ALLOWANCE = 60000;
export const PENSION_ALLOWANCE_TAPER_THRESHOLD = 260000;
export const PENSION_ALLOWANCE_TAPER_MIN = 10000;

// ISA limits 2024-25
export const ISA_LIMITS = {
  stocksAndShares: 20000,
  lifetime: 4000,
  junior: 9000,
  cash: 2000,
};

// Marriage Allowance 2026-27
export const MARRIAGE_ALLOWANCE = {
  transferAmount: 1260,           // Amount of unused PA that can be transferred
  taxReductionRate: 0.20,        // 20% basic rate reduction
  maxTaxSaving: 252,             // £1260 × 20% = £252 annual saving
  lowerEarnerUpperLimit: 12570,  // Lower earner must have income below PA
  higherEarnerUpperLimit: 39450, // Higher earner must be basic rate taxpayer (E&W basic rate band)
};

// UK Stamp Duty rates 2024-25 (England & Wales, main residence)
export const STAMP_DUTY_RATES = {
  // Price thresholds
  firstTimeBuyerThreshold: 425000,  // nil rate for first-time buyers
  nilRateThreshold: 125000,        // nil rate for all buyers
  lowerRateThreshold: 250000,
  higherRateThreshold: 925000,
  additionalHigherThreshold: 1500000,
  // Rates
  firstTimeBuyerRate: 0.05,
  standardRate: 0.02,
  higherRate: 0.05,
  additionalHigherRate: 0.10,
  surchargeRate: 0.12,
};

export function computeStampDuty(price: number, isFirstTimeBuyer: boolean = false): number {
  const { firstTimeBuyerThreshold, nilRateThreshold, lowerRateThreshold, higherRateThreshold, additionalHigherThreshold, firstTimeBuyerRate, standardRate, higherRate, additionalHigherRate, surchargeRate } = STAMP_DUTY_RATES;

  // First-time buyer relief: nil rate up to £425k if price <= £625k
  if (isFirstTimeBuyer && price <= firstTimeBuyerThreshold * 1.5) {
    if (price <= firstTimeBuyerThreshold) return 0;
    if (price <= 625000) return (price - firstTimeBuyerThreshold) * firstTimeBuyerRate;
  }

  // Standard nil rate
  if (price <= nilRateThreshold) return 0;
  if (price <= lowerRateThreshold) return (price - nilRateThreshold) * standardRate;
  if (price <= higherRateThreshold) return 2500 + (price - lowerRateThreshold) * higherRate;
  if (price <= additionalHigherThreshold) return 37500 + (price - higherRateThreshold) * additionalHigherRate;
  return 93750 + (price - additionalHigherThreshold) * surchargeRate;
}

// Inheritance Tax 2024-25
export const INHERITANCE_TAX = {
  nilRateBand: 325000,           // Standard nil-rate band (frozen until 2028)
  residenceNilRateBand: 175000,   // Additional residence nil-rate band (phased in)
  taxRate: 0.40,                  // Standard IHT rate
  reducedRate: 0.36,              // Reduced rate if >10% left to charity
  // Taper thresholds (for gifts within 3-7 years before death)
  // Keys match GIFT_TIMING_OPTIONS values in UkInheritanceTaxCalculator
  taperThresholds: {
    "3_4": 0.20,   // 3-4 years before death
    "4_5": 0.40,   // 4-5 years before death
    "5_6": 0.60,   // 5-6 years before death
    "6_7": 0.80,   // 6-7 years before death
  },
  // Exempt transfers
  annualExemption: 3000,         // Per year gift exemption
  smallGiftsExemption: 250,       // Per person small gifts
  weddingGifts: {
    child: 5000,
    grandchild: 2500,
    other: 1000,
  },
  normalExpenditureOutOfIncome: 100,  // Estimated annual amount
};

// Working Tax Credit 2024-25 (approximate thresholds and rates)
export const WORKING_TAX_CREDIT = {
  basicElement: 2060,           // Base element
  hoursElement: 825,            // 30+ hours element
  loneParentElement: 2110,      // Lone parent
  coupleElement: 2770,         // Couple
  disabilityElement: 3540,    // Disabled worker
  severeDisabilityElement: 1590, // Severe disability
  // Income thresholds
  firstThreshold: 6495,         // Start of income taper
  secondThreshold: 20866,       // 100% taper begins
  // Rates
  childCareElement: 0.70,      // 70% of childcare costs
  incomeTaperRate: 0.41,        // Phase-out rate
};

// Child Tax Credit 2024-25 (approximate)
export const CHILD_TAX_CREDIT = {
  childElement: 2901,           // Per child
  disabledChildElement: 3540,   // Disabled child
  severelyDisabledChildElement: 1590, // Severely disabled
  familyElement: 545,          // Family element (first child only)
  incomeThreshold: 17575,       // Threshold for taper
  incomeTaperRate: 0.41,        // Phase-out rate
};

// UK Energy Price Cap History (Ofgem)
// Typical domestic consumption: 2,700 kWh electricity, 12,000 kWh gas
// Values: elecPerKwh and gasPerKwh in £/kWh; elecScd and gasScd in £/day
export const ENERGY_PRICE_CAPS = {
  // { date: [electricity £/kWh, gas £/kWh, standing charge £/day electricity, £/day gas] }
  "Jan 2019": { elecPerKwh: 0.167, gasPerKwh: 0.055, elecScd: 0.217, gasScd: 0.04 },
  "Apr 2019": { elecPerKwh: 0.164, gasPerKwh: 0.054, elecScd: 0.217, gasScd: 0.04 },
  "Jul 2019": { elecPerKwh: 0.162, gasPerKwh: 0.054, elecScd: 0.217, gasScd: 0.04 },
  "Oct 2019": { elecPerKwh: 0.160, gasPerKwh: 0.054, elecScd: 0.217, gasScd: 0.04 },
  "Jan 2020": { elecPerKwh: 0.161, gasPerKwh: 0.054, elecScd: 0.217, gasScd: 0.04 },
  "Apr 2020": { elecPerKwh: 0.155, gasPerKwh: 0.052, elecScd: 0.217, gasScd: 0.04 },
  "Oct 2020": { elecPerKwh: 0.139, gasPerKwh: 0.049, elecScd: 0.217, gasScd: 0.04 },
  "Jan 2021": { elecPerKwh: 0.136, gasPerKwh: 0.048, elecScd: 0.217, gasScd: 0.05 },
  "Apr 2021": { elecPerKwh: 0.135, gasPerKwh: 0.048, elecScd: 0.217, gasScd: 0.05 },
  "Oct 2021": { elecPerKwh: 0.153, gasPerKwh: 0.050, elecScd: 0.232, gasScd: 0.06 },
  "Jan 2022": { elecPerKwh: 0.177, gasPerKwh: 0.057, elecScd: 0.241, gasScd: 0.07 },
  "Apr 2022": { elecPerKwh: 0.197, gasPerKwh: 0.069, elecScd: 0.253, gasScd: 0.08 },
  "Oct 2022": { elecPerKwh: 0.285, gasPerKwh: 0.108, elecScd: 0.279, gasScd: 0.10 },
  "Jan 2023": { elecPerKwh: 0.341, gasPerKwh: 0.109, elecScd: 0.297, gasScd: 0.11 },
  "Jul 2023": { elecPerKwh: 0.230, gasPerKwh: 0.080, elecScd: 0.298, gasScd: 0.10 },
  "Oct 2023": { elecPerKwh: 0.269, gasPerKwh: 0.089, elecScd: 0.301, gasScd: 0.10 },
  "Jan 2024": { elecPerKwh: 0.294, gasPerKwh: 0.098, elecScd: 0.306, gasScd: 0.10 },
  "Apr 2024": { elecPerKwh: 0.257, gasPerKwh: 0.086, elecScd: 0.306, gasScd: 0.10 },
  "Jul 2024": { elecPerKwh: 0.227, gasPerKwh: 0.076, elecScd: 0.306, gasScd: 0.10 },
  "Oct 2024": { elecPerKwh: 0.242, gasPerKwh: 0.081, elecScd: 0.306, gasScd: 0.10 },
  "Jan 2025": { elecPerKwh: 0.262, gasPerKwh: 0.087, elecScd: 0.311, gasScd: 0.10 },
  "Apr 2025": { elecPerKwh: 0.245, gasPerKwh: 0.082, elecScd: 0.311, gasScd: 0.10 },
  "Jul 2025": { elecPerKwh: 0.224, gasPerKwh: 0.075, elecScd: 0.311, gasScd: 0.10 },
  "Oct 2025": { elecPerKwh: 0.238, gasPerKwh: 0.079, elecScd: 0.316, gasScd: 0.10 },
  "Jan 2026": { elecPerKwh: 0.253, gasPerKwh: 0.085, elecScd: 0.316, gasScd: 0.10 },
  "Apr 2026": { elecPerKwh: 0.235, gasPerKwh: 0.079, elecScd: 0.316, gasScd: 0.10 },
};

// Energy payment method cost multipliers (approximate additional cost vs direct debit)
export const ENERGY_PAYMENT_MULTIPLIERS = {
  "direct-debit": { elec: 1.0, gas: 1.0 },
  "credit": { elec: 1.05, gas: 1.05 },
  "prepayment": { elec: 1.10, gas: 1.10 },
};

// Typical domestic consumption values (Ofgem standard)
export const TYPICAL_DOMESTIC_CONSUMPTION = {
  electricity: 2700,  // kWh per year
  gas: 12000,        // kWh per year
};

// UK Inflation data (CPI annual % change) - ONS
export const UK_INFLATION_DATA = [
  { year: 2010, rate: 3.3 },
  { year: 2011, rate: 4.5 },
  { year: 2012, rate: 2.8 },
  { year: 2013, rate: 2.6 },
  { year: 2014, rate: 1.5 },
  { year: 2015, rate: 0.0 },
  { year: 2016, rate: 0.7 },
  { year: 2017, rate: 2.7 },
  { year: 2018, rate: 2.3 },
  { year: 2019, rate: 1.8 },
  { year: 2020, rate: 0.9 },
  { year: 2021, rate: 2.6 },
  { year: 2022, rate: 9.1 },
  { year: 2023, rate: 7.3 },
  { year: 2024, rate: 2.5 },
];

// UK Savings Account Types with typical rates (2024-25)
export const SAVINGS_ACCOUNT_TYPES = [
  { id: "easy_access", name: "Easy Access", description: "Withdraw anytime, no penalties", typicalRate: 3.25 },
  { id: "notice_30", name: "30-Day Notice", description: "30 days notice for withdrawals", typicalRate: 4.10 },
  { id: "notice_90", name: "90-Day Notice", description: "90 days notice for withdrawals", typicalRate: 4.45 },
  { id: "fixed_1yr", name: "1-Year Fixed Rate", description: "Locked in for 1 year", typicalRate: 4.75 },
  { id: "fixed_2yr", name: "2-Year Fixed Rate", description: "Locked in for 2 years", typicalRate: 4.50 },
  { id: "isa_easy", name: "Cash ISA (Easy Access)", description: "Tax-free savings", typicalRate: 3.50 },
  { id: "isa_fixed", name: "ISA (Fixed Rate)", description: "Tax-free, fixed term", typicalRate: 4.00 },
  { id: "lisa", name: "Lifetime ISA", description: "25% bonus, property/retirement", typicalRate: 4.25 },
];
