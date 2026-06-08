/**
 * Zod validation schemas for all API endpoints
 */

import { z } from "zod";
import { STUDENT_LOAN_THRESHOLDS, CGT_RATES } from "./uk-tax-data";

// ─── Common ──────────────────────────────────────────────────────────────────

export const CountrySchema = z.enum(["england", "scotland", "wales", "northern_ireland"]);

export type Country = z.infer<typeof CountrySchema>;

export const EmailSchema = z.string().email().max(255);

export const SlugSchema = z.string().min(1).max(100).regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]$/i, "Must be a valid slug (letters, numbers, hyphens, no leading/trailing hyphens)");

export const SessionIdSchema = z.string().min(1, "Session ID required");

// ─── UK Tax Engine ────────────────────────────────────────────────────────────

export const IncomeTaxGetSchema = z.object({
  grossAnnual: z.coerce.number().finite().int().min(0).max(10_000_000).default(0),
  country: CountrySchema.default("england"),
  pensionAnnual: z.coerce.number().finite().int().min(0).max(1_000_000).default(0),
});

export const IncomeTaxPostSchema = z.object({
  taxableIncome: z.coerce.number().finite().int().min(0).max(10_000_000).default(0),
  country: CountrySchema.default("england"),
});

export const MarginalRateSchema = z.object({
  income: z.coerce.number().finite().int().min(0).max(10_000_000).default(0),
  country: CountrySchema.default("england"),
});

export const NationalInsuranceSchema = z.object({
  grossAnnual: z.coerce.number().finite().int().min(0).max(10_000_000).default(0),
});

export const PersonalAllowanceSchema = z.object({
  income: z.coerce.number().finite().int().min(0).max(10_000_000).default(0),
  country: CountrySchema.default("england"),
});

export const TaxBandsSchema = z.object({
  income: z.coerce.number().finite().int().min(0).max(10_000_000).default(0),
  country: CountrySchema.default("england"),
});

export const DividendSchema = z.object({
  dividendAmount: z.coerce.number().finite().int().min(0).max(10_000_000).default(0),
  incomeTaxBand: z.enum(["basic", "higher", "additional"]).default("basic"),
});

export const SavingsSchema = z.object({
  savingsBalance: z.coerce.number().finite().min(0).max(10_000_000).default(0),
  annualRate: z.coerce.number().finite().min(0).max(100).default(0),
  incomeTaxBand: z.enum(["basic", "higher", "additional"]).default("basic"),
});

export const MarriageAllowanceSchema = z.object({
  transferorIncome: z.coerce.number().finite().int().min(0).max(10_000_000).default(0),
  transfereeIncome: z.coerce.number().finite().int().min(0).max(10_000_000).default(0),
});

export const ChildBenefitSchema = z.object({
  householdIncome: z.coerce.number().finite().min(0).max(10_000_000).default(0),
  numChildren: z.coerce.number().finite().int().min(1).max(10).default(1),
});

export const NICreditsSchema = z.object({
  currentQualifyingYears: z.coerce.number().finite().int().min(0).max(52).default(0),
  // Tax year format: "YYYY-YY" e.g. "2024-25", validated with regex
  gapYears: z.array(z.string().regex(/^\d{4}-\d{2}$/, "Must be tax year format YYYY-YY (e.g. 2024-25)")).max(35).default([]),
});

export const NIGapSchema = z.object({
  currentQualifyingYears: z.coerce.number().finite().int().min(0).max(35).default(0),
  missingYears: z.coerce.number().finite().int().min(0).max(35).default(0),
  taxBand: z.enum(["basic", "higher", "additional"]).default("basic"),
  contributionType: z.enum(["class2", "class3"]).default("class3"),
});

export const StudentLoanSchema = z.object({
  loanType: z.enum(["none", "plan1", "plan2", "plan4", "postgraduate"]).default("none"),
  salary: z.coerce.number().finite().int().min(0).max(10_000_000).default(0),
  plan1Threshold: z.coerce.number().finite().int().min(0).max(100_000).default(24000),
  plan2Threshold: z.coerce.number().finite().int().min(0).max(100_000).default(STUDENT_LOAN_THRESHOLDS.plan2),
  plan4Threshold: z.coerce.number().finite().int().min(0).max(100_000).default(31495),
  postgraduateThreshold: z.coerce.number().finite().int().min(0).max(100_000).default(0),
});

export const InheritanceSchema = z.object({
  estateValue: z.coerce.number().finite().min(0).max(100_000_000).default(0),
  giftsInLast7Years: z.coerce.number().finite().min(0).max(10_000_000).default(0),
  giftTiming: z.enum(["none", "3_4", "4_5", "5_6", "6_7"]).default("none"),
  annualGiftsFromIncome: z.coerce.number().finite().min(0).max(1_000_000).default(0),
  charityPercentage: z.coerce.number().finite().min(0).max(100).default(0),
  spouseExemption: z.boolean().default(false),
  residenceNilRateBandUsed: z.coerce.number().finite().min(0).max(1_000_000).default(0),
});

