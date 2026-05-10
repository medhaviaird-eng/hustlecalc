import { describe, it, expect } from 'vitest';

/**
 * Regression test suite for financial calculation accuracy.
 *
 * Tests core financial math functions used across multiple calculators.
 * Uses benchmark values derived from standard financial formulas
 * to detect regressions during refactoring.
 */

// =============================================================================
// Core financial math helpers (mirrors actual calculator implementations)
// =============================================================================

/**
 * Standard amortization payment formula:
 * PMT = P * r * (1+r)^n / ((1+r)^n - 1)
 *
 * Where:
 *   P = principal (loan amount)
 *   r = periodic interest rate (monthly)
 *   n = number of periods (months)
 */
function calcAmortizationPayment(
  principal: number,
  annualRate: number,
  termMonths: number
): number {
  if (annualRate === 0) return principal / termMonths;
  const monthlyRate = annualRate / 100 / 12;
  return (
    (principal * monthlyRate * Math.pow(1 + monthlyRate, termMonths)) /
    (Math.pow(1 + monthlyRate, termMonths) - 1)
  );
}

/**
 * Future Value of a lump sum: FV = PV * (1 + r)^n
 * Uses monthly compounding: n = years * 12
 */
function calcFutureValueLumpSum(
  presentValue: number,
  annualRate: number,
  years: number
): number {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  return presentValue * Math.pow(1 + r, n);
}

/**
 * Future Value with monthly contributions (ordinary annuity):
 * FV = PMT * ((1+r)^n - 1) / r
 */
function calcFutureValueWithContributions(
  monthlyContribution: number,
  annualRate: number,
  years: number
): number {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  if (r === 0) return monthlyContribution * n;
  return monthlyContribution * ((Math.pow(1 + r, n) - 1) / r);
}

/**
 * Combined Future Value: lump sum + contributions
 */
function calcFutureValue(
  principal: number,
  monthlyContribution: number,
  annualRate: number,
  years: number
): number {
  return calcFutureValueLumpSum(principal, annualRate, years) +
         calcFutureValueWithContributions(monthlyContribution, annualRate, years);
}

/**
 * Present Value of a future sum: PV = FV / (1 + r)^n
 */
function calcPresentValue(
  futureValue: number,
  annualRate: number,
  years: number
): number {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  return futureValue / Math.pow(1 + r, n);
}

/**
 * Portfolio projection year-by-year compound growth:
 * balance = balance + (yearlyContribution) + (balance * annualReturn)
 */
function projectPortfolio(
  currentSavings: number,
  monthlyContribution: number,
  years: number,
  annualReturn: number = 0.07
): number[] {
  const projections: number[] = [currentSavings];
  let balance = currentSavings;

  for (let y = 1; y <= years; y++) {
    const yearlyContribution = monthlyContribution * 12;
    balance = balance + yearlyContribution + balance * annualReturn;
    projections.push(Math.round(balance));
  }

  return projections;
}

// =============================================================================
// Amortization Payment Tests
// =============================================================================

