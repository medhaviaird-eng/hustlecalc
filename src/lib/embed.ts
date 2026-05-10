import { RealHourlyRateCalculator } from "@/components/calculators/RealHourlyRateCalculator";
import { FireCalculator } from "@/components/calculators/FireCalculator";
import { CoastFireCalculator } from "@/components/calculators/CoastFireCalculator";
import { FatFireCalculator } from "@/components/calculators/FatFireCalculator";
import { BaristaFireCalculator } from "@/components/calculators/BaristaFireCalculator";
import { SideHustleProfitCalculator } from "@/components/calculators/SideHustleProfitCalculator";
import { SalaryHourlyConverter } from "@/components/calculators/SalaryHourlyConverter";
import { LifeEnergyCalculator } from "@/components/calculators/LifeEnergyCalculator";
import { PayRaiseImpactCalculator } from "@/components/calculators/PayRaiseImpactCalculator";
import { DebtSnowballAvalanche } from "@/components/calculators/DebtSnowballAvalanche";
import { LoanPrepaymentCalculator } from "@/components/calculators/LoanPrepaymentCalculator";
import { PslfCalculator } from "@/components/calculators/PslfCalculator";
import { RefinanceBreakevenCalculator } from "@/components/calculators/RefinanceBreakevenCalculator";
import { Match401kCalculator } from "@/components/calculators/Match401kCalculator";
import { NetWorthBenchmark } from "@/components/calculators/NetWorthBenchmark";
import { InvestmentRiskProfiler } from "@/components/calculators/InvestmentRiskProfiler";
import { HowLongWillMoneyLast } from "@/components/calculators/HowLongWillMoneyLast";
import { WindfallImpactCalculator } from "@/components/calculators/WindfallImpactCalculator";
import { UkTakeHomePayCalculator } from "@/components/calculators/UkTakeHomePayCalculator";
import { UkIncomeTaxCalculator } from "@/components/calculators/UkIncomeTaxCalculator";
import { UkNationalInsuranceCalculator } from "@/components/calculators/UkNationalInsuranceCalculator";
import { UkOvertimeCalculator } from "@/components/calculators/UkOvertimeCalculator";
import { UkPayRiseCalculator } from "@/components/calculators/UkPayRiseCalculator";
import { UkSalaryHourlyCalculator } from "@/components/calculators/UkSalaryHourlyCalculator";
import { UkStudentLoanCalculator } from "@/components/calculators/UkStudentLoanCalculator";
import { UkSelfEmployedTaxCalculator } from "@/components/calculators/UkSelfEmployedTaxCalculator";
import { UkBudgetCalculator } from "@/components/calculators/UkBudgetCalculator";
import { UkSavingsInterestTaxCalculator } from "@/components/calculators/UkSavingsInterestTaxCalculator";
import { UkChildcareCostCalculator } from "@/components/calculators/UkChildcareCostCalculator";
import { UkEmergencyFundCalculator } from "@/components/calculators/UkEmergencyFundCalculator";
import { UkPensionSacrificeCalculator } from "@/components/calculators/UkPensionSacrificeCalculator";
import { UkCapitalGainsCalculator } from "@/components/calculators/UkCapitalGainsCalculator";
import { UkCapitalGainsLossCarryforwardCalculator } from "@/components/calculators/UkCapitalGainsLossCarryforwardCalculator";
import { UkDebtPayoffCalculator } from "@/components/calculators/UkDebtPayoffCalculator";
import { UkEnergyBillsCalculator } from "@/components/calculators/UkEnergyBillsCalculator";
import { UkStatePensionAgeCalculator } from "@/components/calculators/UkStatePensionAgeCalculator";
import { UkStatePensionForecastCalculator } from "@/components/calculators/UkStatePensionForecastCalculator";
import { UkVatCalculator } from "@/components/calculators/UkVatCalculator";
import { UkStampDutyCalculator } from "@/components/calculators/UkStampDutyCalculator";

