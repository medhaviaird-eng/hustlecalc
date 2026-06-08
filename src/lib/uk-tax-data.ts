// src/lib/uk-tax-data.ts

// 2026-27 UK Income Tax Bands (England & Wales) — from April 2026
export const UK_INCOME_TAX_BANDS = {
  personalAllowance: 12570,  // frozen until 2028
  paTaperThreshold: 100000, // personal allowance reduces by £1 per £2 above this threshold
  basicRate: { threshold: 39450, rate: 0.20 },
  higherRate: { threshold: 125570, rate: 0.40 },
  additionalRate: { threshold: Infinity, rate: 0.45 },
  mtdThreshold: 10000,     // Making Tax Digital: profits over £10,000 require MTD for Income Tax Self Assessment
};

// Previous tax year (2025-26) income tax bands — thresholds frozen since 2024-25, identical to 2026-27
// Used for anniversary-mode comparison in take-home pay calculator
export const PREV_TAX_YEAR_INCOME_BANDS = {
  personalAllowance: 12570,
  basicRate: { threshold: 37700, rate: 0.20 },
  higherRate: { threshold: 125140, rate: 0.40 },
  additionalRate: { threshold: Infinity, rate: 0.45 },
};

// Scotland has its own bands (2026-27) — confirmed against HMRC Scotland
export const SCOTTISH_TAX_BANDS = {
  starterRate: { threshold: 2306, rate: 0.19 },
  basicRate: { threshold: 14673, rate: 0.20 },
  intermediateRate: { threshold: 26205, rate: 0.21 },
  higherRate: { threshold: 75000, rate: 0.42 },
  advancedRate: { threshold: 125570, rate: 0.45 },
  topRate: { threshold: Infinity, rate: 0.47 },
};

