import { z } from "zod";

/**
 * Zod validation schemas for UK calculators
 */

export const ukSalaryHourlySchema = z.object({
  grossAnnual: z.number()
    .min(0, "Monthly income must be positive")
    .max(10_000_000, "Salary must be under £10,000,000"),
  hoursPerWeek: z.number()
    .min(1, "Hours per week must be at least 1")
    .max(168, "Hours per week cannot exceed 168"),
  weeksPerYear: z.number()
    .min(1, "Weeks per year must be at least 1")
    .max(52, "Weeks per year cannot exceed 52"),
  includeCommute: z.boolean(),
  commuteCostPerDay: z.number()
    .min(0, "Commute cost must be positive")
    .max(1000, "Commute cost seems too high"),
  country: z.enum(["england", "scotland", "northern_ireland"]),
});

export const ukTakeHomePaySchema = z.object({
  grossAnnual: z.number()
    .min(0, "Annual salary must be positive")
    .max(10_000_000, "Salary must be under £10,000,000"),
  country: z.enum(["england", "wales", "scotland", "northern_ireland"]),
  studentLoanPlan: z.enum(["none", "plan2", "plan1", "plan4", "postgraduate"]),
  pensionContributionAnnual: z.number()
    .min(0, "Pension contribution must be positive")
    .max(1_000_000, "Pension contribution seems too high"),
  showAnniversaryMode: z.boolean(),
});

export const ukVatSchema = z.object({
  amount: z.number()
    .min(0, "Amount must be positive")
    .max(1_000_000_000, "Amount exceeds maximum allowed"),
  vatRate: z.enum(["standard", "reduced", "zero"]),
  isReverseCharge: z.boolean(),
});

export const ukStampDutySchema = z.object({
  propertyPrice: z.number()
    .min(0, "Property price must be positive")
    .max(100_000_000, "Property price exceeds maximum allowed"),
  isFirstTimeBuyer: z.boolean(),
  isAdditionalProperty: z.boolean(),
  isNonResident: z.boolean(),
});

export const ukChildBenefitSchema = z.object({
  numberOfChildren: z.number()
    .min(1, "At least one child required")
    .max(20, "Maximum 20 children supported"),
  grossIncome: z.number()
    .min(0, "Income must be positive")
    .max(10_000_000, "Income exceeds maximum allowed"),
  partnerIncome: z.number()
    .min(0, "Partner income must be positive")
    .max(10_000_000, "Partner income exceeds maximum"),
  weeksPerYear: z.number()
    .min(1, "Weeks per year must be at least 1")
    .max(52, "Weeks per year cannot exceed 52"),
});

export const ukCapitalGainsSchema = z.object({
  disposalProceeds: z.number()
    .min(0, "Proceeds must be positive")
    .max(1_000_000_000, "Proceeds exceed maximum allowed"),
  acquisitionCost: z.number()
    .min(0, "Acquisition cost must be positive")
    .max(1_000_000_000, "Cost exceeds maximum allowed"),
  daysOwned: z.number()
    .min(0, "Days owned must be positive")
    .max(36500, "Days owned exceeds maximum (100 years)"),
  isResidential: z.boolean(),
  isUkResident: z.boolean(),
});

export const ukStudentLoanSchema = z.object({
  annualIncome: z.number()
    .min(0, "Annual income must be positive")
    .max(10_000_000, "Income exceeds maximum allowed"),
  planType: z.enum(["plan1", "plan2", "plan4", "postgraduate"]),
  currentDebt: z.number()
    .min(0, "Debt must be positive")
    .max(1_000_000, "Debt exceeds maximum allowed"),
  salarySacrificeAnnual: z.number()
    .min(0, "Sacrifice amount must be positive"),
});

export const ukDividendTaxSchema = z.object({
  dividendIncome: z.number()
    .min(0, "Dividend income must be positive")
    .max(100_000_000, "Income exceeds maximum allowed"),
  basicRateIncome: z.number()
    .min(0, "Basic rate income must be positive")
    .max(100_000_000, "Income exceeds maximum allowed"),
  salaryIncome: z.number()
    .min(0, "Salary must be positive")
    .max(100_000_000, "Income exceeds maximum allowed"),
  companyName: z.string().optional(),
});

