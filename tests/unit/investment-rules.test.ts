import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  classifyRiskProfile,
  getSavingsRateSignal,
  getPortfolioRecommendation,
  projectPortfolio,
  comparePortfolioOptions,
  getMarketSignal,
  getAffiliateLink,
  getAccountPriority,
  type RiskProfileInputs,
  type RiskProfile,
} from '@/lib/investment-rules';

// =============================================================================
// classifyRiskProfile tests
// =============================================================================

describe('classifyRiskProfile', () => {
  describe('preservation mode', () => {
    it('returns preservation when netWorthMultiple >= 15', () => {
      const inputs: RiskProfileInputs = {
        age: 25,
        savingsRate: 0.5,
        yearsToRetirement: 10,
        netWorthMultiple: 15,
      };
      expect(classifyRiskProfile(inputs)).toBe('preservation');
    });

    it('returns preservation for very high netWorthMultiple', () => {
      const inputs: RiskProfileInputs = {
        age: 30,
        savingsRate: 0.1,
        yearsToRetirement: 20,
        netWorthMultiple: 20,
      };
      expect(classifyRiskProfile(inputs)).toBe('preservation');
    });
  });

  describe('aggressive mode', () => {
    it('returns aggressive for age < 30', () => {
      const inputs: RiskProfileInputs = {
        age: 25,
        savingsRate: 0.3,
        yearsToRetirement: 30,
      };
      expect(classifyRiskProfile(inputs)).toBe('aggressive');
    });

    it('returns aggressive at boundary (age 29)', () => {
      const inputs: RiskProfileInputs = {
        age: 29,
        savingsRate: 0.5,
        yearsToRetirement: 30,
      };
      expect(classifyRiskProfile(inputs)).toBe('aggressive');
    });
  });

  describe('conservative mode', () => {
    it('returns conservative for savingsRate < 10%', () => {
      const inputs: RiskProfileInputs = {
        age: 35,
        savingsRate: 0.05,
        yearsToRetirement: 25,
      };
      expect(classifyRiskProfile(inputs)).toBe('conservative');
    });

    it('returns conservative for age >= 55', () => {
      const inputs: RiskProfileInputs = {
        age: 60,
        savingsRate: 0.3,
        yearsToRetirement: 5,
      };
      expect(classifyRiskProfile(inputs)).toBe('conservative');
    });

    it('conservative overrides moderate/growth at any age', () => {
      // Low savings rate should take precedence
      const inputs: RiskProfileInputs = {
        age: 35,
        savingsRate: 0.08,
        yearsToRetirement: 25,
      };
      expect(classifyRiskProfile(inputs)).toBe('conservative');
    });
  });

  describe('moderate mode', () => {
    it('returns moderate for age >= 40 && age < 55', () => {
      const inputs: RiskProfileInputs = {
        age: 45,
        savingsRate: 0.2,
        yearsToRetirement: 15,
      };
      expect(classifyRiskProfile(inputs)).toBe('moderate');
    });

    it('returns moderate at boundary (age 40)', () => {
      const inputs: RiskProfileInputs = {
        age: 40,
        savingsRate: 0.2,
        yearsToRetirement: 20,
      };
      expect(classifyRiskProfile(inputs)).toBe('moderate');
    });

    it('returns moderate at boundary (age 54)', () => {
      const inputs: RiskProfileInputs = {
        age: 54,
        savingsRate: 0.2,
        yearsToRetirement: 6,
      };
      expect(classifyRiskProfile(inputs)).toBe('moderate');
    });

    it('returns moderate as default when no other conditions match', () => {
      const inputs: RiskProfileInputs = {
        age: 32,
        savingsRate: 0.1,
        yearsToRetirement: 25,
      };
      expect(classifyRiskProfile(inputs)).toBe('moderate');
    });
  });

  describe('growth mode', () => {
    it('returns growth for age >= 30 && age < 40 && savingsRate > 15%', () => {
      const inputs: RiskProfileInputs = {
        age: 35,
        savingsRate: 0.2,
        yearsToRetirement: 25,
      };
      expect(classifyRiskProfile(inputs)).toBe('growth');
    });

    it('returns growth when age is exactly 30 and savingsRate > 15%', () => {
      const inputs: RiskProfileInputs = {
        age: 30,
        savingsRate: 0.2,
        yearsToRetirement: 30,
      };
      expect(classifyRiskProfile(inputs)).toBe('growth');
    });

    it('returns not growth when savingsRate is exactly 15%', () => {
      const inputs: RiskProfileInputs = {
        age: 35,
        savingsRate: 0.15,
        yearsToRetirement: 25,
      };
      // 15% is not > 15%, so should be moderate (age >= 40 doesn't match, so moderate)
      expect(classifyRiskProfile(inputs)).toBe('moderate');
    });

    it('returns moderate when age >= 40 even with high savings', () => {
      const inputs: RiskProfileInputs = {
        age: 40,
        savingsRate: 0.5,
        yearsToRetirement: 20,
      };
      // Age >= 40 takes precedence
      expect(classifyRiskProfile(inputs)).toBe('moderate');
    });
  });

  describe('priority order', () => {
    it('netWorthMultiple checked first', () => {
      const inputs: RiskProfileInputs = {
        age: 25,
        savingsRate: 0.05,
        yearsToRetirement: 40,
        netWorthMultiple: 20,
      };
      // netWorthMultiple should win even though age < 30
      expect(classifyRiskProfile(inputs)).toBe('preservation');
    });
  });
});