export const TaxCreditsSchema = z.object({
  isLoneParent: z.boolean().default(false),
  isDisabled: z.boolean().default(false),
  isSeverelyDisabled: z.boolean().default(false),
  numberOfChildren: z.coerce.number().finite().int().min(0).max(10).default(0),
  annualIncome: z.coerce.number().finite().min(0).max(200_000).default(0),
  childcareCosts: z.enum(["none", "low", "medium", "high"]).default("none"),
  hoursPerWeek: z.coerce.number().finite().int().min(0).max(80).default(35),
});

export const StatePensionAgeSchema = z.object({
  birthYear: z.coerce.number().finite().int().min(1900).max(2010).default(1980),
  birthMonth: z.coerce.number().finite().int().min(1).max(12).default(1),
});

export const LifetimeISASchema = z.object({
  annualContribution: z.coerce.number().finite().min(0).max(4000).default(4000),
  years: z.coerce.number().finite().int().min(1).max(50).default(25),
  growthRate: z.coerce.number().finite().min(0).max(20).default(5),
  goal: z.enum(["first_home", "retirement", "other"]).default("first_home"),
  alreadyContributed: z.coerce.number().finite().min(0).max(200_000).default(0),
});

export const CryptoCGTSchema = z.object({
  disposalProceeds: z.coerce.number().finite().min(0).max(1_000_000_000).default(0),
  costBasis: z.coerce.number().finite().min(0).max(1_000_000_000).default(0),
  annualGainUsed: z.coerce.number().finite().min(0).max(CGT_RATES.annualExemption).default(0),
  incomeTaxBand: z.enum(["basic", "higher", "additional"]).default("basic"),
});

export const CGTLossCarryForwardSchema = z.object({
  years: z.array(z.object({
    year: z.string().regex(/^\d{4}-\d{2}$/, "Must be tax year format YYYY-YY (e.g. 2024-25)"),
    gains: z.coerce.number().finite().min(0),
    losses: z.coerce.number().finite().min(0),
  })).max(10).default([]),
  projectedGain: z.coerce.number().finite().min(0).max(100_000_000).default(0),
  cgtRate: z.coerce.number().finite().min(0).max(1).default(0.20),
});

export const CapitalGainsSchema = z.object({
  proceeds: z.coerce.number().finite().int().min(0).max(1_000_000_000).default(0),
  cost: z.coerce.number().finite().int().min(0).max(1_000_000_000).default(0),
  assetType: z.enum(["property", "shares", "crypto", "business", "other"]).default("other"),
  incomeTaxBand: z.enum(["basic", "higher", "additional"]).default("higher"),
  residenceRelief: z.enum(["none", "full", "partial"]).default("none"),
  residenceReliefAmount: z.coerce.number().finite().int().min(0).max(1_000_000_000).default(0),
  hasLetPropertyElection: z.boolean().default(false),
  isRightToBuy: z.boolean().default(false),
  rightToBuyDiscount: z.coerce.number().finite().int().min(0).max(1_000_000_000).default(0),
  claimsBADR: z.boolean().default(false),
  annualGainUsed: z.coerce.number().finite().int().min(0).max(CGT_RATES.annualExemption).default(0),
  allowableLosses: z.coerce.number().finite().int().min(0).max(1_000_000_000).default(0),
  previousYearLosses: z.coerce.number().finite().int().min(0).max(5_000).default(0),  // Previous-year CGT loss cap (HMRC rule)
});

export const CapitalGainsCalculatorSchema = z.object({
  proceeds: z.coerce.number().finite().min(0).max(1_000_000_000).default(0),
  cost: z.coerce.number().finite().min(0).max(1_000_000_000).default(0),
  assetType: z.enum(["shares", "property", "other"]).default("shares"),
  annualGainUsed: z.coerce.number().finite().min(0).max(CGT_RATES.annualExemption).default(0),
  incomeTaxBand: z.enum(["basic", "higher", "additional"]).default("basic"),
});

export const StampDutySchema = z.object({
  propertyPrice: z.coerce.number().finite().int().min(0).max(100_000_000).default(0),
  isFirstTimeBuyer: z.boolean().default(false),
  isAdditionalProperty: z.boolean().default(false),
  country: CountrySchema.default("england"),
});

export const VATSchema = z.object({
  amount: z.coerce.number().finite().int().min(0).max(1_000_000_000).default(0),
  rateType: z.enum(["standard", "reduced", "zero", "custom"]).default("standard"),
  customRate: z.coerce.number().finite().min(0).max(100).default(20),
  mode: z.enum(["add", "remove"]).default("add"),
});