export const ukPensionWithdrawalSchema = z.object({
  totalPensionPot: z.number()
    .min(0, "Pension pot must be positive")
    .max(100_000_000, "Pot size exceeds maximum allowed"),
  annualWithdrawal: z.number()
    .min(0, "Withdrawal must be positive")
    .max(100_000_000, "Withdrawal exceeds maximum"),
  currentAge: z.number()
    .min(18, "Age must be at least 18")
    .max(100, "Age must be 100 or less"),
  targetAge: z.number()
    .min(18, "Age must be at least 18")
    .max(120, "Age must be 120 or less"),
  isEnhancedProtection: z.boolean(),
  isUnderPensionAge: z.boolean(),
});

export const ukMaternityPaySchema = z.object({
  averageWeeklyEarnings: z.number()
    .min(0, "Average weekly earnings must be positive")
    .max(100_000, "Earnings exceed maximum allowed"),
  weeksOnLeave: z.number()
    .min(1, "Weeks on leave must be at least 1")
    .max(52, "Weeks cannot exceed 52"),
  startDate: z.string().refine((d) => !isNaN(Date.parse(d)), "Invalid start date"),
  hasPartner: z.boolean(),
  partnerWeeks: z.number()
    .min(0, "Weeks cannot be negative")
    .max(50, "Weeks cannot exceed 50"),
});

export const ukOvertimeSchema = z.object({
  baseSalary: z.number()
    .min(0, "Base salary must be positive")
    .max(10_000_000, "Salary exceeds maximum"),
  hoursPerWeek: z.number()
    .min(1, "Hours per week must be at least 1")
    .max(168, "Hours cannot exceed 168"),
  overtimeHoursPerWeek: z.number()
    .min(0, "Overtime hours cannot be negative")
    .max(80, "Overtime hours seem excessive"),
  hourlyRate: z.number()
    .min(0, "Hourly rate must be positive"),
  overtimeRate: z.number()
    .min(1, "Overtime rate must be at least 1x")
    .max(10, "Overtime rate cannot exceed 10x"),
});

export const ukUniversalCreditSchema = z.object({
  monthlyIncome: z.number()
    .min(0, "Income must be positive")
    .max(1_000_000, "Income exceeds maximum"),
  rentAmount: z.number()
    .min(0, "Rent must be positive")
    .max(10000, "Rent seems too high"),
  councilTaxAmount: z.number()
    .min(0, "Council tax must be positive"),
  children: z.number()
    .min(0, "Number of children cannot be negative")
    .max(10, "Maximum 10 children supported"),
  hasDisability: z.boolean(),
  hasCarer: z.boolean(),
  region: z.enum(["london", "rest_of_england", "scotland", "wales", "northern_ireland"]),
});

export const ukBonusCalculatorSchema = z.object({
  baseSalary: z.number()
    .min(0, "Base salary must be positive")
    .max(10_000_000, "Salary exceeds maximum"),
  bonusAmount: z.number()
    .min(0, "Bonus must be positive")
    .max(10_000_000, "Bonus exceeds maximum"),
  bonusType: z.enum(["discretionary", "guaranteed", "performance"]),
  performanceRating: z.number()
    .min(1, "Rating must be at least 1")
    .max(5, "Rating cannot exceed 5"),
});

export const ukInheritanceTaxSchema = z.object({
  estateValue: z.number()
    .min(0, "Estate value must be positive")
    .max(1_000_000_000, "Estate value exceeds maximum"),
  spouseExemption: z.boolean(),
  charityExemption: z.number()
    .min(0, "Charity exemption must be positive"),
  annualGifts: z.number()
    .min(0, "Annual gifts must be positive"),
  previousGifts: z.number()
    .min(0, "Previous gifts must be positive"),
  residenceNilRateBand: z.number()
    .min(0, "RNRB must be positive")
    .max(175000, "RNRB cannot exceed £175,000"),
});

export const ukSelfEmployedTaxSchema = z.object({
  annualTurnover: z.number()
    .min(0, "Turnover must be positive")
    .max(10_000_000, "Turnover exceeds maximum"),
  allowableExpenses: z.number()
    .min(0, "Expenses must be positive")
    .max(10_000_000, "Expenses exceed maximum"),
  pensionContributions: z.number()
    .min(0, "Contributions must be positive"),
  giftAidDonations: z.number()
    .min(0, "Donations must be positive"),
  studentLoanRepayments: z.boolean(),
  yearEnd: z.enum(["2024", "2025", "2026"]),
  hasPartner: z.boolean(),
});