export const CALCULATOR_MAP = {
  "real-hourly-rate": {
    name: "Real Hourly Rate Calculator",
    Component: RealHourlyRateCalculator,
  },
  "fire-calculator": {
    name: "FIRE Calculator",
    Component: FireCalculator,
  },
  "coast-fire": {
    name: "Coast FIRE Calculator",
    Component: CoastFireCalculator,
  },
  "fat-fire": {
    name: "Fat FIRE Calculator",
    Component: FatFireCalculator,
  },
  "barista-fire": {
    name: "Barista FIRE Calculator",
    Component: BaristaFireCalculator,
  },
  "side-hustle-profit": {
    name: "Side Hustle Profit Calculator",
    Component: SideHustleProfitCalculator,
  },
  "salary-hourly-converter": {
    name: "Salary → Hourly Converter",
    Component: SalaryHourlyConverter,
  },
  "life-energy": {
    name: "Life Energy Calculator",
    Component: LifeEnergyCalculator,
  },
  "pay-raise-impact": {
    name: "Pay Raise Impact Calculator",
    Component: PayRaiseImpactCalculator,
  },
  "debt-snowball-avalanche": {
    name: "Debt Snowball vs Avalanche Calculator",
    Component: DebtSnowballAvalanche,
  },
  "loan-prepayment": {
    name: "Loan Prepayment Calculator",
    Component: LoanPrepaymentCalculator,
  },
  "pslf-calculator": {
    name: "PSLF Calculator",
    Component: PslfCalculator,
  },
  "refinance-breakeven": {
    name: "Refinance Breakeven Calculator",
    Component: RefinanceBreakevenCalculator,
  },
  "401k-match-maximizer": {
    name: "401(k) Match Maximizer",
    Component: Match401kCalculator,
  },
  "net-worth-benchmark": {
    name: "Net Worth Benchmark Calculator",
    Component: NetWorthBenchmark,
  },
  "investment-risk-profiler": {
    name: "Investment Risk Profiler",
    Component: InvestmentRiskProfiler,
  },
  "how-long-will-money-last": {
    name: "How Long Will Money Last Calculator",
    Component: HowLongWillMoneyLast,
  },
  "windfall-impact": {
    name: "Windfall Impact Calculator",
    Component: WindfallImpactCalculator,
  },
  // UK Calculators
  "uk-take-home-pay": {
    name: "UK Take-Home Pay Calculator",
    Component: UkTakeHomePayCalculator,
  },
  "uk-income-tax": {
    name: "UK Income Tax Calculator",
    Component: UkIncomeTaxCalculator,
  },
  "uk-national-insurance": {
    name: "UK National Insurance Calculator",
    Component: UkNationalInsuranceCalculator,
  },
  "uk-overtime": {
    name: "UK Overtime Calculator",
    Component: UkOvertimeCalculator,
  },
  "uk-pay-rise": {
    name: "UK Pay Rise Calculator",
    Component: UkPayRiseCalculator,
  },
  "uk-salary-hourly": {
    name: "UK Salary to Hourly Calculator",
    Component: UkSalaryHourlyCalculator,
  },
  "uk-student-loan": {
    name: "UK Student Loan Calculator",
    Component: UkStudentLoanCalculator,
  },
  "uk-self-employed-tax": {
    name: "UK Self-Employed Tax Calculator",
    Component: UkSelfEmployedTaxCalculator,
  },
  "uk-budget": {
    name: "UK Budget Calculator",
    Component: UkBudgetCalculator,
  },
  "uk-savings-interest-tax": {
    name: "UK Savings Interest Tax Calculator",
    Component: UkSavingsInterestTaxCalculator,
  },
  "uk-childcare-cost": {
    name: "UK Childcare Cost Calculator",
    Component: UkChildcareCostCalculator,
  },
  "uk-emergency-fund": {
    name: "UK Emergency Fund Calculator",
    Component: UkEmergencyFundCalculator,
  },
  "uk-pension-salary-sacrifice": {
    name: "UK Pension Salary Sacrifice Calculator",
    Component: UkPensionSacrificeCalculator,
  },
  "uk-capital-gains": {
    name: "UK Capital Gains Calculator",
    Component: UkCapitalGainsCalculator,
  },
  "uk-capital-gains-loss-carryforward": {
    name: "UK Capital Gains Loss Carryforward Calculator",
    Component: UkCapitalGainsLossCarryforwardCalculator,
  },
  "uk-debt-payoff": {
    name: "UK Debt Payoff Calculator",
    Component: UkDebtPayoffCalculator,
  },
  "uk-energy-bills": {
    name: "UK Energy Bills Calculator",
    Component: UkEnergyBillsCalculator,
  },
  "uk-state-pension-age": {
    name: "UK State Pension Age Calculator",
    Component: UkStatePensionAgeCalculator,
  },
  "uk-state-pension-forecast": {
    name: "UK State Pension Forecast Calculator",
    Component: UkStatePensionForecastCalculator,
  },
  "uk-vat": {
    name: "UK VAT Calculator",
    Component: UkVatCalculator,
  },
  "uk-stamp-duty": {
    name: "UK Stamp Duty Calculator",
    Component: UkStampDutyCalculator,
  },
} as const;

export type CalculatorSlug = keyof typeof CALCULATOR_MAP;

export function getCalculatorBySlug(slug: string) {
  // Strict whitelist validation: only allow known calculator slugs
  const knownSlugs = Object.keys(CALCULATOR_MAP) as CalculatorSlug[];
  if (!knownSlugs.includes(slug as CalculatorSlug)) {
    return null;
  }
  return CALCULATOR_MAP[slug as CalculatorSlug] ?? null;
}