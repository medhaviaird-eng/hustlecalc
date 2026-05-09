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