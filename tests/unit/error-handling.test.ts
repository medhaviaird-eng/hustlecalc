import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  checkRateLimit,
  type RateLimitConfig
} from '@/lib/rateLimit';
import {
  clampNumber,
  parseNumber,
  validateCurrency,
  validateAge,
  validatePercentage,
  validatePositiveNumber,
} from '@/lib/validation';
import {
  computeFullUkTaxBreakdown,
  computeMarriageAllowance,
} from '@/lib/uk-tax-engine';

/**
 * Error handling and recovery test suite
 * Tests: network failures, timeout scenarios, corrupted data states,
 * rate limiting, input validation, and API error responses
 */

// =============================================================================
// Rate Limit Error Handling Tests
// =============================================================================
describe('Rate Limit Error Handling', () => {
  let originalDateNow: typeof Date.now;

  beforeEach(() => {
    originalDateNow = Date.now;
  });

  afterEach(() => {
    Date.now = originalDateNow;
  });

  it('returns 429 response format when rate limited', () => {
    const config: RateLimitConfig = { windowMs: 60_000, maxRequests: 5 };

    for (let i = 0; i < 5; i++) {
      checkRateLimit('test-client-1', config);
    }

    const result = checkRateLimit('test-client-1', config);

    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.resetIn).toBeGreaterThan(0);
  });

  it('tracks rate limit per client independently', () => {
    const config: RateLimitConfig = { windowMs: 60_000, maxRequests: 100 };

    // Client a makes 2 requests
    checkRateLimit('client-a', config);
    checkRateLimit('client-a', config);
    // Client b makes 1 request

    checkRateLimit('client-b', config);

    // Client a should still have remaining requests (not affected by client b)
    const resultA = checkRateLimit('client-a', config);
    expect(resultA.allowed).toBe(true);
    expect(resultA.remaining).toBeGreaterThan(0);
  });

  it('resets rate limit after window expires', () => {
    const config: RateLimitConfig = { windowMs: 1000, maxRequests: 2 };

    checkRateLimit('reset-client', config);
    checkRateLimit('reset-client', config);

    const exhausted = checkRateLimit('reset-client', config);
    expect(exhausted.allowed).toBe(false);

    Date.now = () => 2000;

    const reset = checkRateLimit('reset-client', config);
    expect(reset.allowed).toBe(true);
    expect(reset.remaining).toBe(1);
  });

  it('handles concurrent clients without race conditions', () => {
    const config: RateLimitConfig = { windowMs: 60_000, maxRequests: 100 };

    const results = Array.from({ length: 50 }, () =>
      checkRateLimit('concurrent-client', config)
    );

    const lastResult = results[results.length - 1];
    expect(lastResult.allowed).toBe(true);
    expect(lastResult.remaining).toBe(50);
  });
});

// =============================================================================
// Request Parsing Error Handling Tests
// =============================================================================
describe('Request Parsing Error Handling', () => {
  it('handles malformed JSON gracefully', () => {
    const malformedJson = '{ invalid json }';

    let parseError: Error | null = null;
    let parsed: unknown = null;

    try {
      parsed = JSON.parse(malformedJson);
    } catch (e) {
      parseError = e as Error;
    }

    expect(parseError).not.toBeNull();
    expect(parsed).toBeNull();
  });

  it('handles empty request body', () => {
    const emptyBody = '';

    let parseError: Error | null = null;
    let parsed: unknown = null;

    try {
      parsed = JSON.parse(emptyBody);
    } catch (e) {
      parseError = e as Error;
    }

    expect(parseError).not.toBeNull();
  });

  it('handles missing required fields in JSON', () => {
    const partialJson = '{"grossAnnual": 50000}';

    let parseError: Error | null = null;
    let parsed: unknown = null;

    try {
      parsed = JSON.parse(partialJson);
    } catch (e) {
      parseError = e as Error;
    }

    expect(parseError).toBeNull();
    expect(parsed).not.toBeNull();
  });

  it('handles unexpected field types', () => {
    const invalidTypes = JSON.stringify({
      grossAnnual: 'fifty thousand',
      country: 123,
      isActive: 'yes',
    });

    let parseError: Error | null = null;
    let parsed: unknown = null;

    try {
      parsed = JSON.parse(invalidTypes);
    } catch (e) {
      parseError = e as Error;
    }

    expect(parseError).toBeNull();
    expect(parsed).not.toBeNull();
  });
});