export const ukMarriageAllowanceSchema = z.object({
  transferorIncome: z.number()
    .min(0, "Income must be positive")
    .max(1_000_000, "Income exceeds maximum"),
  transfereeIncome: z.number()
    .min(0, "Transferee income must be positive")
    .max(1_000_000, "Income exceeds maximum"),
  transferYear: z.enum(["2024-25", "2023-24", "2022-23", "earlier"]),
  previousYearsClaimed: z.number()
    .min(0, "Years claimed cannot be negative")
    .max(4, "Cannot claim more than 4 years"),
});

export const ukSideHustleTaxSchema = z.object({
  annualIncome: z.number()
    .min(0, "Income must be positive")
    .max(1_000_000, "Income exceeds maximum"),
  businessExpenses: z.number()
    .min(0, "Expenses must be positive")
    .max(1_000_000, "Expenses exceed maximum"),
  isTradingAllowance: z.boolean(),
  otherEmploymentIncome: z.number()
    .min(0, "Other income must be positive"),
});

export const ukBudgetSchema = z.object({
  monthlyIncome: z.number()
    .min(0, "Income must be positive")
    .max(1_000_000, "Income exceeds maximum"),
  housingCosts: z.number()
    .min(0, "Housing costs must be positive"),
  utilityCosts: z.number()
    .min(0, "Utility costs must be positive"),
  foodCosts: z.number()
    .min(0, "Food costs must be positive"),
  transportCosts: z.number()
    .min(0, "Transport costs must be positive"),
  debtRepayments: z.number()
    .min(0, "Debt payments must be positive"),
  savingsGoal: z.number()
    .min(0, "Savings goal must be positive"),
});

export const ukLandlordProfitSchema = z.object({
  rentalIncome: z.number()
    .min(0, "Rental income must be positive")
    .max(10_000_000, "Income exceeds maximum"),
  mortgageInterest: z.number()
    .min(0, "Mortgage interest must be positive"),
  propertyManagementFees: z.number()
    .min(0, "Fees must be positive"),
  maintenanceCosts: z.number()
    .min(0, "Maintenance costs must be positive"),
  otherExpenses: z.number()
    .min(0, "Other expenses must be positive"),
  wearAndTearAllowance: z.number()
    .min(0, "Allowance must be positive"),
  isFurnished: z.boolean(),
  isHMO: z.boolean(),
});

export type UkSalaryHourlyInput = z.infer<typeof ukSalaryHourlySchema>;
export type UkTakeHomePayInput = z.infer<typeof ukTakeHomePaySchema>;
export type UkVatInput = z.infer<typeof ukVatSchema>;
export type UkStampDutyInput = z.infer<typeof ukStampDutySchema>;
export type UkChildBenefitInput = z.infer<typeof ukChildBenefitSchema>;
export type UkCapitalGainsInput = z.infer<typeof ukCapitalGainsSchema>;
export type UkStudentLoanInput = z.infer<typeof ukStudentLoanSchema>;
export type UkDividendTaxInput = z.infer<typeof ukDividendTaxSchema>;
export type UkPensionWithdrawalInput = z.infer<typeof ukPensionWithdrawalSchema>;
export type UkMaternityPayInput = z.infer<typeof ukMaternityPaySchema>;
export type UkOvertimeInput = z.infer<typeof ukOvertimeSchema>;
export type UkUniversalCreditInput = z.infer<typeof ukUniversalCreditSchema>;
export type UkBonusCalculatorInput = z.infer<typeof ukBonusCalculatorSchema>;
export type UkInheritanceTaxInput = z.infer<typeof ukInheritanceTaxSchema>;
export type UkSelfEmployedTaxInput = z.infer<typeof ukSelfEmployedTaxSchema>;
export type UkMarriageAllowanceInput = z.infer<typeof ukMarriageAllowanceSchema>;
export type UkSideHustleTaxInput = z.infer<typeof ukSideHustleTaxSchema>;
export type UkBudgetInput = z.infer<typeof ukBudgetSchema>;
export type UkLandlordProfitInput = z.infer<typeof ukLandlordProfitSchema>;