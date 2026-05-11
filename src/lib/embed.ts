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
};

export type CalculatorSlug = keyof typeof CALCULATOR_MAP;

export function getCalculatorBySlug(slug: string): CalculatorEntry | null {
  const knownSlugs = Object.keys(CALCULATOR_MAP) as CalculatorSlug[];
  if (!knownSlugs.includes(slug as CalculatorSlug)) {
    return null;
  }
  return CALCULATOR_MAP[slug as CalculatorSlug] ?? null;
}