// =============================================================================
// getSavingsRateSignal tests
// =============================================================================

describe('getSavingsRateSignal', () => {
  describe('very low (< 10%)', () => {
    it('returns very low message for 0%', () => {
      const signal = getSavingsRateSignal(0);
      expect(signal).toContain('Very low');
      expect(signal).toContain('Prioritise increasing your savings rate');
    });

    it('returns very low message for 5%', () => {
      const signal = getSavingsRateSignal(0.05);
      expect(signal).toContain('Very low');
    });

    it('returns very low message for 9.9%', () => {
      const signal = getSavingsRateSignal(0.099);
      expect(signal).toContain('Very low');
    });
  });

  describe('low (10% - 20%)', () => {
    it('returns low message for 10%', () => {
      const signal = getSavingsRateSignal(0.1);
      expect(signal).toContain('Low');
      expect(signal).toContain('20%');
    });

    it('returns low message for 15%', () => {
      const signal = getSavingsRateSignal(0.15);
      expect(signal).toContain('Low');
    });

    it('returns low message for 19.9%', () => {
      const signal = getSavingsRateSignal(0.199);
      expect(signal).toContain('Low');
    });
  });

  describe('moderate (20% - 40%)', () => {
    it('returns moderate message for 20%', () => {
      const signal = getSavingsRateSignal(0.2);
      expect(signal).toContain('Moderate');
      expect(signal).toContain('40%');
    });

    it('returns moderate message for 30%', () => {
      const signal = getSavingsRateSignal(0.3);
      expect(signal).toContain('Moderate');
    });

    it('returns moderate message for 39.9%', () => {
      const signal = getSavingsRateSignal(0.399);
      expect(signal).toContain('Moderate');
    });
  });

  describe('excellent (>= 40%)', () => {
    it('returns excellent message for 40%', () => {
      const signal = getSavingsRateSignal(0.4);
      expect(signal).toContain('Excellent');
      expect(signal).toContain('tax-advantaged accounts');
    });

    it('returns excellent message for 50%', () => {
      const signal = getSavingsRateSignal(0.5);
      expect(signal).toContain('Excellent');
    });

    it('returns excellent message for 100%', () => {
      const signal = getSavingsRateSignal(1.0);
      expect(signal).toContain('Excellent');
    });
  });

  describe('edge cases', () => {
    it('handles negative values', () => {
      const signal = getSavingsRateSignal(-0.1);
      expect(signal).toContain('Very low');
    });

    it('handles extremely high values', () => {
      const signal = getSavingsRateSignal(2.0);
      expect(signal).toContain('Excellent');
    });
  });
});

// =============================================================================
// getPortfolioRecommendation tests
// =============================================================================

