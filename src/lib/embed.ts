type LazyComponent = () => Promise<{ default: unknown }>;

interface CalculatorEntry {
  name: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  importFn: () => Promise<any>;
}

export const CALCULATOR_MAP: Record<string, CalculatorEntry> = {
  "real-hourly-rate": {
    name: "Real Hourly Rate Calculator",
    importFn: () => import("@/components/calculators/RealHourlyRateCalculator"),
  },
  "fire-calculator": {
    name: "FIRE Calculator",
    importFn: () => import("@/components/calculators/FireCalculator"),
  },
  "coast-fire": {
    name: "Coast FIRE Calculator",
    importFn: () => import("@/components/calculators/CoastFireCalculator"),
  },
  "fat-fire": {
    name: "Fat FIRE Calculator",
    importFn: () => import("@/components/calculators/FatFireCalculator"),
  },
  "barista-fire": {
    name: "Barista FIRE Calculator",
    importFn: () => import("@/components/calculators/BaristaFireCalculator"),
  },
  "side-hustle-profit": {
    name: "Side Hustle Profit Calculator",
    importFn: () => import("@/components/calculators/SideHustleProfitCalculator"),
  },
  "salary-hourly-converter": {
    name: "Salary → Hourly Converter",
    importFn: () => import("@/components/calculators/SalaryHourlyConverter"),
  },
  "life-energy": {
    name: "Life Energy Calculator",
    importFn: () => import("@/components/calculators/LifeEnergyCalculator"),
  },
  "pay-raise-impact": {
    name: "Pay Raise Impact Calculator",
    importFn: () => import("@/components/calculators/PayRaiseImpactCalculator"),
  },
  "debt-snowball-avalanche": {
    name: "Debt Snowball vs Avalanche Calculator",
    importFn: () => import("@/components/calculators/DebtSnowballAvalanche"),
  },
  "loan-prepayment": {
    name: "Loan Prepayment Calculator",
    importFn: () => import("@/components/calculators/LoanPrepaymentCalculator"),
  },
  "pslf-calculator": {
    name: "PSLF Calculator",
    importFn: () => import("@/components/calculators/PslfCalculator"),
  },
  "refinance-breakeven": {
    name: "Refinance Breakeven Calculator",
    importFn: () => import("@/components/calculators/RefinanceBreakevenCalculator"),
  },
  "401k-match-maximizer": {
    name: "401(k) Match Maximizer",
    importFn: () => import("@/components/calculators/Match401kCalculator"),
  },
  "net-worth-benchmark": {
    name: "Net Worth Benchmark Calculator",
    importFn: () => import("@/components/calculators/NetWorthBenchmark"),
  },
  "investment-risk-profiler": {
    name: "Investment Risk Profiler",
    importFn: () => import("@/components/calculators/InvestmentRiskProfiler"),
  },
  "how-long-will-money-last": {
    name: "How Long Will Money Last Calculator",
    importFn: () => import("@/components/calculators/HowLongWillMoneyLast"),
  },
  "windfall-impact": {
    name: "Windfall Impact Calculator",
    importFn: () => import("@/components/calculators/WindfallImpactCalculator"),
  },
  // UK Calculators
  "uk-take-home-pay": {
    name: "UK Take-Home Pay Calculator",
    importFn: () => import("@/components/calculators/UkTakeHomePayCalculator"),
  },
  "uk-income-tax": {
    name: "UK Income Tax Calculator",
    importFn: () => import("@/components/calculators/UkIncomeTaxCalculator"),
  },
  "uk-national-insurance": {
    name: "UK National Insurance Calculator",
    importFn: () => import("@/components/calculators/UkNationalInsuranceCalculator"),
  },
  "uk-overtime": {
    name: "UK Overtime Calculator",
    importFn: () => import("@/components/calculators/UkOvertimeCalculator"),
  },
  "uk-pay-rise": {
    name: "UK Pay Rise Calculator",
    importFn: () => import("@/components/calculators/UkPayRiseCalculator"),
  },
  "uk-salary-hourly": {
    name: "UK Salary to Hourly Calculator",
    importFn: () => import("@/components/calculators/UkSalaryHourlyCalculator"),
  },
  "uk-student-loan": {
    name: "UK Student Loan Calculator",
    importFn: () => import("@/components/calculators/UkStudentLoanCalculator"),
  },
  "uk-self-employed-tax": {
    name: "UK Self-Employed Tax Calculator",
    importFn: () => import("@/components/calculators/UkSelfEmployedTaxCalculator"),
  },
  "uk-budget": {
    name: "UK Budget Calculator",
    importFn: () => import("@/components/calculators/UkBudgetCalculator"),
  },
  "uk-savings-interest-tax": {
    name: "UK Savings Interest Tax Calculator",
    importFn: () => import("@/components/calculators/UkSavingsInterestTaxCalculator"),
  },
  "uk-childcare-cost": {
    name: "UK Childcare Cost Calculator",
    importFn: () => import("@/components/calculators/UkChildcareCostCalculator"),
  },
  "uk-emergency-fund": {
    name: "UK Emergency Fund Calculator",
    importFn: () => import("@/components/calculators/UkEmergencyFundCalculator"),
  },
  "uk-pension-salary-sacrifice": {
    name: "UK Pension Salary Sacrifice Calculator",
    importFn: () => import("@/components/calculators/UkPensionSacrificeCalculator"),
  },
  "uk-capital-gains": {
    name: "UK Capital Gains Calculator",
    importFn: () => import("@/components/calculators/UkCapitalGainsCalculator"),
  },
  "uk-capital-gains-tax": {
    name: "UK Capital Gains Tax Calculator",
    importFn: () => import("@/components/calculators/UkCapitalGainsTaxCalculator"),
  },
  "uk-capital-gains-loss-carryforward": {
    name: "UK Capital Gains Loss Carryforward Calculator",
    importFn: () => import("@/components/calculators/UkCapitalGainsLossCarryforwardCalculator"),
  },
  "uk-debt-payoff": {
    name: "UK Debt Payoff Calculator",
    importFn: () => import("@/components/calculators/UkDebtPayoffCalculator"),
  },
  "uk-energy-bills": {
    name: "UK Energy Bills Calculator",
    importFn: () => import("@/components/calculators/UkEnergyBillsCalculator"),
  },
  "uk-state-pension-age": {
    name: "UK State Pension Age Calculator",
    importFn: () => import("@/components/calculators/UkStatePensionAgeCalculator"),
  },
  "uk-state-pension-forecast": {
    name: "UK State Pension Forecast Calculator",
    importFn: () => import("@/components/calculators/UkStatePensionForecastCalculator"),
  },
  "uk-vat": {
    name: "UK VAT Calculator",
    importFn: () => import("@/components/calculators/UkVatCalculator"),
  },
  "uk-stamp-duty": {
    name: "UK Stamp Duty Calculator",
    importFn: () => import("@/components/calculators/UkStampDutyCalculator"),
  },
  // API-backed UK calculators — added 2026-05-15
  "uk-dividend-tax": {
    name: "UK Dividend Tax Calculator",
    importFn: () => import("@/components/calculators/UkDividendTaxCalculator"),
  },
  "uk-child-benefit": {
    name: "UK Child Benefit Calculator",
    importFn: () => import("@/components/calculators/UkChildBenefitCalculator"),
  },
  "uk-crypto-tax": {
    name: "UK Crypto Tax Calculator",
    importFn: () => import("@/components/calculators/UkCryptoTaxCalculator"),
  },
  "uk-inheritance-tax": {
    name: "UK Inheritance Tax Calculator",
    importFn: () => import("@/components/calculators/UkInheritanceTaxCalculator"),
  },
  "uk-lifetime-isa": {
    name: "UK Lifetime ISA Calculator",
    importFn: () => import("@/components/calculators/UkLifetimeIsaDecisionCalculator"),
  },
  "uk-national-insurance-credits": {
    name: "UK National Insurance Credits Calculator",
    importFn: () => import("@/components/calculators/UkNationalInsuranceCreditsCalculator"),
  },
  "uk-national-insurance-gap": {
    name: "UK National Insurance Gap Calculator",
    importFn: () => import("@/components/calculators/UkNationalInsuranceGapCalculator"),
  },
  "uk-rental-yield": {
    name: "UK Rental Yield Calculator",
    importFn: () => import("@/components/calculators/UkRentalYieldCalculator"),
  },
  "uk-tax-credit": {
    name: "UK Tax Credits Calculator",
    importFn: () => import("@/components/calculators/UkTaxCreditChecker"),
  },
  "uk-bonus": {
    name: "UK Bonus Calculator",
    importFn: () => import("@/components/calculators/UkBonusCalculator"),
  },
  "uk-side-hustle-tax": {
    name: "UK Side Hustle Tax Calculator",
    importFn: () => import("@/components/calculators/UkSideHustleTaxCalculator"),
  },
  "uk-salary-sacrifice-optimizer": {
    name: "UK Salary Sacrifice Optimizer",
    importFn: () => import("@/components/calculators/UkSalarySacrificeOptimizer"),
  },
  // Additional embeddable UK calculators — added 2026-05-15
  "uk-affordability": {
    name: "UK Affordability Calculator",
    importFn: () => import("@/components/calculators/UkAffordabilityCalculator"),
  },
  "uk-mortgage-affordability": {
    name: "UK Mortgage Affordability Calculator",
    importFn: () => import("@/components/calculators/UkMortgageAffordabilityCalculator"),
  },
  "uk-buy-vs-rent": {
    name: "UK Buy vs Rent Calculator",
    importFn: () => import("@/components/calculators/UkBuyVsRentCalculator"),
  },
  "uk-fire": {
    name: "UK FIRE Calculator",
    importFn: () => import("@/components/calculators/UkFireCalculator"),
  },
  "uk-sole-trader-vs-limited": {
    name: "UK Sole Trader vs Limited Company Calculator",
    importFn: () => import("@/components/calculators/UkSoleTraderVsLimitedCalculator"),
  },
  "uk-rent-affordability": {
    name: "UK Rent Affordability Calculator",
    importFn: () => import("@/components/calculators/UkRentAffordabilityCalculator"),
  },
  "uk-loan": {
    name: "UK Loan Calculator",
    importFn: () => import("@/components/calculators/UkLoanCalculator"),
  },
  "uk-car-finance": {
    name: "UK Car Finance Calculator",
    importFn: () => import("@/components/calculators/UkCarFinanceCalculator"),
  },
  "uk-credit-card-payoff": {
    name: "UK Credit Card Payoff Calculator",
    importFn: () => import("@/components/calculators/UkCreditCardPayoffCalculator"),
  },
  "uk-premium-bonds": {
    name: "UK Premium Bonds Calculator",
    importFn: () => import("@/components/calculators/UkPremiumBondsCalculator"),
  },
  "uk-isa": {
    name: "UK ISA Calculator",
    importFn: () => import("@/components/calculators/UkIsaCalculator"),
  },
  "uk-inflation": {
    name: "UK Inflation Calculator",
    importFn: () => import("@/components/calculators/UkInflationCalculator"),
  },
  "uk-marriage-allowance": {
    name: "UK Marriage Allowance Calculator",
    importFn: () => import("@/components/calculators/UkMarriageAllowanceCalculator"),
  },
  "uk-emergency-tax": {
    name: "UK Emergency Tax Calculator",
    importFn: () => import("@/components/calculators/UkEmergencyTaxCalculator"),
  },
  "uk-mortgage-overpayment": {
    name: "UK Mortgage Overpayment Calculator",
    importFn: () => import("@/components/calculators/UkMortgageOverpaymentCalculator"),
  },
  "uk-childcare-voucher-comparison": {
    name: "UK Childcare Voucher Comparison Calculator",
    importFn: () => import("@/components/calculators/UkChildcareVoucherComparison"),
  },
  "uk-cost-of-living": {
    name: "UK Cost of Living Calculator",
    importFn: () => import("@/components/calculators/UkCostOfLivingCalculator"),
  },
  "uk-free-trial-tracker": {
    name: "UK Free Trial Tracker",
    importFn: () => import("@/components/calculators/UkFreeTrialTracker"),
  },
  "uk-savings-account-comparison": {
    name: "UK Savings Account Comparison Calculator",
    importFn: () => import("@/components/calculators/UkSavingsAccountComparison"),
  },
  "uk-shared-parental-leave": {
    name: "UK Shared Parental Leave Calculator",
    importFn: () => import("@/components/calculators/UkSharedParentalLeaveCalculator"),
  },
  "uk-pension-withdrawal": {
    name: "UK Pension Withdrawal Calculator",
    importFn: () => import("@/components/calculators/UkPensionWithdrawalCalculator"),
  },
  "uk-visa-salary": {
    name: "UK Visa Salary Calculator",
    importFn: () => import("@/components/calculators/UkVisaSalaryCalculator"),
  },
  "uk-wedding-budget": {
    name: "UK Wedding Budget Calculator",
    importFn: () => import("@/components/calculators/UkWeddingBudgetCalculator"),
  },
  "uk-airbnb": {
    name: "UK Airbnb Calculator",
    importFn: () => import("@/components/calculators/UkAirbnbCalculator"),
  },
  "uk-council-tax": {
    name: "UK Council Tax Calculator",
    importFn: () => import("@/components/calculators/UkCouncilTaxCalculator"),
  },
  "uk-debt-payoff-priority": {
    name: "UK Debt Payoff Priority Calculator",
    importFn: () => import("@/components/calculators/UkDebtPayoffPriorityCalculator"),
  },
  "uk-landlord-profit": {
    name: "UK Landlord Profit Calculator",
    importFn: () => import("@/components/calculators/UkLandlordProfitCalculator"),
  },
  "uk-maternity-pay": {
    name: "UK Maternity Pay Calculator",
    importFn: () => import("@/components/calculators/UkMaternityPayCalculator"),
  },
  "uk-remittance": {
    name: "UK Remittance Calculator",
    importFn: () => import("@/components/calculators/UkRemittanceCalculator"),
  },
  "uk-subscription": {
    name: "UK Subscription Calculator",
    importFn: () => import("@/components/calculators/UkSubscriptionCalculator"),
  },
  "uk-tax-code-checker": {
    name: "UK Tax Code Checker",
    importFn: () => import("@/components/calculators/UkTaxCodeChecker"),
  },
  "uk-universal-credit": {
    name: "UK Universal Credit Calculator",
    importFn: () => import("@/components/calculators/UkUniversalCreditCalculator"),
  },
};

export type CalculatorSlug = keyof typeof CALCULATOR_MAP;

export function getCalculatorBySlug(slug: string): CalculatorEntry | null {
  const knownSlugs = Object.keys(CALCULATOR_MAP) as CalculatorSlug[];
  if (!knownSlugs.includes(slug as CalculatorSlug)) {
    return null;
  }
  return CALCULATOR_MAP[slug as CalculatorSlug] ?? null;
}