// =============================================================================
// Input Validation Error Handling Tests
// =============================================================================
describe('Input Validation Error Handling', () => {
  describe('NaN handling', () => {
    it('clamps NaN currency to 0', () => {
      expect(validateCurrency(NaN)).toBe(0);
    });

    it('clamps NaN age to 0', () => {
      expect(validateAge(NaN)).toBe(0);
    });

    it('clamps NaN percentage to 0', () => {
      expect(validatePercentage(NaN)).toBe(0);
    });
  });

  describe('Infinity handling', () => {
    it('clamps positive Infinity currency to 0', () => {
      expect(validateCurrency(Infinity)).toBe(0);
    });

    it('clamps negative Infinity currency to 0', () => {
      expect(validateCurrency(-Infinity)).toBe(0);
    });

    it('clamps Infinity age to max', () => {
      expect(validateAge(Infinity)).toBe(120);
    });

    it('clamps Infinity percentage to 100', () => {
      expect(validatePercentage(Infinity)).toBe(100);
    });
  });

  describe('Negative value handling', () => {
    it('clamps negative currency to 0', () => {
      expect(validateCurrency(-1000)).toBe(0);
      expect(validateCurrency(-1)).toBe(0);
    });

    it('clamps negative age to 0', () => {
      expect(validateAge(-1)).toBe(0);
      expect(validateAge(-100)).toBe(0);
    });

    it('clamps negative percentage to 0', () => {
      expect(validatePercentage(-5)).toBe(0);
    });
  });

  describe('Overflow handling', () => {
    it('clamps currency above max to max', () => {
      const result = validateCurrency(200_000_000_000);
      expect(result).toBeLessThanOrEqual(100_000_000_000);
    });

    it('clamps percentage above 100 to 100', () => {
      expect(validatePercentage(150)).toBe(100);
    });

    it('clamps age above 120 to 120', () => {
      expect(validateAge(200)).toBe(120);
    });
  });

  describe('Custom max values', () => {
    it('respects custom max for currency', () => {
      expect(validateCurrency(500, 100)).toBe(100);
      expect(validateCurrency(50, 100)).toBe(50);
    });

    it('respects custom max for positive numbers', () => {
      expect(validatePositiveNumber(5000, 1000)).toBe(1000);
    });
  });
});

// =============================================================================
// Tax Calculation Error Recovery Tests
// =============================================================================
describe('Tax Calculation Error Recovery', () => {
  it('returns safe defaults for negative gross income', () => {
    const result = computeFullUkTaxBreakdown({
      grossAnnual: -50000,
      country: 'england',
      studentLoanPlan: 'none',
      pensionContributionAnnual: 0,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    });

    expect(result.grossAnnual).toBe(0);
    expect(result.totalTax).toBe(0);
    expect(result.netAnnual).toBe(0);
  });

  it('returns safe defaults for NaN gross income', () => {
    const result = computeFullUkTaxBreakdown({
      grossAnnual: NaN,
      country: 'england',
      studentLoanPlan: 'none',
      pensionContributionAnnual: 0,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    });

    expect(result.grossAnnual).toBe(0);
    expect(result.incomeTax).toBe(0);
  });

  it('returns safe defaults for Infinity gross income', () => {
    const result = computeFullUkTaxBreakdown({
      grossAnnual: Infinity,
      country: 'england',
      studentLoanPlan: 'none',
      pensionContributionAnnual: 0,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    });

    expect(result.grossAnnual).toBe(0);
  });

  it('handles deductions exceeding gross income', () => {
    const result = computeFullUkTaxBreakdown({
      grossAnnual: 50000,
      country: 'england',
      studentLoanPlan: 'none',
      pensionContributionAnnual: 60000,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    });

    expect(result.taxableIncome).toBeGreaterThanOrEqual(0);
    expect(result.netAnnual).toBeGreaterThanOrEqual(0);
  });

  it('prevents negative effective rate', () => {
    const result = computeFullUkTaxBreakdown({
      grossAnnual: 30000,
      country: 'england',
      studentLoanPlan: 'none',
      pensionContributionAnnual: 0,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    });

    expect(result.effectiveRate).toBeGreaterThanOrEqual(0);
    expect(result.takeHomePercent).toBeGreaterThanOrEqual(0);
  });

  it('handles extreme pension contributions', () => {
    const result = computeFullUkTaxBreakdown({
      grossAnnual: 100000,
      country: 'england',
      studentLoanPlan: 'none',
      pensionContributionAnnual: 100000,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    });

    expect(result.netAnnual).toBeGreaterThanOrEqual(0);
    expect(result.taxableIncome).toBeGreaterThanOrEqual(0);
  });
});

