/**
 * Investment Rule Engine.
 * Reads profile data and rules from investment-rules.json and applies
 * hardcoded classification logic.
 */

import investmentRulesData from '../data/investment-rules.json';

export type RiskProfile =
  | 'aggressive'
  | 'growth'
  | 'moderate'
  | 'conservative'
  | 'preservation';

export interface ProfileData {
  stocks: number;
  bonds: number;
  cash: number;
  funds: string[];
  rebalanceFrequency: string;
}

export interface RiskProfileInputs {
  age: number;
  savingsRate: number;
  yearsToRetirement: number;
  netWorthMultiple?: number;
}

export interface PortfolioProjection {
  year: number;
  value: number;
}

export interface PortfolioComparison {
  conservative: PortfolioProjection[];
  recommended: PortfolioProjection[];
  aggressive: PortfolioProjection[];
}

export interface MarketSignal {
  signal: string;
  advice: string;
}

// ---------------------------------------------------------------------------
// Risk classification
// ---------------------------------------------------------------------------

/**
 * Classifies a user into a risk profile based on age, savings rate,
 * years to retirement, and optional net worth multiple.
 *
 * Rules (in priority order):
 *   netWorthMultiple >= 15  → preservation
 *   age < 30                → aggressive
 *   savingsRate < 10        → conservative   (overrides moderate/growth)
 *   age >= 40 && age < 55   → moderate
 *   age >= 30 && age < 40 && savingsRate > 15 → growth
 *   age >= 55               → conservative
 *   else                    → moderate
 */
export function classifyRiskProfile(inputs: RiskProfileInputs): RiskProfile {
  const { age, savingsRate, netWorthMultiple } = inputs;

  if (netWorthMultiple !== undefined && netWorthMultiple >= 15) {
    return 'preservation';
  }
  if (age < 30) {
    return 'aggressive';
  }
  if (savingsRate < 0.10) {
    return 'conservative';
  }
  if (age >= 40 && age < 55) {
    return 'moderate';
  }
  if (age >= 30 && age < 40 && savingsRate > 0.15) {
    return 'growth';
  }
  if (age >= 55) {
    return 'conservative';
  }
  return 'moderate';
}

// ---------------------------------------------------------------------------
// Savings rate signal
// ---------------------------------------------------------------------------

/**
 * Returns advice string based on savings rate thresholds.
 *
 *   < 10%  → "Very low. Prioritise increasing your savings rate — even a 1% raise compounds significantly over time."
 *   < 20%  → "Low. Aim for at least 20% of income to accelerate wealth building."
 *   < 40%  → "Moderate. Keep pushing toward 40% for faster financial independence."
 *   >= 40% → "Excellent. You're on a strong path — consider maxing tax-advantaged accounts."
 */
export function getSavingsRateSignal(savingsRate: number): string {
  if (savingsRate < 0.1) {
    return (
      'Very low. Prioritise increasing your savings rate — ' +
      'even a 1% raise compounds significantly over time.'
    );
  }
  if (savingsRate < 0.2) {
    return (
      'Low. Aim for at least 20% of income to accelerate wealth building.'
    );
  }
  if (savingsRate < 0.4) {
    return (
      'Moderate. Keep pushing toward 40% for faster financial independence.'
    );
  }
  return (
    'Excellent. You\'re on a strong path — ' +
    'consider maxing tax-advantaged accounts.'
  );
}

// ---------------------------------------------------------------------------
// Portfolio recommendation
// ---------------------------------------------------------------------------

/**
 * Returns the full ProfileData for a given risk profile key.
 */
export function getPortfolioRecommendation(
  profile: RiskProfile
): ProfileData {
  const data = investmentRulesData.profiles[profile];
  if (!data) {
    throw new Error(`Unknown risk profile: ${profile}`);
  }
  return data as ProfileData;
}

// ---------------------------------------------------------------------------
// Portfolio projection
// ---------------------------------------------------------------------------

/**
 * Projects portfolio growth year-by-year.
 *
 * For each year:
 *   balance = balance + (yearlyContribution) + (balance * annualReturn)
 *
 * Year 0 value is the starting currentSavings.
 * Years 1..n are computed iteratively.
 */
