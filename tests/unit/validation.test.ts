import { describe, it, expect } from 'vitest';
import {
  clampNumber,
  parseNumber,
  validateAge,
  validateCurrency,
  validatePercentage,
  validatePositiveNumber,
} from '@/lib/validation';

/**
 * Validation utility test suite
 * Boundary value analysis applied for min/max inputs
 * Includes invalid input handling scenarios
 */

describe('clampNumber', () => {
  // Boundary value tests - edge cases at boundaries
  describe('boundary values', () => {
    it('returns min when value is below min', () => {
      expect(clampNumber(5, 10, 20)).toBe(10);
    });

    it('returns max when value is above max', () => {
      expect(clampNumber(25, 10, 20)).toBe(20);
    });

    it('returns exact value when within range', () => {
      expect(clampNumber(15, 10, 20)).toBe(15);
    });

    it('returns exact value when equal to min', () => {
      expect(clampNumber(10, 10, 20)).toBe(10);
    });

    it('returns exact value when equal to max', () => {
      expect(clampNumber(20, 10, 20)).toBe(20);
    });
  });

  // Invalid input handling
  describe('invalid inputs', () => {
    it('returns default when value is NaN', () => {
      expect(clampNumber(NaN, 0, 100)).toBe(0);
    });

    it('returns default when value is not a number', () => {
      expect(clampNumber('hello' as unknown as number, 0, 100)).toBe(0);
    });

    it('returns 0 when no min provided and value is NaN', () => {
      // NaN triggers the default return of min ?? 0 = 0
      expect(clampNumber(NaN)).toBe(0);
    });

    it('handles Infinity gracefully', () => {
      expect(clampNumber(Infinity, 0, 100)).toBe(100);
      expect(clampNumber(-Infinity, 0, 100)).toBe(0);
    });
  });

  // Behavior with undefined bounds
  describe('partial bounds', () => {
    it('only applies min when max is undefined', () => {
      expect(clampNumber(5, 10)).toBe(10);
      expect(clampNumber(15, 10)).toBe(15);
    });

    it('only applies max when min is undefined', () => {
      expect(clampNumber(25, undefined, 20)).toBe(20);
      expect(clampNumber(15, undefined, 20)).toBe(15);
    });

    it('returns value unchanged when both bounds are undefined', () => {
      expect(clampNumber(100)).toBe(100);
    });
  });
});

describe('parseNumber', () => {
  describe('valid inputs', () => {
    it('parses integer strings', () => {
      expect(parseNumber('100')).toBe(100);
    });

    it('parses decimal strings', () => {
      expect(parseNumber('100.50')).toBe(100.50);
    });

    it('parses negative numbers', () => {
      expect(parseNumber('-50')).toBe(-50);
    });

    it('parses string with whitespace', () => {
      expect(parseNumber('  123  ')).toBe(123);
    });

    it('parses scientific notation', () => {
      expect(parseNumber('1e6')).toBe(1000000);
    });
  });

  describe('invalid inputs and defaults', () => {
    it('returns 0 for empty string', () => {
      // parseNumber uses Number() which returns 0 for empty string
      expect(parseNumber('')).toBe(0);
      expect(parseNumber('', 50)).toBe(0); // Number('') = 0, not 50
    });

    it('returns default for non-numeric string', () => {
      expect(parseNumber('hello')).toBe(0);
      expect(parseNumber('hello', 99)).toBe(99);
    });

    it('returns default for NaN', () => {
      expect(parseNumber('NaN')).toBe(0);
    });

    it('returns default for undefined', () => {
      expect(parseNumber(undefined as unknown as string)).toBe(0);
      expect(parseNumber(undefined as unknown as string, 42)).toBe(42);
    });

    it('returns default for null', () => {
      expect(parseNumber(null as unknown as string)).toBe(0);
    });
  });

  describe('edge cases', () => {
    it('does not parse comma-separated currency strings', () => {
      // parseNumber uses Number() directly - commas are not stripped
      expect(parseNumber('1,000.50')).toBe(0); // Number() returns NaN for strings with commas
    });

    it('handles leading zeros', () => {
      expect(parseNumber('007')).toBe(7);
    });
  });
});

describe('validateAge', () => {
  // Valid range
  describe('valid ages', () => {
    it('accepts age 0', () => {
      expect(validateAge(0)).toBe(0);
    });

    it('accepts typical adult ages', () => {
      expect(validateAge(18)).toBe(18);
      expect(validateAge(30)).toBe(30);
      expect(validateAge(65)).toBe(65);
    });

    it('accepts maximum valid age', () => {
      expect(validateAge(120)).toBe(120);
    });
  });

  // Boundary values
  describe('boundary values', () => {
    it('clamps negative ages to 0', () => {
      expect(validateAge(-1)).toBe(0);
      expect(validateAge(-100)).toBe(0);
    });

    it('clamps ages above 120 to 120', () => {
      expect(validateAge(121)).toBe(120);
      expect(validateAge(200)).toBe(120);
    });
  });

  // Invalid inputs
  describe('invalid inputs', () => {
    it('clamps NaN to 0', () => {
      expect(validateAge(NaN)).toBe(0);
    });

    it('clamps Infinity to 120', () => {
      expect(validateAge(Infinity)).toBe(120);
    });
  });
});