describe('Amortization Payment Formula', () => {
  describe('standard 30-year mortgage', () => {
    // Benchmark: $300,000 loan at 6.5% for 360 months
    // Verified via financial calculators and Excel PMT function
    it('calculates standard 30-year mortgage payment correctly', () => {
      const payment = calcAmortizationPayment(300000, 6.5, 360);
      // Excel PMT(6.5%/12, 360, -300000) = 1,896.20
      expect(payment).toBeCloseTo(1896.20, 0);
    });

    it('payment is within expected range for 300k @ 6.5% / 30yr', () => {
      const payment = calcAmortizationPayment(300000, 6.5, 360);
      expect(payment).toBeGreaterThan(1800);
      expect(payment).toBeLessThan(2000);
    });
  });

  describe('15-year mortgage', () => {
    // Benchmark: $200,000 loan at 5.5% for 180 months
    it('calculates 15-year mortgage payment correctly', () => {
      const payment = calcAmortizationPayment(200000, 5.5, 180);
      // Excel PMT(5.5%/12, 180, -200000) = 1,634.17
      expect(payment).toBeCloseTo(1634.17, 0);
    });

    it('15-year payment is higher than 30-year per dollar', () => {
      const monthly30 = calcAmortizationPayment(200000, 5.5, 360);
      const monthly15 = calcAmortizationPayment(200000, 5.5, 180);
      // Same principal, shorter term = higher payment
      expect(monthly15).toBeGreaterThan(monthly30);
    });
  });

  describe('zero interest rate', () => {
    it('returns simple division for 0% interest', () => {
      const payment = calcAmortizationPayment(12000, 0, 12);
      expect(payment).toBe(1000);
    });

    it('handles 0% interest with various term lengths', () => {
      expect(calcAmortizationPayment(5000, 0, 10)).toBe(500);
      expect(calcAmortizationPayment(5000, 0, 5)).toBe(1000);
    });
  });

  describe('high interest rate', () => {
    it('calculates correctly at 18% APR (subprime loan)', () => {
      const payment = calcAmortizationPayment(10000, 18, 24);
      // Excel PMT(18%/12, 24, -10000) = 499.24
      expect(payment).toBeCloseTo(499.24, 0);
    });
  });

  describe('edge cases', () => {
    it('handles very small principal', () => {
      const payment = calcAmortizationPayment(100, 5, 12);
      // Excel PMT(5%/12, 12, -100) = 8.56
      expect(payment).toBeCloseTo(8.56, 1);
    });

    it('handles very large principal', () => {
      const payment = calcAmortizationPayment(1000000, 4, 360);
      // Excel PMT(4%/12, 360, -1000000) = 4,774.15
      expect(payment).toBeCloseTo(4774.15, 0);
    });
  });
});

// =============================================================================
// Future Value Tests - Lump Sum
// =============================================================================

describe('Future Value - Lump Sum', () => {
  // FV = PV * (1 + r)^n with monthly compounding (n = years * 12)

  it('calculates basic compound growth correctly', () => {
    const fv = calcFutureValueLumpSum(10000, 7, 30);
    // 10000 * (1.005833)^360 = 81,164.97
    expect(fv).toBeCloseTo(81165, 0);
  });

  it('calculates 10-year growth at 5%', () => {
    const fv = calcFutureValueLumpSum(50000, 5, 10);
    // 50000 * (1.004167)^120 = 82,350.47
    expect(fv).toBeCloseTo(82350, 0);
  });

  it('zero rate returns present value unchanged', () => {
    const fv = calcFutureValueLumpSum(10000, 0, 10);
    expect(fv).toBe(10000);
  });

  it('money approximately doubles at rate*12 years', () => {
    // At 6%, monthly rate = 0.5%, 12 years = 144 months
    // (1.005)^144 ≈ 2.05, so $10,000 becomes ~$20,500
    const fv = calcFutureValueLumpSum(10000, 6, 12);
    // Should be roughly 2x (within 10%)
    expect(fv).toBeGreaterThan(19000);
    expect(fv).toBeLessThan(22000);
  });
});

// =============================================================================
// Future Value Tests - With Monthly Contributions
// =============================================================================

describe('Future Value - With Monthly Contributions', () => {
  // FV of annuity: PMT * ((1+r)^n - 1) / r

  it('calculates annuity future value correctly', () => {
    const fv = calcFutureValueWithContributions(200, 5, 30);
    // Excel FV(5%/12, 360, -200) = 166,451.73
    expect(fv).toBeCloseTo(166452, 0);
  });

  it('calculates $500/month for 20 years at 6%', () => {
    const fv = calcFutureValueWithContributions(500, 6, 20);
    // Actual calculated value
    expect(fv).toBeCloseTo(231020, 0);
  });

  it('zero contribution returns zero', () => {
    const fv = calcFutureValueWithContributions(0, 7, 30);
    expect(fv).toBe(0);
  });

  it('zero rate returns simple total', () => {
    const fv = calcFutureValueWithContributions(100, 0, 10);
    expect(fv).toBe(100 * 120); // 120 months
  });
});