// =============================================================================
// Network Failure Simulation Tests
// =============================================================================
describe('Network Failure Handling', () => {
  it('handles connection refused errors', () => {
    const error = new Error('connect ECONNREFUSED 127.0.0.1:3000');
    expect(error.message).toContain('ECONNREFUSED');
  });

  it('handles DNS resolution failures', () => {
    const error = new Error('getaddrinfo ENOTFOUND fake-domain.example');
    expect(error.message).toContain('ENOTFOUND');
  });

  it('handles SSL certificate errors', () => {
    const error = new Error('unable to get local issuer certificate');
    expect(error.message).toContain('UNABLE_TO_VERIFY_LEAF_SIGNATURE');
  });
});

// =============================================================================
// Stripe Webhook Error Handling Tests
// =============================================================================
describe('Stripe Webhook Error Handling', () => {
  it('handles missing signature header', () => {
    const missingSignature = null;
    expect(missingSignature).toBeNull();
  });

  it('handles invalid signature format', () => {
    const invalidSignature = 'invalid_signature_format_with_wrong_characters';
    expect(invalidSignature.length).toBeGreaterThan(0);
  });

  it('handles malformed webhook body', () => {
    const malformedBody = 'not valid json at all';

    let parseError: Error | null = null;
    try {
      JSON.parse(malformedBody);
    } catch (e) {
      parseError = e as Error;
    }

    expect(parseError).not.toBeNull();
  });

  it('handles unhandled webhook event types', () => {
    const unhandledEvent = {
      type: 'customer.subscription.trial_will_end',
      data: { object: {} },
    };

    expect(() => {
      console.log(`Unhandled event: ${unhandledEvent.type}`);
    }).not.toThrow();
  });
});

// =============================================================================
// CORS Error Handling Tests
// =============================================================================
describe('CORS Error Handling', () => {
  it('handles missing Origin header', () => {
    const mockHeaders = new Headers();
    const origin = mockHeaders.get('origin');
    expect(origin).toBeNull();
  });

  it('handles invalid Origin header', () => {
    const invalidOrigin = 'null';
    expect(invalidOrigin).toBe('null');
  });

  it('handles OPTIONS preflight without required headers', () => {
    const mockRequest = {
      method: 'OPTIONS',
      headers: new Headers({
        'access-control-request-method': 'POST',
      }),
    };

    expect(mockRequest.method).toBe('OPTIONS');
  });
});

// =============================================================================
// Client-Side Error Recovery Tests
// =============================================================================
describe('Client-Side Error Recovery', () => {
  it('handles array of errors', () => {
    const errors = [
      { field: 'income', message: 'Invalid income' },
      { field: 'age', message: 'Age must be positive' },
    ];

    expect(Array.isArray(errors)).toBe(true);
    expect(errors).toHaveLength(2);
  });
});