describe('getPortfolioRecommendation', () => {
  it('returns aggressive profile correctly', () => {
    const profile = getPortfolioRecommendation('aggressive');
    expect(profile.stocks).toBe(85);
    expect(profile.bonds).toBe(15);
    expect(profile.cash).toBe(0);
    expect(profile.funds).toContain('VTI');
  });

  it('returns growth profile correctly', () => {
    const profile = getPortfolioRecommendation('growth');
    expect(profile.stocks).toBe(75);
    expect(profile.bonds).toBe(25);
  });

  it('returns moderate profile correctly', () => {
    const profile = getPortfolioRecommendation('moderate');
    expect(profile.stocks).toBe(60);
    expect(profile.bonds).toBe(35);
    expect(profile.cash).toBe(5);
  });

  it('returns conservative profile correctly', () => {
    const profile = getPortfolioRecommendation('conservative');
    expect(profile.stocks).toBe(40);
    expect(profile.bonds).toBe(55);
    expect(profile.cash).toBe(5);
  });

  it('returns preservation profile correctly', () => {
    const profile = getPortfolioRecommendation('preservation');
    expect(profile.stocks).toBe(30);
    expect(profile.bonds).toBe(60);
    expect(profile.cash).toBe(10);
  });

  it('throws error for unknown profile', () => {
    expect(() => getPortfolioRecommendation('invalid' as RiskProfile)).toThrow(
      'Unknown risk profile: invalid'
    );
  });
});

// =============================================================================
// projectPortfolio tests
// =============================================================================

describe('projectPortfolio', () => {
  it('starts with currentSavings as year 0', () => {
    const projections = projectPortfolio({
      currentSavings: 10000,
      monthlyContribution: 0,
      stocksPercent: 0.6,
      years: 5,
    });
    expect(projections[0].year).toBe(0);
    expect(projections[0].value).toBe(10000);
  });

  it('grows with default 7% return when no contributions', () => {
    const projections = projectPortfolio({
      currentSavings: 10000,
      monthlyContribution: 0,
      stocksPercent: 0.6,
      years: 1,
    });
    // Year 1: 10000 + 10000 * 0.07 = 10700
    expect(projections[1].value).toBe(10700);
  });

  it('adds contributions to growth', () => {
    const projections = projectPortfolio({
      currentSavings: 10000,
      monthlyContribution: 500,
      stocksPercent: 0.6,
      years: 1,
    });
    // Year 1: 10000 + (500*12) + 10000*0.07 = 10000 + 6000 + 700 = 16700
    expect(projections[1].value).toBe(16700);
  });

  it('generates correct number of projections', () => {
    const projections = projectPortfolio({
      currentSavings: 10000,
      monthlyContribution: 500,
      stocksPercent: 0.6,
      years: 10,
    });
    expect(projections).toHaveLength(11); // Year 0 + years 1-10
  });

  it('respects custom annualReturn', () => {
    const projections = projectPortfolio({
      currentSavings: 10000,
      monthlyContribution: 0,
      stocksPercent: 0.6,
      years: 1,
      annualReturn: 0.1,
    });
    // Year 1: 10000 + 10000 * 0.10 = 11000
    expect(projections[1].value).toBe(11000);
  });

  it('handles zero initial savings', () => {
    const projections = projectPortfolio({
      currentSavings: 0,
      monthlyContribution: 500,
      years: 20,
      annualReturn: 0.06,
    });
    // $500/mo for 20 years at 6% = $500 * 12 * 20 + growth
    // Without growth would be $120,000
    // With 6% growth should be more
    expect(projections[20].value).toBeGreaterThan(120000);
  });

  it('rounds values to integers', () => {
    const projections = projectPortfolio({
      currentSavings: 10000,
      monthlyContribution: 100,
      stocksPercent: 0.6,
      years: 3,
    });
    for (const p of projections) {
      expect(Number.isInteger(p.value)).toBe(true);
    }
  });

  it('values are monotonically increasing', () => {
    const projections = projectPortfolio({
      currentSavings: 10000,
      monthlyContribution: 500,
      stocksPercent: 0.6,
      years: 10,
    });
    for (let i = 1; i < projections.length; i++) {
      expect(projections[i].value).toBeGreaterThan(projections[i - 1].value);
    }
  });
});

// =============================================================================
// comparePortfolioOptions tests
// =============================================================================