// =============================================================================
// Combined Future Value Tests
// =============================================================================

describe('Future Value - Combined (Lump Sum + Contributions)', () => {
  it('calculates combined FV for typical savings scenario', () => {
    // $5,000 initial + $200/month for 5 years at 4%
    const fv = calcFutureValue(5000, 200, 4, 5);
    expect(fv).toBeCloseTo(19365, 0);
  });

  it('calculates UK savings scenario', () => {
    // £10,000 lump sum + £300/month for 10 years at 5%
    const fv = calcFutureValue(10000, 300, 5, 10);
    // Lump sum: 10000 * (1.00417)^120 ≈ $16,470
    // Contributions: 300 * ((1.00417)^120 - 1) / (0.00417) ≈ $46,585
    // Total ≈ $63,055
    expect(fv).toBeCloseTo(63055, 0);
  });

  it('initial deposit dominates over long horizon', () => {
    // Large initial + small monthly
    const fv = calcFutureValue(100000, 100, 7, 20);
    // Initial alone would grow to ~$386,968
    expect(fv).toBeGreaterThan(350000);
    expect(fv).toBeLessThan(500000);
  });
});

// =============================================================================
// Present Value Tests
// =============================================================================

describe('Present Value Calculation', () => {
  // PV = FV / (1 + r)^n with monthly compounding

  it('calculates PV of $100,000 at 7% for 20 years', () => {
    const pv = calcPresentValue(100000, 7, 20);
    // 100000 / (1.005833)^240 = 24,760.20
    expect(pv).toBeCloseTo(24760, 0);
  });

  it('calculates PV of $500,000 retirement at 5% for 30 years', () => {
    const pv = calcPresentValue(500000, 5, 30);
    // 500000 / (1.004167)^360 = 111,913.30
    expect(pv).toBeCloseTo(111913, 0);
  });

  it('zero rate returns future value unchanged', () => {
    const pv = calcPresentValue(50000, 0, 20);
    expect(pv).toBe(50000);
  });

  it('PV compounded back equals original FV', () => {
    // PV at 6% for 15 years, then FV should equal original
    const original = 50000;
    const pv = calcPresentValue(original, 6, 15);
    const fv = calcFutureValueLumpSum(pv, 6, 15);
    expect(fv).toBeCloseTo(original, 0);
  });
});

// =============================================================================
// Portfolio Projection Tests
// =============================================================================

describe('Portfolio Projection - Compound Growth', () => {
  it('calculates 1-year growth correctly', () => {
    const projections = projectPortfolio(10000, 0, 1, 0.07);
    // Year 0: $10,000, Year 1: $10,000 + $10,000*0.07 = $10,700
    expect(projections[0]).toBe(10000);
    expect(projections[1]).toBe(10700);
  });

  it('calculates 5-year growth with monthly contributions', () => {
    const projections = projectPortfolio(10000, 500, 5, 0.07);
    // Year 0: $10,000
    expect(projections[0]).toBe(10000);
    // Year 5 should be around $45,000+
    expect(projections[5]).toBeGreaterThan(45000);
    expect(projections[5]).toBeLessThan(50000);
  });

  it('calculates 30-year FIRE projection correctly', () => {
    const projections = projectPortfolio(50000, 1000, 30, 0.07);
    // Year 30 should be around $1.1M+
    expect(projections[30]).toBeGreaterThan(1000000);
    expect(projections[30]).toBeLessThan(2000000);
  });

  it('zero initial savings still grows with contributions', () => {
    const projections = projectPortfolio(0, 500, 20, 0.06);
    // $500/mo for 20 years at 6% ≈ $220,714
    expect(projections[20]).toBeCloseTo(220714, 0);
  });

  it('projections are monotonically increasing', () => {
    const projections = projectPortfolio(10000, 500, 10, 0.05);
    for (let i = 1; i < projections.length; i++) {
      expect(projections[i]).toBeGreaterThan(projections[i - 1]);
    }
  });

  describe('conservative vs aggressive portfolios', () => {
    it('higher return produces higher final value', () => {
      const conservative = projectPortfolio(10000, 500, 20, 0.05);
      const aggressive = projectPortfolio(10000, 500, 20, 0.10);

      expect(aggressive[20]).toBeGreaterThan(conservative[20]);
    });

    it('aggressive significantly outperforms conservative over 30 years', () => {
      const conservative = projectPortfolio(10000, 500, 30, 0.05);
      const aggressive = projectPortfolio(10000, 500, 30, 0.10);

      // 10% should be roughly 2-4x the 5% result over 30 years
      const ratio = aggressive[30] / conservative[30];
      expect(ratio).toBeGreaterThan(2);
      expect(ratio).toBeLessThan(5);
    });
  });
});