export const RentalYieldSchema = z.object({
  propertyValue: z.coerce.number().finite().int().min(0).max(100_000_000).default(250000),
  monthlyRent: z.coerce.number().finite().int().min(0).max(1_000_000).default(1200),
  mortgageType: z.enum(["none", "repayment", "interest_only"]).default("repayment"),
  depositPercent: z.coerce.number().finite().min(0).max(100).default(25),
  interestRate: z.coerce.number().finite().min(0).max(100).default(5.5),
  mortgageTermYears: z.coerce.number().finite().int().min(1).max(40).default(25),
  voidWeeks: z.coerce.number().finite().int().min(0).max(52).default(2),
  annualMaintenance: z.coerce.number().finite().int().min(0).max(1_000_000).default(1500),
  annualInsurance: z.coerce.number().finite().int().min(0).max(1_000_000).default(300),
  annualManagementFee: z.coerce.number().finite().min(0).max(100).default(10),
  otherAnnualCosts: z.coerce.number().finite().int().min(0).max(1_000_000).default(0),
  incomeTaxBand: z.enum(["basic", "higher", "additional"]).default("basic"),
});

export const UkTaxCompareScenarioSchema = z.object({
  grossAnnual: z.coerce.number().finite().int().min(0).max(10_000_000).default(0),
  country: CountrySchema.default("england"),
  studentLoanPlan: z.enum(["none", "plan1", "plan2", "plan4", "postgraduate"]).default("none"),
  pensionContributionAnnual: z.coerce.number().finite().int().min(0).max(1_000_000).default(0),
  salarySacrificeAnnual: z.coerce.number().finite().int().min(0).max(1_000_000).default(0),
  giftAidAnnual: z.coerce.number().finite().int().min(0).max(100_000).default(0),
});

export const UkTaxCompareSchema = z.object({
  scenarioA: UkTaxCompareScenarioSchema.optional(),
  scenarioB: UkTaxCompareScenarioSchema.optional(),
});

// ─── Stripe ───────────────────────────────────────────────────────────────────

export const StripeCheckoutSchema = z.object({});

export const StripeVerifySchema = z.object({
  sessionId: SessionIdSchema,
});

// ─── Calculations ─────────────────────────────────────────────────────────────

export const CalculationsGetSchema = z.object({
  limit: z.coerce.number().finite().int().min(1).max(50).default(20),
});

export const CalculationInputSchema = z.record(z.string(), z.union([z.string(), z.number()]));

export const CalculationResultSchema = z.record(z.string(), z.union([z.string(), z.number()]));

export const CalculationsPostSchema = z.object({
  calculatorSlug: SlugSchema,
  inputs: CalculationInputSchema.optional(),
  results: CalculationResultSchema.optional(),
});

// ─── Waitlist ─────────────────────────────────────────────────────────────────

export const WaitlistSchema = z.object({
  email: EmailSchema,
});

// ─── Type exports ─────────────────────────────────────────────────────────────

export type IncomeTaxGet = z.infer<typeof IncomeTaxGetSchema>;
export type IncomeTaxPost = z.infer<typeof IncomeTaxPostSchema>;
export type MarginalRate = z.infer<typeof MarginalRateSchema>;
export type NationalInsurance = z.infer<typeof NationalInsuranceSchema>;
export type PersonalAllowance = z.infer<typeof PersonalAllowanceSchema>;
export type TaxBands = z.infer<typeof TaxBandsSchema>;
export type Dividend = z.infer<typeof DividendSchema>;
export type Savings = z.infer<typeof SavingsSchema>;
export type MarriageAllowance = z.infer<typeof MarriageAllowanceSchema>;
export type ChildBenefit = z.infer<typeof ChildBenefitSchema>;
export type NICredits = z.infer<typeof NICreditsSchema>;
export type NIGap = z.infer<typeof NIGapSchema>;
export type StudentLoan = z.infer<typeof StudentLoanSchema>;
export type Inheritance = z.infer<typeof InheritanceSchema>;
export type TaxCredits = z.infer<typeof TaxCreditsSchema>;
export type StatePensionAge = z.infer<typeof StatePensionAgeSchema>;
export type LifetimeISA = z.infer<typeof LifetimeISASchema>;
export type CryptoCGT = z.infer<typeof CryptoCGTSchema>;
export type CGTLossCarryForward = z.infer<typeof CGTLossCarryForwardSchema>;
export type CapitalGains = z.infer<typeof CapitalGainsSchema>;
export type CapitalGainsCalculator = z.infer<typeof CapitalGainsCalculatorSchema>;
export type StampDuty = z.infer<typeof StampDutySchema>;
export type VAT = z.infer<typeof VATSchema>;
export type RentalYield = z.infer<typeof RentalYieldSchema>;
export type UkTaxCompareScenario = z.infer<typeof UkTaxCompareScenarioSchema>;
export type UkTaxCompare = z.infer<typeof UkTaxCompareSchema>;
export type StripeCheckout = z.infer<typeof StripeCheckoutSchema>;
export type StripeVerify = z.infer<typeof StripeVerifySchema>;
export type CalculationsGet = z.infer<typeof CalculationsGetSchema>;
export type CalculationsPost = z.infer<typeof CalculationsPostSchema>;
export type Waitlist = z.infer<typeof WaitlistSchema>;