// Scotland 2025-26 bands — used for anniversary-mode comparison; HMRC Scotland thresholds frozen since 2024-25
// Note: starter threshold was £2,306 in both 2024-25 and 2025-26
// Note: Scotland PA is £12,570 for 2025-26 (same as England — confirmed at gov.uk/scottish-rate-income-tax)
export const PREV_SCOTTISH_TAX_BANDS = {
  personalAllowance: 12570,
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

// NI qualifying year threshold — Small Profits Threshold (SPT) for Class 2 NICs
// £6,725 annual profit — below this, no Class 2 NIC is due but a qualifying year is still earned
export const NI_QUALIFYING_YEAR_THRESHOLD = 6725;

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

// Student Loan Thresholds 2026-27 — Plan 2 threshold £27,295 (frozen since April 2025)
export const STUDENT_LOAN_THRESHOLDS = {
  plan1: 22015,
  plan2: 27295,  // increased from £25,000 (April 2025)
  plan4: 26944,
  postgraduate: 21000,
};

// Capital Gains Tax 2026-27
// BADR rate: 14% from April 2025
export const CGT_RATES = {
  basicRate: 0.18,
  higherRate: 0.24,
  propertyAdditional: 0.08,
  annualExemption: 3000,
  badrRate: 0.14,  // increased from 10% to 14% from April 2025 (2025-26 onwards)
  badrLifetimeLimit: 1_000_000,  // BADR lifetime limit (formerly Entrepreneurs' Relief)
  lettingReliefMax: 40_000,       // Maximum letting relief per property disposal
  previousYearLossCap: 5000,       // Max previous-year losses offset against current gains (HMRC rule)
};

// Miscellaneous financial rates
export const MISC_RATES = {
  maintenanceEscalationRate: 0.02,          // 2% annual maintenance cost escalation
  mortgageOverpaymentAnnualLimitRate: 0.10, // 10% FCA annual overpayment cap (lenders cannot charge ERCs below this)
  doubleTimeMultiplier: 2.0,               // Double-time overtime multiplier
  weddingInflationRate: 0.04,              // 4% annual wedding cost inflation assumption
  purchaseCostsRate: 0.03,              // 3% estimated property purchase costs (SDLT, legal, agent fees)
  additionalPropertySurchargeRate: 0.03, // 3% additional dwelling surcharge (SDLT/LBTT/WLT)
  balanceTransferFeeRate: 0.03,          // 3% typical balance transfer fee
  creditCardMinPaymentPercent: 0.02,    // 2% regulatory minimum payment floor
  creditCardMinPaymentFloor: 25,        // £25 minimum payment floor
  rentAffordabilityRatio: 0.35,       // 35% rent-to-income rule-of-thumb affordability threshold
  costOfLivingRentRatio: 0.30,         // 30% rent-to-income baseline for cost of living
  councilTaxSingleOccupierDiscount: 0.25,   // 25% single person discount
  councilTaxMaxDiscount: 0.50,          // 50% max combined council tax discount cap
  premiumBondsPrizeRate: 0.0400,      // NS&I Premium Bonds overall prize rate (4.00%)
  premiumBondsMonthlyOddsDivisor: 21000, // Approximate monthly odds divisor per £1 bond (1 in 21,000)
  salaryGrowthRate: 0.08,            // 8% annual salary growth cap for student loan projections
  pensionProjectionGrowthRate: 0.07, // 7% annual pension fund growth assumption for projections
  landlordBestRentMultiplier: 1.1,   // Best-case scenario: 10% above expected rent
  landlordBestMaintenanceMultiplier: 0.8, // Best-case scenario: 20% below expected maintenance
  landlordWorstRentMultiplier: 0.85, // Worst-case scenario: 15% below expected rent
  landlordWorstMaintenanceMultiplier: 1.5, // Worst-case scenario: 50% above expected maintenance
  employerPensionMatchRate: 0.05,        // 5% typical employer pension match
  safeWithdrawalRate: 0.04,             // 4% safe withdrawal rate (Trinity study retirement rule)
  // FLAG: These annuity rates are market indicative approximations (Canada Life / LV=). Verify before relying on for advice.
  annuityRatesPer100k: { age55: 0.042, age57: 0.045, age60: 0.050, age65: 0.060 },
  carHpSettlementFeeRate: 0.01,         // 1% HP early settlement fee
};

// Historical NI rates (pre-April 2026) — used for anniversary comparison modes
export const PREV_NI_BANDS = {
  primaryThreshold: 12570,
  upperEarningsLimit: 50270,
  rate: 0.08,      // Employee Class 1 NIC rate before April 2026 Budget
  upperRate: 0.02,
};

// Childcare voucher weekly exemption limits by tax band (employer-supported childcare)
export const CHILDCARE_VOUCHER_LIMITS = {
  basic: 55,      // £55/week — basic rate (20%) taxpayers
  higher: 28,      // £28/week — higher rate (40%) taxpayers
  additional: 25, // £25/week — additional rate (45%) taxpayers
};

// Tax-Free Childcare (government top-up scheme)
export const TAX_FREE_CHILDCARE = {
  maxAnnualCostPerChild: 10000,  // Annual childcare spend cap for top-up
  bonusRate: 0.20,              // 20% government top-up on qualifying costs
};

// Dividend Tax 2026-27 (HSCL levy abolished Jan 2024, rates adjusted)
export const DIVIDEND_RATES = {
  allowance: 500,
  basicRate: 0.0875,    // 8.75%
  higherRate: 0.3375,   // 33.75%
  additionalRate: 0.3935, // 39.35%
};

// Child Benefit 2026-27 — weekly rates from April 2026
export const CHILD_BENEFIT_RATES = {
  firstChild: 1394,     // annual (£26.80/wk)
  additionalChild: 927, // annual (£17.85/wk)
  hctcThreshold: 60000,
  hctcCutoff: 80000,
  hctcRate: 0.10,
};

// SMP 2026-27 — from April 2026 (verified from gov.uk)
export const SMP_RATES = {
  flatRate: 194.32,  // per week (April 2026)
  standardRateWeeks: 6,
  standardRate: 0.90,  // 90% of AWE for first 6 weeks of SMP
  flatRateWeeks: 33,
  unpaidWeeks: 13,         // Weeks 40-52 of SMP are unpaid (40 total weeks minus 6 at 90% and 33 at flat rate)
  shppWeeks: 2,           // Statutory Paternity Pay weeks
  maxSplWeeks: 50,        // Maximum Shared Parental Leave weeks that can be shared
  lowerEarningsLimit: 241.73,  // LEL for SMP eligibility (weekly equivalent of NI primary threshold £12,570/52)
  earningsThreshold: 129,      // SMP qualifying earnings threshold per week (average over 8 consecutive weeks)
  reclaimStandard: 0.92,     // 92% standard employer SMP reclaim
  reclaimSmallEmployer: 1.03, // 103% small employer SMP reclaim
  smallEmployerNiThreshold: 45_000, // annual Class 1A NIC threshold below which employer qualifies as small employer
};

// State Pension 2026-27 — from April 2026
export const STATE_PENSION = {
  fullNewStatePension: 230.25,  // per week (April 2026)
  qualifyingYearsForFull: 35,
};

// Student loan repayment rate (Plan 1, 2, and 4 — 9%)
export const STUDENT_LOAN_REPAYMENT_RATE = 0.09;

// Postgraduate loan repayment rate (6% from April 2026)
export const POSTGRADUATE_LOAN_REPAYMENT_RATE = 0.06;

// Student loan repayment period — statutory write-off period (30 years from April after graduation)
export const STUDENT_LOAN_REPAYMENT_PERIOD = 30;

// Trading Allowance 2026-27
export const TRADING_ALLOWANCE = 1000;

// Class 3 NI Voluntary Contributions — weekly rates (frozen at £15.85 since 2023-24)
export const CLASS3_NI_RATES = {
  "2026-27": 15.85,  // frozen
  "2025-26": 15.85,  // frozen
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

// NI contracted-out rates (SERPS/S2P)
export const CONTRACTED_OUT_RATES = {
  creditPerWeek: 0.018,    // Weekly contracted-out credit reduction for NI gap filling
  pensionReductionPerWeek: 1.55,  // Weekly pension reduction per SERPS/S2P contracted-out year
};

// Pension Annual Allowance 2026-27
export const PENSION_ANNUAL_ALLOWANCE = 60000;
export const PENSION_ALLOWANCE_TAPER_THRESHOLD = 260000;
export const PENSION_ALLOWANCE_TAPER_MIN = 10000;
export const PENSION_TAX_FREE_LUMP_SUM_RATE = 0.25;  // 25% of pension fund can be taken tax-free

// UK Corporation Tax 2026-27
// Small profits rate: 19% (≤£50k), Main rate: 25% (≥£250k), Marginal relief applies in between
export const CORPORATION_TAX_RATES = {
  smallProfitsRate: 0.19,
  smallProfitsThreshold: 50000,
  mainRate: 0.25,
  mainRateThreshold: 250000,
};

// Personal Savings Allowance 2026-27
// Basic rate: £1,000 (frozen since April 2016), higher rate: £0 (cut from £500 April 2026), additional rate: £0
export const PSA_LIMITS = {
  basic: 1000,
  higher: 0,
  additional: 0,
};

// ISA limits 2026-27
export const ISA_LIMITS = {
  stocksAndShares: 20000,
  lifetime: 4000,
  junior: 9000,
  cash: 2000,
};

// Lifetime ISA 2026-27
export const LISA_RATES = {
  bonusRate: 0.25,           // 25% government bonus on contributions
  withdrawalPenaltyRate: 0.0625,  // 6.25% penalty on withdrawal (except for first-home or age 60+)
  firstHomePriceLimit: 450_000,   // Maximum property price for first-home LISA withdrawal
};

// Home Office Skilled Worker Visa 2026-27
export const VISA_REQUIREMENTS = {
  standardThreshold: 38700,   // Standard salary threshold (£ per year)
  londonThreshold: 33000,      // London salary threshold
  financialRequirement: 1270,  // Maintenance funds required (28-day period, £)
  shortageOccupationMinimum: 23200,  // Minimum for shortage occupations
};

// Marriage Allowance 2026-27
export const MARRIAGE_ALLOWANCE = {
  transferAmount: 1260,           // Amount of unused PA that can be transferred
  taxReductionRate: 0.20,        // 20% basic rate reduction
  maxTaxSaving: 252,             // £1260 × 20% = £252 annual saving
  lowerEarnerUpperLimit: 12570,  // Lower earner must have income below PA
  higherEarnerUpperLimit: 39450, // Higher earner must be basic rate taxpayer (E&W basic rate band)
};

// VAT rates 2026-27 — standard 20%, reduced 5%, zero 0% (unchanged since 2011)
// Stored as integer percentages (20, 5, 0) to match existing code using rate/100
export const VAT_RATES = {
  standard: { rate: 20, label: "Standard (20%)", description: "Most goods and services" },
  reduced: { rate: 5, label: "Reduced rate (5%)", description: "Home energy, child car seats, etc." },
  zero: { rate: 0, label: "Zero rate (0%)", description: "Most food, books, children's clothing" },
  registrationThreshold: 90000,  // 2026-27 mandatory threshold (gov.uk confirmed: £90,000)
};

// Historical VAT registration thresholds — for comparison display
export const VAT_THRESHOLDS_HISTORY = [
  { year: "2026-27", threshold: 90000 },  // gov.uk confirmed: £90,000
  { year: "2025-26", threshold: 90000 },  // frozen
  { year: "2024-25", threshold: 90000 },  // frozen
  { year: "2023-24", threshold: 85000 },
];

// Class 2 NIC 2026-27 — £3.45/week flat rate (frozen); abolished from April 2024 for new contributors
// Only relevant for filling historical gaps (pre-April 2024)
export const CLASS2_NI_RATES = {
  weeklyRate: 3.45,
  smallProfitsLimit: 6725,
};

// SSP (Statutory Sick Pay) 2026-27 — from April 2026 (verified from gov.uk)
export const SSP_RATES = {
  weeklyRate: 123.25,  // per week (April 2026)
};

// UK Stamp Duty rates 2026-27 (England & Wales, main residence)
export const STAMP_DUTY_RATES = {
  // Price thresholds
  firstTimeBuyerThreshold: 425000,  // nil rate for first-time buyers
  firstTimeBuyerUpperThreshold: 625000,  // upper limit for first-time buyer 5% rate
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

// Scotland LBTT 2026-27 (confirmed from revenue.scot — effective April 2021, frozen for 2026-27)
// Nil: £0-£145k at 0%; Starter: 2% (£145k-£250k); Basic: 5% (£250k-£750k); Higher: 10% above £750k
export const LBTT_RATES = {
  nilRateThreshold: 145000,
  starterRate: 0.02,
  starterThreshold: 250000,  // confirmed from revenue.scot — was 175000 (incorrect)
  basicRate: 0.05,
  higherRate: 0.10,
  higherThreshold: 750000,   // confirmed: basic rate applies up to £750k
  additionalRate: 0.12,
  additionalThreshold: 1500000,  // 12% applies above £1.5m (correct per LBTT structure)
};

// Wales WLT 2026-27 — verified against gov.wales/land-transaction-tax-rates-and-bands (2026-05-16)
// Bands: nil 0% (≤£225k) | standard 6% (£225k-£400k) | higher 7.5% (£400k-£750k) | rate3 10% (£750k-£1.5m) | additional 12% (>£1.5m)
export const WLT_RATES = {
  nilRateThreshold: 225000,
  standardRate: 0.06,
  higherRate: 0.075,
  higherThreshold: 400000,
  rate3: 0.10,
  rate3Threshold: 750000,
  additionalRate: 0.12,
  additionalThreshold: 1_500_000,
};

// Northern Ireland Land Transaction Tax (LTT) 2026-27
// FLAG: verify rates against HMRC NI
export const NILTT_RATES = {
  nilRateThreshold: 125000,
  rate1Threshold: 250000,   // 1% up to £250k
  rate2Threshold: 500000,  // 5% up to £500k
  rate3Threshold: 1_000_000, // 8% up to £1m
  rate1: 0.01,
  rate2: 0.05,
  rate3: 0.08,
  rate4: 0.10,
};

export function computeStampDuty(price: number, isFirstTimeBuyer: boolean = false): number {
  const { firstTimeBuyerThreshold, firstTimeBuyerUpperThreshold, nilRateThreshold, lowerRateThreshold, higherRateThreshold, additionalHigherThreshold, firstTimeBuyerRate, standardRate, higherRate, additionalHigherRate, surchargeRate } = STAMP_DUTY_RATES;

  // First-time buyer relief: nil rate up to £425k if price <= £625k
  if (isFirstTimeBuyer && price <= firstTimeBuyerUpperThreshold) {
    if (price <= firstTimeBuyerThreshold) return 0;
    return (price - firstTimeBuyerThreshold) * firstTimeBuyerRate;
  }

  // Standard nil rate
  if (price <= nilRateThreshold) return 0;
  if (price <= lowerRateThreshold) return (price - nilRateThreshold) * standardRate;
  if (price <= higherRateThreshold) return 2500 + (price - lowerRateThreshold) * higherRate;
  if (price <= additionalHigherThreshold) return 37500 + (price - higherRateThreshold) * additionalHigherRate;
  return 93750 + (price - additionalHigherThreshold) * surchargeRate;
}

// Inheritance Tax 2026-27
export const INHERITANCE_TAX = {
  nilRateBand: 325000,           // Standard nil-rate band (frozen until 2028)
  residenceNilRateBand: 175000,   // Additional residence nil-rate band (phased in)
  annualGiftExemption: 3000,     // Annual IHT gift exemption (frozen)
  taxRate: 0.40,                  // Standard IHT rate
  reducedRate: 0.36,              // Reduced rate if >10% left to charity
  // Taper thresholds (for gifts within 3-7 years before death)
  // HMRC taper relief: the % figure is the portion of the gift's IHT that is CHARGEABLE
  // 3-4 yrs: 20% chargeable (80% relieved), 4-5 yrs: 40% chargeable (60% relieved),
  // 5-6 yrs: 60% chargeable (40% relieved), 6-7 yrs: 80% chargeable (20% relieved)
  // Keys match GIFT_TIMING_OPTIONS values in UkInheritanceTaxCalculator
  taperThresholds: {
    "3_4": 0.20,   // 3-4 years before death — 80% of IHT relieved
    "4_5": 0.40,   // 4-5 years before death — 60% of IHT relieved
    "5_6": 0.60,   // 5-6 years before death — 40% of IHT relieved
    "6_7": 0.80,   // 6-7 years before death — 20% of IHT relieved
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

// HMRC Customs & International Trade Thresholds 2026-27
// FB92 threshold confirmed: £10,000 since April 2021, frozen at this level
export const HMRC_THRESHOLDS = {
  fb92CashDeclaration: 10_000,  // FB92: declare cash carried into/out of UK if over £10,000
};

// Working Tax Credit 2026-27 (frozen thresholds — approximate)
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
  // Example childcare cost tiers (annual, used as defaults in API/UI)
  childcareCostsExample: { low: 6000, medium: 12000, high: 18000 },
};

// Universal Credit 2026-27
// Source: gov.uk/universal-credit/what-youll-get (confirmed April 2026)
export const UNIVERSAL_CREDIT = {
  workAllowance: 404,         // Monthly work allowance (single, no housing costs) — confirmed April 2026
  taperRate: 0.55,           // 55% taper on earnings above work allowance
  noWorkAllowanceTaper: 1.0, // 100% taper when no work allowance applies
  // Standard allowances — monthly (confirmed from gov.uk)
  standardAllowances: {
    "single-25-plus": 424.90,    // Single, 25 or over
    "single-18-24": 338.58,      // Single, 18-24
    "couple-25-plus": 666.97,    // Couple, 25 or over
    "couple-18-24": 528.34,      // Couple, 18-24
  },
  // Child element — monthly (confirmed from gov.uk: £303.94 per child, extra £47.94 for first child born before 6 April 2017)
  childElement: {
    basePerChild: 303.94,              // Base rate per child
    firstBornSupplement: 47.94,        // Extra for first child born before 6 April 2017
  },
  // Disabled child additions — monthly (confirmed from gov.uk: lower £164.79, higher £514.71)
  disabledChildAddition: {
    lower: 164.79,   // Lower rate disabled child
    middle: 514.71,  // Higher rate disabled child
  },
  // Carer element — monthly (confirmed from gov.uk: £209.34)
  carerElement: 209.34,
  // Capacity for work element — monthly
  // FLAG: values differ significantly from current gov.uk extra amounts (217.26/429.80) — may be outdated or different component; needs verification
  capacityForWorkElement: {
    limited: 132.89,      // Limited capability for work
    severelyLimited: 359.26, // Severely limited capability for work
  },
  // Local Housing Allowance caps — monthly (approximate 2026-27 national averages for 1-bedroom; varies by local authority)
  // Conservative national averages; London and high-rent areas are significantly higher
  lhaCaps: {
    "single-25-plus": 950,
    "single-18-24": 950,
    "couple-25-plus": 1100,
    "couple-18-24": 1100,
  },
};

// Child Tax Credit 2026-27 (frozen thresholds — approximate)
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
  { year: 2025, rate: 3.4 },  // confirmed from ONS consumer price inflation Dec 2025
];

// UK Savings Account Types with typical rates (2026-27)
export const SAVINGS_ACCOUNT_TYPES: Array<{ id: string; name: string; description: string; typicalRate: number; icon: string }> = [
  { id: "easy_access", name: "Easy Access", description: "Withdraw anytime, no penalties", typicalRate: 3.25, icon: "🔓" },
  { id: "notice_30", name: "30-Day Notice", description: "30 days notice for withdrawals", typicalRate: 4.10, icon: "📅" },
  { id: "notice_90", name: "90-Day Notice", description: "90 days notice for withdrawals", typicalRate: 4.45, icon: "📆" },
  { id: "fixed_1yr", name: "1-Year Fixed Rate", description: "Locked in for 1 year", typicalRate: 4.75, icon: "🔒" },
  { id: "fixed_2yr", name: "2-Year Fixed Rate", description: "Locked in for 2 years", typicalRate: 4.50, icon: "🔐" },
  { id: "isa_easy", name: "Cash ISA (Easy Access)", description: "Tax-free savings", typicalRate: 3.50, icon: "🛡️" },
  { id: "isa_fixed", name: "ISA (Fixed Rate)", description: "Tax-free, fixed term", typicalRate: 4.00, icon: "🏦" },
  { id: "lisa", name: "Lifetime ISA", description: "25% bonus, property/retirement", typicalRate: 4.25, icon: "🏠" },
];
