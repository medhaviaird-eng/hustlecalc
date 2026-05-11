import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  formatNumber,
  formatCompact,
  formatPercent,
  formatYears,
  parseFormattedNumber,
  formatInputCurrency,
} from '@/lib/numberFormat';

// =============================================================================
// formatCurrency tests
// =============================================================================

describe('formatCurrency', () => {
  it('formats integer amounts', () => {
    expect(formatCurrency(1234)).toBe('$1,234');
  });

  it('formats large amounts with commas', () => {
    expect(formatCurrency(1234567)).toBe('$1,234,567');
  });

  it('formats with custom decimal places', () => {
    expect(formatCurrency(1234.567, 2)).toBe('$1,234.57');
  });

  it('formats zero correctly', () => {
    expect(formatCurrency(0)).toBe('$0');
  });

  it('formats negative amounts', () => {
    expect(formatCurrency(-500)).toBe('-$500');
  });

  it('rounds to specified decimal places', () => {
    expect(formatCurrency(1234.999, 0)).toBe('$1,235');
    expect(formatCurrency(1234.5, 0)).toBe('$1,235');
    expect(formatCurrency(1234.4, 0)).toBe('$1,234');
  });

  it('handles very small amounts', () => {
    expect(formatCurrency(0.01)).toBe('$0');
    expect(formatCurrency(0.01, 2)).toBe('$0.01');
  });
});

// =============================================================================
// formatNumber tests
// =============================================================================

describe('formatNumber', () => {
  it('formats integers with commas', () => {
    expect(formatNumber(1234567)).toBe('1,234,567');
  });

  it('formats with custom decimal places', () => {
    expect(formatNumber(1234.567, 2)).toBe('1,234.57');
  });

  it('formats zero', () => {
    expect(formatNumber(0)).toBe('0');
  });

  it('formats negative numbers', () => {
    expect(formatNumber(-1234)).toBe('-1,234');
  });

  it('rounds correctly', () => {
    expect(formatNumber(1234.999, 0)).toBe('1,235');
  });

  it('handles decimal-only numbers', () => {
    expect(formatNumber(0.5)).toBe('1'); // rounded to 0 decimals
    expect(formatNumber(0.5, 1)).toBe('0.5');
  });
});

// =============================================================================
// formatCompact tests
// =============================================================================

describe('formatCompact', () => {
  it('formats thousands as K', () => {
    expect(formatCompact(1000)).toBe('1K');
    expect(formatCompact(1500)).toBe('1.5K');
    expect(formatCompact(999999)).toBe('1M'); // crosses into millions
  });

  it('formats millions as M', () => {
    expect(formatCompact(1000000)).toBe('1M');
    expect(formatCompact(1500000)).toBe('1.5M');
  });

  it('formats billions as B', () => {
    expect(formatCompact(1000000000)).toBe('1B');
  });

  it('formats small numbers as-is', () => {
    expect(formatCompact(500)).toBe('500');
    expect(formatCompact(999)).toBe('999');
  });

  it('formats zero', () => {
    expect(formatCompact(0)).toBe('0');
  });

  it('formats negative numbers', () => {
    expect(formatCompact(-1000)).toBe('-1K');
  });

  it('rounds to 1 decimal place', () => {
    expect(formatCompact(1550)).toBe('1.6K');
    expect(formatCompact(1234567)).toBe('1.2M');
  });
});

// =============================================================================
// formatPercent tests
// =============================================================================

describe('formatPercent', () => {
  it('formats decimal as percentage', () => {
    expect(formatPercent(0.2)).toBe('20.0%');
  });

  it('formats whole number as percentage', () => {
    expect(formatPercent(50)).toBe('5,000.0%');
  });

  it('formats with custom decimal places', () => {
    expect(formatPercent(0.12345, 2)).toBe('12.35%');
  });

  it('formats zero', () => {
    expect(formatPercent(0)).toBe('0.0%');
  });

  it('formats negative percentages', () => {
    expect(formatPercent(-0.15)).toBe('-15.0%');
  });

  it('formats 100% correctly', () => {
    expect(formatPercent(1)).toBe('100.0%');
  });

  it('formats small percentages', () => {
    expect(formatPercent(0.01, 1)).toBe('1.0%');
    expect(formatPercent(0.001, 2)).toBe('0.10%');
  });
});

// =============================================================================
// formatYears tests
// =============================================================================

describe('formatYears', () => {
  it('formats single year', () => {
    expect(formatYears(1)).toBe('1 year');
  });

  it('formats multiple years', () => {
    expect(formatYears(5)).toBe('5.0 years');
    expect(formatYears(10)).toBe('10.0 years');
  });

  it('formats less than 1 year in months', () => {
    expect(formatYears(0.5)).toBe('6 months');
    expect(formatYears(0.25)).toBe('3 months');
    expect(formatYears(0.08333)).toBe('1 month');
  });

  it('formats 0 years', () => {
    expect(formatYears(0)).toBe('0 months');
  });

  it('formats fractional years correctly', () => {
    // 0.333 years = 4 months
    expect(formatYears(1 / 3)).toBe('4 months');
  });

  it('rounds months correctly', () => {
    expect(formatYears(0.549)).toBe('7 months');
  });

  it('uses "1 month" for single month', () => {
    expect(formatYears(1 / 12)).toBe('1 month');
    expect(formatYears(0.0834)).toBe('1 month');
  });
});

