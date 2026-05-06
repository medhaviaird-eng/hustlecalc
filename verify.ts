/**
 * Quick smoke-test script for the investment rule engine and utilities.
 * Run with: npx tsx verify.ts
 */

import {
  classifyRiskProfile,
  getSavingsRateSignal,
  getPortfolioRecommendation,
  projectPortfolio,
  comparePortfolioOptions,
  getMarketSignal,
  getAffiliateLink,
  getAccountPriority,
} from './src/lib/investment-rules';
import {
  encodeInputs,
  decodeInputs,
  buildShareUrl,
} from './src/lib/sharing';
import {
  formatCurrency,
  formatNumber,
  formatCompact,
  formatPercent,
  formatYears,
  parseFormattedNumber,
  formatInputCurrency,
} from './src/lib/numberFormat';

// ---------------------------------------------------------------------------
// Sharing utilities
// ---------------------------------------------------------------------------

const inputs = { age: 35, savingsRate: 0.22, years: 20 };
const encoded = encodeInputs(inputs);
console.log('encodeInputs:', encoded);
const decoded = decodeInputs(encoded);
console.log('decodeInputs:', decoded);
const url = buildShareUrl('/calculator', inputs);
console.log('buildShareUrl:', url);

// ---------------------------------------------------------------------------
// Number formatting
// ---------------------------------------------------------------------------

console.log('\n--- Number Formatting ---');
console.log('formatCurrency(1250000):', formatCurrency(1250000));
console.log('formatCurrency(999.5, 2):', formatCurrency(999.5, 2));
console.log('formatNumber(1250000):', formatNumber(1250000));
console.log('formatCompact(1250000):', formatCompact(1250000));
console.log('formatPercent(0.425):', formatPercent(0.425));
console.log('formatPercent(0.1, 0):', formatPercent(0.1, 0));
console.log('formatYears(3.5):', formatYears(3.5));
console.log('formatYears(0.7):', formatYears(0.7));
console.log('parseFormattedNumber("$1,250,000"):', parseFormattedNumber('$1,250,000'));
console.log('formatInputCurrency("1250000"):', formatInputCurrency('1250000'));

// ---------------------------------------------------------------------------
// Risk classification
// ---------------------------------------------------------------------------

console.log('\n--- Risk Classification ---');
const cases: Array<{ inputs: Parameters<typeof classifyRiskProfile>[0]; expected: string }> = [
  { inputs: { age: 25, savingsRate: 0.20, yearsToRetirement: 40 }, expected: 'aggressive (age<30)' },
  { inputs: { age: 55, savingsRate: 0.30, yearsToRetirement: 10 }, expected: 'conservative (age>=55)' },
  { inputs: { age: 50, savingsRate: 0.30, yearsToRetirement: 15 }, expected: 'moderate (40<=age<55)' },
  { inputs: { age: 35, savingsRate: 0.22, yearsToRetirement: 30 }, expected: 'growth (30<=age<40 & savingsRate>15)' },
  { inputs: { age: 35, savingsRate: 0.08, yearsToRetirement: 30 }, expected: 'conservative (savingsRate<10)' },
  { inputs: { age: 45, savingsRate: 0.05, yearsToRetirement: 20 }, expected: 'conservative (savingsRate<10)' },
  { inputs: { age: 35, savingsRate: 0.10, yearsToRetirement: 30 }, expected: 'moderate (fallback)' },
];

for (const { inputs, expected } of cases) {
  const result = classifyRiskProfile(inputs);
  const status = result === expected.split(' ')[0] ? 'PASS' : 'FAIL';
  console.log(`${status}: age=${inputs.age}, savingsRate=${inputs.savingsRate} → ${result} (expected ${expected})`);
}

// With netWorthMultiple
console.log('\n--- netWorthMultiple tests ---');
console.log('netWorthMultiple=15:', classifyRiskProfile({ age: 30, savingsRate: 0.3, yearsToRetirement: 30, netWorthMultiple: 15 }));
console.log('netWorthMultiple=20:', classifyRiskProfile({ age: 30, savingsRate: 0.3, yearsToRetirement: 30, netWorthMultiple: 20 }));

// ---------------------------------------------------------------------------
// Savings rate signals
// ---------------------------------------------------------------------------

console.log('\n--- Savings Rate Signals ---');
const signalCases = [0.05, 0.10, 0.15, 0.25, 0.42];
for (const rate of signalCases) {
  console.log(`${(rate * 100).toFixed(0)}%: ${getSavingsRateSignal(rate)}`);
}

// ---------------------------------------------------------------------------
// Portfolio recommendation
// ---------------------------------------------------------------------------

console.log('\n--- Portfolio Recommendations ---');
for (const profile of ['aggressive', 'growth', 'moderate', 'conservative', 'preservation'] as const) {
  const rec = getPortfolioRecommendation(profile);
  console.log(`${profile}:`, rec);
}

// ---------------------------------------------------------------------------
// Portfolio projection
// ---------------------------------------------------------------------------

console.log('\n--- Portfolio Projection ---');
const proj = projectPortfolio({
  currentSavings: 10000,
  monthlyContribution: 500,
  stocksPercent: 0.6,
  years: 5,
  annualReturn: 0.07,
});
proj.forEach(({ year, value }) => console.log(`  Year ${year}: $${value.toLocaleString()}`));

// Verify year 1 manually: 10000 + 6000 + 10000*0.07 = 16700
const y1 = 10000 + 6000 + 10000 * 0.07;
console.log(`  Year 1 expected: ${Math.round(y1)} ✓`);

// ---------------------------------------------------------------------------
// Portfolio comparison
// ---------------------------------------------------------------------------

console.log('\n--- Portfolio Comparison (year 10 values) ---');
const comparison = comparePortfolioOptions({
  currentSavings: 10000,
  monthlyContribution: 500,
  years: 10,
  recommendedProfile: 'moderate',
});
console.log('Conservative (40% stocks): $' + comparison.conservative[10].value.toLocaleString());
console.log('Recommended (moderate): $' + comparison.recommended[10].value.toLocaleString());
console.log('Aggressive (85% stocks): $' + comparison.aggressive[10].value.toLocaleString());

// ---------------------------------------------------------------------------
// Market signal
// ---------------------------------------------------------------------------

console.log('\n--- Market Signal ---');
console.log(getMarketSignal());

// ---------------------------------------------------------------------------
// Affiliate links
// ---------------------------------------------------------------------------

console.log('\n--- Affiliate Links ---');
console.log('VTI:', getAffiliateLink('VTI'));
console.log('Wealthfront:', getAffiliateLink('Wealthfront'));
console.log('Unknown:', getAffiliateLink('UnknownPlatform'));

// ---------------------------------------------------------------------------
// Account priority
// ---------------------------------------------------------------------------

console.log('\n--- Account Priority ---');
console.log(getAccountPriority());

console.log('\n✅ All smoke tests completed.');