export function projectPortfolio({
  currentSavings,
  monthlyContribution,
  stocksPercent,
  years,
  annualReturn = 0.07,
}: {
  currentSavings: number;
  monthlyContribution: number;
  stocksPercent: number;
  years: number;
  annualReturn?: number;
}): PortfolioProjection[] {
  // Adjust return based on stock allocation: higher stocks = higher potential return
  // Conservative (40% stocks) gets 5%, aggressive (85% stocks) gets 8%, linear scale in between
  const bondsPercent = 1 - stocksPercent;
  const stocksReturn = annualReturn + 0.03; // stocks return = base + 3%
  const bondsReturn = annualReturn - 0.02; // bonds return = base - 2%
  const effectiveReturn = stocksPercent * stocksReturn + bondsPercent * bondsReturn;

  const projections: PortfolioProjection[] = [];
  let balance = currentSavings;

  // Year 0 — starting point
  projections.push({ year: 0, value: balance });

  for (let y = 1; y <= years; y++) {
    const yearlyContribution = monthlyContribution * 12;
    balance = balance + yearlyContribution + balance * effectiveReturn;
    projections.push({ year: y, value: Math.round(balance) });
  }

  return projections;
}

// ---------------------------------------------------------------------------
// Portfolio comparison
// ---------------------------------------------------------------------------

/**
 * Compares three portfolio allocation strategies:
 *   conservative — 40% stocks (lower return)
 *   recommended  — stocks % from recommended profile (medium return)
 *   aggressive   — 85% stocks (higher return)
 *
 * Returns vary based on stock/bond allocation.
 */
export function comparePortfolioOptions({
  currentSavings,
  monthlyContribution,
  years,
  recommendedProfile,
}: {
  currentSavings: number;
  monthlyContribution: number;
  years: number;
  recommendedProfile: RiskProfile;
}): PortfolioComparison {
  const recommendedData = getPortfolioRecommendation(recommendedProfile);
  const recommendedStocks = recommendedData.stocks / 100;

  return {
    conservative: projectPortfolio({
      currentSavings,
      monthlyContribution,
      stocksPercent: 0.4,
      years,
      annualReturn: 0.07,
    }),
    recommended: projectPortfolio({
      currentSavings,
      monthlyContribution,
      stocksPercent: recommendedStocks,
      years,
      annualReturn: 0.07,
    }),
    aggressive: projectPortfolio({
      currentSavings,
      monthlyContribution,
      stocksPercent: 0.85,
      years,
      annualReturn: 0.07,
    }),
  };
}

// ---------------------------------------------------------------------------
// Market signal
// ---------------------------------------------------------------------------

/**
 * Returns the current market signal and advice from the rules JSON.
 */
export function getMarketSignal(): MarketSignal {
  return {
    signal: investmentRulesData.marketSignal,
    advice: investmentRulesData.signalAdvice,
  };
}

// ---------------------------------------------------------------------------
// Affiliate links
// ---------------------------------------------------------------------------

// Platform type with const assertion for exhaustive checking
const AFFILIATE_PLATFORMS = ['VTI', 'Wealthfront', 'Betterment', 'M1 Finance'] as const;
type AffiliatePlatform = typeof AFFILIATE_PLATFORMS[number];

/**
 * Returns the affiliate URL for a given platform key.
 * URL is validated to be a safe https:// link to prevent javascript: protocol attacks.
 */
export function getAffiliateLink(platform: string): string {
  const links = investmentRulesData.affiliateLinks as Readonly<Record<string, string>>;
  const url = links[platform] ?? '';
  // Validate URL is a safe https:// link to prevent javascript: protocol injection
  if (url && url.startsWith('https://')) {
    return url;
  }
  return '';
}

// ---------------------------------------------------------------------------
// Account priority
// ---------------------------------------------------------------------------

/**
 * Returns the recommended account priority order for tax-advantaged investing.
 */
export function getAccountPriority(): string[] {
  return [...investmentRulesData.accountPriority];
}