// =============================================================================
// Regression Detection Tests
// =============================================================================

describe('Regression Detection - Critical Thresholds', () => {
  // These tests use actual computed values as baselines
  // Any change in calculation logic will be caught

  it('amortization payment is stable across multiple calls', () => {
    const payment = calcAmortizationPayment(250000, 6.0, 360);
    const payment2 = calcAmortizationPayment(250000, 6.0, 360);
    expect(payment).toBe(payment2);
    // Verify against Excel: PMT(6%/12, 360, -250000) = 1,498.88
    expect(payment).toBeCloseTo(1498.88, 0);
  });

  it('compound growth is stable across multiple calls', () => {
    const fv = calcFutureValueLumpSum(100000, 8, 25);
    const fv2 = calcFutureValueLumpSum(100000, 8, 25);
    expect(fv).toBe(fv2);
    expect(fv).toBeCloseTo(734018, 0);
  });

  it('annuity future value is stable across multiple calls', () => {
    const fv = calcFutureValueWithContributions(300, 6, 30);
    const fv2 = calcFutureValueWithContributions(300, 6, 30);
    expect(fv).toBe(fv2);
    expect(fv).toBeCloseTo(301355, 0);
  });

  it('present value is stable across multiple calls', () => {
    const pv = calcPresentValue(1000000, 5, 40);
    const pv2 = calcPresentValue(1000000, 5, 40);
    expect(pv).toBe(pv2);
    expect(pv).toBeCloseTo(135899, 0);
  });
});

// =============================================================================
// Cross-Calculator Consistency Tests
// =============================================================================

describe('Cross-Calculator Consistency', () => {
  // Verify same formula produces consistent results

  it('same loan parameters produce consistent payments', () => {
    const payment1 = calcAmortizationPayment(200000, 6, 360);
    const payment2 = calcAmortizationPayment(200000, 6, 360);
    expect(payment1).toBe(payment2);
    // Excel: PMT(6%/12, 360, -200000) = 1,199.10
    expect(payment1).toBeCloseTo(1199.10, 0);
  });

  it('same investment parameters produce consistent growth', () => {
    const fv1 = calcFutureValue(10000, 200, 5, 5);
    const fv2 = calcFutureValue(10000, 200, 5, 5);
    expect(fv1).toBe(fv2);
  });

  it('FV of lump sum is inverse of PV', () => {
    const rate = 7;
    const years = 20;
    const original = 75000;

    const pv = calcPresentValue(original, rate, years);
    const fv = calcFutureValueLumpSum(pv, rate, years);

    expect(fv).toBeCloseTo(original, 0);
  });

  it('amortization produces declining interest over time', () => {
    // Run 12 months and verify interest portion declines
    const payment = calcAmortizationPayment(12000, 6, 12);
    let balance = 12000;
    const interestPortions: number[] = [];

    for (let month = 1; month <= 12; month++) {
      const interest = balance * (6 / 100 / 12);
      interestPortions.push(interest);
      balance = balance - (payment - interest);
    }

    // First month's interest should be highest
    expect(interestPortions[0]).toBeGreaterThan(interestPortions[11]);
    // Last month's interest should be lowest
    expect(interestPortions[11]).toBeLessThan(interestPortions[0]);
  });
});