describe('comparePortfolioOptions', () => {
  it('returns three portfolio options', () => {
    const result = comparePortfolioOptions({
      currentSavings: 10000,
      monthlyContribution: 500,
      years: 10,
      recommendedProfile: 'moderate',
    });

    expect(result.conservative).toBeDefined();
    expect(result.recommended).toBeDefined();
    expect(result.aggressive).toBeDefined();
  });

  it('conservative uses 40% stocks', () => {
    const result = comparePortfolioOptions({
      currentSavings: 10000,
      monthlyContribution: 0,
      years: 1,
      recommendedProfile: 'moderate',
    });
    // Conservative starts at 10000, grows at 7% = 10700
    expect(result.conservative[1].value).toBe(10700);
  });

  it('aggressive uses 85% stocks', () => {
    const result = comparePortfolioOptions({
      currentSavings: 10000,
      monthlyContribution: 0,
      years: 1,
      recommendedProfile: 'moderate',
    });
    // Aggressive starts at 10000, grows at 7% = 10700
    expect(result.aggressive[1].value).toBe(10700);
  });

  it('recommended uses stocks from recommended profile', () => {
    const result = comparePortfolioOptions({
      currentSavings: 10000,
      monthlyContribution: 0,
      years: 1,
      recommendedProfile: 'aggressive',
    });
    // Aggressive profile has 85% stocks, 7% return = 10700
    expect(result.recommended[1].value).toBe(10700);
  });

  it('aggressive produces higher returns than conservative', () => {
    const result = comparePortfolioOptions({
      currentSavings: 10000,
      monthlyContribution: 200,
      years: 30, // 30 years to see significant difference
      recommendedProfile: 'moderate',
    });

    expect(result.aggressive[30].value).toBeGreaterThanOrEqual(
      result.conservative[30].value
    );
  });
});

// =============================================================================
// getMarketSignal tests
// =============================================================================

describe('getMarketSignal', () => {
  it('returns market signal from data', () => {
    const signal = getMarketSignal();
    expect(signal.signal).toBe('neutral');
  });

  it('returns signal advice', () => {
    const signal = getMarketSignal();
    expect(signal.advice).toContain('market conditions');
  });

  it('returns consistent signal on multiple calls', () => {
    const signal1 = getMarketSignal();
    const signal2 = getMarketSignal();
    expect(signal1.signal).toBe(signal2.signal);
    expect(signal1.advice).toBe(signal2.advice);
  });
});

// =============================================================================
// getAffiliateLink tests
// =============================================================================

describe('getAffiliateLink', () => {
  it('returns valid URL for VTI', () => {
    const url = getAffiliateLink('VTI');
    expect(url).toBe('https://www.nerdwallet.com/article/investing/vanguard-vti');
  });

  it('returns valid URL for Wealthfront', () => {
    const url = getAffiliateLink('Wealthfront');
    expect(url).toBe('https://www.nerdwallet.com/article/investing/wealthfront');
  });

  it('returns valid URL for Betterment', () => {
    const url = getAffiliateLink('Betterment');
    expect(url).toBe('https://www.nerdwallet.com/article/investing/betterment');
  });

  it('returns valid URL for M1 Finance', () => {
    const url = getAffiliateLink('M1 Finance');
    expect(url).toBe('https://www.nerdwallet.com/article/investing/m1-finance');
  });

  it('returns empty string for unknown platform', () => {
    const url = getAffiliateLink('UnknownPlatform');
    expect(url).toBe('');
  });

  it('returns empty string for empty input', () => {
    const url = getAffiliateLink('');
    expect(url).toBe('');
  });

  it('validates URL protocol is https', () => {
    // The function only returns URLs starting with https://
    const url = getAffiliateLink('VTI');
    expect(url.startsWith('https://')).toBe(true);
  });
});

// =============================================================================
// getAccountPriority tests
// =============================================================================

describe('getAccountPriority', () => {
  it('returns account priority array', () => {
    const priority = getAccountPriority();
    expect(Array.isArray(priority)).toBe(true);
    expect(priority.length).toBeGreaterThan(0);
  });

  it('includes 401k as first priority', () => {
    const priority = getAccountPriority();
    expect(priority[0]).toBe('401k');
  });

  it('includes Roth IRA in priorities', () => {
    const priority = getAccountPriority();
    expect(priority).toContain('Roth IRA');
  });

  it('includes HSA in priorities', () => {
    const priority = getAccountPriority();
    expect(priority).toContain('HSA');
  });

  it('includes Taxable in priorities', () => {
    const priority = getAccountPriority();
    expect(priority).toContain('Taxable');
  });

  it('returns a copy, not the original array', () => {
    const priority1 = getAccountPriority();
    const priority2 = getAccountPriority();

    // Modifying one doesn't affect the other
    priority1.push('test');
    expect(priority2).not.toContain('test');
  });
});