// =============================================================================
// parseFormattedNumber tests
// =============================================================================

describe('parseFormattedNumber', () => {
  it('parses simple numbers', () => {
    expect(parseFormattedNumber('123')).toBe(123);
  });

  it('parses decimal numbers', () => {
    expect(parseFormattedNumber('123.45')).toBe(123.45);
  });

  it('strips commas', () => {
    expect(parseFormattedNumber('1,234')).toBe(1234);
    expect(parseFormattedNumber('1,234,567')).toBe(1234567);
  });

  it('strips dollar signs', () => {
    expect(parseFormattedNumber('$100')).toBe(100);
    expect(parseFormattedNumber('$1,234.56')).toBe(1234.56);
  });

  it('strips percent signs', () => {
    expect(parseFormattedNumber('50%')).toBe(50);
    expect(parseFormattedNumber('12.5%')).toBe(12.5);
  });

  it('strips whitespace', () => {
    expect(parseFormattedNumber('  123  ')).toBe(123);
  });

  it('strips all combined', () => {
    expect(parseFormattedNumber('$1,234.56')).toBe(1234.56);
    expect(parseFormattedNumber('50.5%')).toBe(50.5);
  });

  it('returns 0 for non-numeric strings', () => {
    expect(parseFormattedNumber('hello')).toBe(0);
    expect(parseFormattedNumber('')).toBe(0);
  });

  it('parses negative numbers', () => {
    expect(parseFormattedNumber('-100')).toBe(-100);
    expect(parseFormattedNumber('-$1,234')).toBe(-1234);
  });

  it('handles leading zeros', () => {
    expect(parseFormattedNumber('007')).toBe(7);
  });

  it('handles scientific notation', () => {
    expect(parseFormattedNumber('1e6')).toBe(1000000);
  });
});

// =============================================================================
// formatInputCurrency tests
// =============================================================================

describe('formatInputCurrency', () => {
  it('adds thousand separators', () => {
    expect(formatInputCurrency('1000')).toBe('1,000');
    expect(formatInputCurrency('1000000')).toBe('1,000,000');
  });

  it('handles decimal input', () => {
    expect(formatInputCurrency('1234.56')).toBe('1,234.56');
  });

  it('strips non-numeric characters and adds separators', () => {
    // formatInputCurrency strips all non-digits then formats
    expect(formatInputCurrency('$1,234.56')).toBe('1,234.56');
    expect(formatInputCurrency('abc123def456')).toBe('123,456');
  });

  it('handles multiple decimal points', () => {
    // Keeps only first decimal point; parseInt stops at second decimal
    expect(formatInputCurrency('12.34.56')).toBe('12.34');
  });

  it('handles empty string', () => {
    expect(formatInputCurrency('')).toBe('');
  });

  it('handles single digit', () => {
    expect(formatInputCurrency('5')).toBe('5');
  });

  it('handles leading zeros', () => {
    // Leading zeros stripped by parseInt
    expect(formatInputCurrency('007')).toBe('7');
  });

  it('handles decimal only', () => {
    expect(formatInputCurrency('.5')).toBe('0.5');
    expect(formatInputCurrency('5.')).toBe('5.');
  });

  it('handles large numbers with decimal', () => {
    expect(formatInputCurrency('1234567.89')).toBe('1,234,567.89');
  });
});

// =============================================================================
// Edge cases and integration
// =============================================================================

describe('numberFormat edge cases', () => {
  it('handles very large numbers', () => {
    expect(formatCurrency(1e12)).toBe('$1,000,000,000,000');
    expect(formatCompact(1e12)).toBe('1T');
  });

  it('handles very small positive numbers', () => {
    expect(formatCurrency(0.000001, 6)).toBe('$0.000001');
    expect(formatPercent(0.00001, 3)).toBe('0.001%');
  });

  it('handles zero consistently', () => {
    expect(formatCurrency(0)).toBe('$0');
    expect(formatNumber(0)).toBe('0');
    expect(formatPercent(0)).toBe('0.0%');
    expect(formatYears(0)).toBe('0 months');
  });

  it('parseFormattedNumber round-trips with formatCurrency', () => {
    const original = 1234.56;
    const formatted = formatCurrency(original, 2);
    const parsed = parseFormattedNumber(formatted);
    expect(parsed).toBe(original);
  });

  it('parseFormattedNumber handles formatted currency strings', () => {
    expect(parseFormattedNumber('$1,234,567.89')).toBeCloseTo(1234567.89);
  });

  it('negative numbers are handled correctly', () => {
    expect(formatCurrency(-1234)).toBe('-$1,234');
    expect(formatNumber(-999.99, 2)).toBe('-999.99');
    expect(parseFormattedNumber('-$500')).toBe(-500);
  });

  it('NaN returns safe value', () => {
    expect(parseFormattedNumber('NaN')).toBe(0);
  });
});