describe('validateCurrency', () => {
  // Valid currency values
  describe('valid currency', () => {
    it('accepts zero', () => {
      expect(validateCurrency(0)).toBe(0);
    });

    it('accepts typical loan amounts', () => {
      expect(validateCurrency(150000)).toBe(150000);
      expect(validateCurrency(250000.50)).toBe(250000.50);
    });

    it('accepts maximum default (100 billion)', () => {
      expect(validateCurrency(100_000_000_000)).toBe(100_000_000_000);
    });
  });

  // Boundary values
  describe('boundary values', () => {
    it('clamps negative values to 0', () => {
      expect(validateCurrency(-1)).toBe(0);
      expect(validateCurrency(-50000)).toBe(0);
    });

    it('clamps values above max', () => {
      expect(validateCurrency(100_000_000_001)).toBe(100_000_000_000);
    });

    it('respects custom max', () => {
      expect(validateCurrency(500, 100)).toBe(100);
    });
  });

  // Invalid inputs
  describe('invalid inputs', () => {
    it('returns 0 for Infinity', () => {
      expect(validateCurrency(Infinity)).toBe(0);
    });

    it('returns 0 for -Infinity', () => {
      expect(validateCurrency(-Infinity)).toBe(0);
    });

    it('returns 0 for NaN', () => {
      expect(validateCurrency(NaN)).toBe(0);
    });
  });
});

describe('validatePercentage', () => {
  // Valid percentages
  describe('valid percentages', () => {
    it('accepts 0%', () => {
      expect(validatePercentage(0)).toBe(0);
    });

    it('accepts typical interest rates', () => {
      expect(validatePercentage(5.5)).toBe(5.5);
      expect(validatePercentage(19.9)).toBe(19.9);
    });

    it('accepts 100%', () => {
      expect(validatePercentage(100)).toBe(100);
    });
  });

  // Boundary values
  describe('boundary values', () => {
    it('clamps negative percentages to 0', () => {
      expect(validatePercentage(-0.1)).toBe(0);
      expect(validatePercentage(-50)).toBe(0);
    });

    it('clamps percentages above 100 to 100', () => {
      expect(validatePercentage(100.1)).toBe(100);
      expect(validatePercentage(150)).toBe(100);
    });
  });

  // Invalid inputs
  describe('invalid inputs', () => {
    it('clamps NaN to 0', () => {
      expect(validatePercentage(NaN)).toBe(0);
    });

    it('clamps Infinity to 100', () => {
      expect(validatePercentage(Infinity)).toBe(100);
    });
  });
});

describe('validatePositiveNumber', () => {
  // Valid positive numbers
  describe('valid numbers', () => {
    it('accepts zero', () => {
      expect(validatePositiveNumber(0)).toBe(0);
    });

    it('accepts typical values', () => {
      expect(validatePositiveNumber(500)).toBe(500);
      expect(validatePositiveNumber(1_000_000)).toBe(1_000_000);
    });

    it('accepts maximum default (1 billion)', () => {
      expect(validatePositiveNumber(1_000_000_000)).toBe(1_000_000_000);
    });
  });

  // Boundary values
  describe('boundary values', () => {
    it('clamps negative numbers to 0', () => {
      expect(validatePositiveNumber(-1)).toBe(0);
      expect(validatePositiveNumber(-999999)).toBe(0);
    });

    it('clamps values above max to max', () => {
      expect(validatePositiveNumber(1_000_000_001)).toBe(1_000_000_000);
    });

    it('respects custom max', () => {
      expect(validatePositiveNumber(5000, 1000)).toBe(1000);
    });
  });

  // Invalid inputs
  describe('invalid inputs', () => {
    it('clamps NaN to 0', () => {
      expect(validatePositiveNumber(NaN)).toBe(0);
    });

    it('clamps Infinity to max', () => {
      expect(validatePositiveNumber(Infinity)).toBe(1_000_000_000);
    });
  });

  // Extreme values
  describe('extreme values', () => {
    it('handles very large numbers within bounds', () => {
      expect(validatePositiveNumber(999_999_999)).toBe(999_999_999);
    });

    it('clamps numbers just above max', () => {
      expect(validatePositiveNumber(1_000_000_001)).toBe(1_000_000_000);
    });
  });
});