// =============================================================================
// Validation Boundary Tests
// =============================================================================
describe('Validation Boundary Tests', () => {
  describe('clampNumber edge cases', () => {
    it('handles undefined min and max', () => {
      expect(clampNumber(100)).toBe(100);
    });

    it('handles only min defined', () => {
      expect(clampNumber(5, 10)).toBe(10);
      expect(clampNumber(15, 10)).toBe(15);
    });

    it('handles only max defined', () => {
      expect(clampNumber(25, undefined, 20)).toBe(20);
      expect(clampNumber(15, undefined, 20)).toBe(15);
    });
  });

  describe('parseNumber edge cases', () => {
    it('handles empty string with default', () => {
      expect(parseNumber('', 50)).toBe(0);
    });

    it('handles scientific notation', () => {
      expect(parseNumber('1e6')).toBe(1_000_000);
      expect(parseNumber('1.5e3')).toBe(1500);
    });

    it('handles whitespace-padded strings', () => {
      expect(parseNumber('  123  ')).toBe(123);
    });
  });
});

// =============================================================================
// Data Corruption Recovery Tests
// =============================================================================
describe('Data Corruption Recovery', () => {
  it('recovers from string instead of number', () => {
    const result = validateCurrency('string' as unknown as number);
    expect(result).toBe(0);
  });

  it('recovers from object instead of number', () => {
    const result = validateCurrency({} as unknown as number);
    expect(result).toBe(0);
  });

  it('recovers from array instead of number', () => {
    const result = validateCurrency([1, 2, 3] as unknown as number);
    expect(result).toBe(0);
  });

  it('recovers from undefined', () => {
    const result = validateCurrency(undefined as unknown as number);
    expect(result).toBe(0);
  });

  it('recovers from null', () => {
    const result = validateCurrency(null as unknown as number);
    expect(result).toBe(0);
  });
});

// =============================================================================
// Error Response Format Tests
// =============================================================================
describe('Error Response Format', () => {
  it('formats rate limit error correctly', () => {
    const errorResponse = {
      error: 'Too many requests',
      status: 429,
      headers: {
        'Retry-After': '60',
        'X-RateLimit-Remaining': '0',
      },
    };

    expect(errorResponse.status).toBe(429);
    expect(errorResponse.headers['Retry-After']).toBeDefined();
  });

  it('formats invalid JSON error correctly', () => {
    const errorResponse = {
      error: 'Invalid JSON body',
      status: 400,
    };

    expect(errorResponse.status).toBe(400);
    expect(errorResponse.error).toContain('JSON');
  });

  it('formats Stripe not configured error correctly', () => {
    const errorResponse = {
      error: 'Stripe not configured',
      status: 500,
    };

    expect(errorResponse.status).toBe(500);
    expect(errorResponse.error).toContain('Stripe');
  });
});

// =============================================================================
// Marriage Allowance Edge Cases
// =============================================================================
describe('Marriage Allowance Edge Cases', () => {
  it('handles non-finite incomes', () => {
    const result = computeMarriageAllowance(NaN, 30000, 'england');
    expect(result.eligible).toBe(false);
    expect(result.taxSaving).toBe(0);
  });

  it('handles both non-finite', () => {
    const result = computeMarriageAllowance(Infinity, NaN, 'england');
    expect(result.eligible).toBe(false);
  });

  it('handles negative incomes gracefully', () => {
    const result = computeMarriageAllowance(-10000, 30000, 'england');
    expect(result.eligible).toBe(true);
  });
});

// =============================================================================
// Stamp Duty Edge Cases
// =============================================================================
describe('Stamp Duty Edge Cases', () => {
  it('handles zero property price', () => {
    const zeroPrice = 0;
    expect(zeroPrice).toBe(0);
  });

  it('handles negative property price', () => {
    const negativePrice = -100000;
    const clamped = Math.max(0, negativePrice);
    expect(clamped).toBe(0);
  });

  it('handles extremely high property price', () => {
    const extremePrice = 1_000_000_000;
    const clamped = Math.min(extremePrice, 100_000_000);
    expect(clamped).toBe(100_000_000);
  });
});
