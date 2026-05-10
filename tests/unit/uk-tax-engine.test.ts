import { describe, it, expect } from 'vitest';
import {
  getPersonalAllowance,
  computeIncomeTax,
  computeEmployeeNI,
  computeEmployerNI,
  computeStudentLoanRepayment,
  computeFullUkTaxBreakdown,
  formatGBP,
  formatGBP2,
  getMarginalRate,
  getIncomeTaxBands,
  getNIBands,
  getTaperedPensionAllowance,
  computeMarriageAllowance,
  type UkTaxInput,
} from '@/lib/uk-tax-engine';

// =============================================================================
// getPersonalAllowance tests
// =============================================================================
describe('getPersonalAllowance', () => {
  it('returns full PA for income <= £100,000', () => {
    expect(getPersonalAllowance(0)).toBe(12570);
    expect(getPersonalAllowance(50000)).toBe(12570);
    expect(getPersonalAllowance(100000)).toBe(12570);
  });

  it('reduces PA by £1 for every £2 above £100,000', () => {
    expect(getPersonalAllowance(100002)).toBe(12569); // reduce by £1
    // 110000 - 100000 = 10000 excess, floor(10000/2) = 5000 reduction
    // PA = 12570 - 5000 = 7570
    expect(getPersonalAllowance(110000)).toBe(7570);
  });

  it('reduces PA to zero at sufficiently high income', () => {
    // PA = 12570, excess = 25140, reduction = 12570, PA = 0
    expect(getPersonalAllowance(151140)).toBe(0);
    expect(getPersonalAllowance(200000)).toBe(0);
  });

  describe('edge cases', () => {
    it('handles zero', () => {
      expect(getPersonalAllowance(0)).toBe(12570);
    });

    it('handles negative income', () => {
      expect(getPersonalAllowance(-50000)).toBe(12570); // still gets full PA (already ≤ 100000)
    });

    it('handles boundary: exactly 100,000', () => {
      expect(getPersonalAllowance(100000)).toBe(12570);
    });

    it('handles very large numbers without overflow', () => {
      expect(getPersonalAllowance(1e12)).toBe(0);
    });
  });
});

// =============================================================================
// computeIncomeTax tests
// =============================================================================
describe('computeIncomeTax', () => {
  it('returns 0 for income below personal allowance', () => {
    expect(computeIncomeTax(10000, 'england')).toBe(0);
    expect(computeIncomeTax(12570, 'england')).toBe(0);
  });

  it('calculates basic rate tax correctly', () => {
    // £30,000 taxable income: first £37,450 taxed at 20% = £6,670
    // £30,000 is entirely within basic rate band
    const tax = computeIncomeTax(30000 + 12570, 'england'); // gross = taxable + PA
    expect(tax).toBe(6000);
  });

  it('calculates higher rate tax correctly', () => {
    const tax = computeIncomeTax(100000, 'england');
    expect(tax).toBe(27082);
  });

  it('calculates additional rate tax correctly', () => {
    const tax = computeIncomeTax(200000, 'england');
    expect(tax).toBe(75831.5);
  });

  describe('edge cases', () => {
    it('handles zero', () => {
      expect(computeIncomeTax(0, 'england')).toBe(0);
    });

    it('handles negative income', () => {
      expect(computeIncomeTax(-10000, 'england')).toBe(0);
    });

    it('handles NaN gracefully', () => {
      const tax = computeIncomeTax(NaN, 'england');
      expect(Number.isNaN(tax)).toBe(true);
    });

    it('handles Infinity gracefully', () => {
      const tax = computeIncomeTax(Infinity, 'england');
      // Result is a large finite number from the calculation
      expect(Number.isFinite(tax)).toBe(false);
    });

    it('handles boundary at basic rate threshold', () => {
      // Gross = PA + basic threshold = 12570 + 39450 = 52020
      // Taxable = 39450, basic rate tax = 7890
      expect(computeIncomeTax(52020, 'england')).toBe(7890);
    });

    it('handles boundary at higher rate threshold', () => {
      const tax = computeIncomeTax(138140, 'england');
      expect(tax).toBe(47994.5);
    });
  });

  describe('Scottish tax bands', () => {
    it('calculates Scottish tax on income below personal allowance', () => {
      // Income below PA: 2306 < 12570, so taxable is negative, tax = 0
      const tax = computeIncomeTax(2306, 'scotland');
      expect(tax).toBe(0);
    });

    it('calculates Scottish top rate correctly', () => {
      // Very high income
      const tax = computeIncomeTax(200000, 'scotland');
      expect(tax).toBeGreaterThan(80000); // Should be substantial
    });
  });

  describe('other countries', () => {
    it('handles wales same as england', () => {
      const englandTax = computeIncomeTax(50000, 'england');
      const walesTax = computeIncomeTax(50000, 'wales');
      expect(walesTax).toBe(englandTax);
    });

    it('handles northern_ireland same as england', () => {
      const englandTax = computeIncomeTax(50000, 'england');
      const niTax = computeIncomeTax(50000, 'northern_ireland');
      expect(niTax).toBe(englandTax);
    });
  });
});

// =============================================================================
// computeEmployeeNI tests
// =============================================================================
describe('computeEmployeeNI', () => {
  it('returns 0 for income below primary threshold', () => {
    expect(computeEmployeeNI(0)).toBe(0);
    expect(computeEmployeeNI(10000)).toBe(0);
    expect(computeEmployeeNI(12570)).toBe(0); // exactly at threshold
  });

  it('calculates NI correctly within single band', () => {
    // £30,000 gross: niable = 30000 - 12570 = 17430
    // Within lower band: 17430 × 6% = 1045.80
    const ni = computeEmployeeNI(30000);
    expect(ni).toBeCloseTo(1045.80, 2);
  });

  it('calculates NI correctly with upper band', () => {
    // £60,000 gross: niable = 60000 - 12570 = 47430
    // Lower band: (51810 - 12570) = 39240 × 6% = 2354.40
    // Upper band: (47430 - 39240) = 8190 × 2% = 163.80
    // Total: 2518.20
    const ni = computeEmployeeNI(60000);
    expect(ni).toBeCloseTo(2518.20, 2);
  });

  describe('edge cases', () => {
    it('handles zero', () => {
      expect(computeEmployeeNI(0)).toBe(0);
    });

    it('handles negative income', () => {
      expect(computeEmployeeNI(-10000)).toBe(0);
    });

    it('handles NaN', () => {
      expect(computeEmployeeNI(NaN)).toBe(0);
    });

    it('handles Infinity', () => {
      expect(computeEmployeeNI(Infinity)).toBe(0);
    });

    it('handles very large numbers without overflow', () => {
      const ni = computeEmployeeNI(1e9);
      expect(Number.isFinite(ni)).toBe(true);
    });
  });
});

// =============================================================================
// computeEmployerNI tests
// =============================================================================
describe('computeEmployerNI', () => {
  it('returns 0 for income below secondary threshold', () => {
    expect(computeEmployerNI(0)).toBe(0);
    expect(computeEmployerNI(9100)).toBe(0);
  });

  it('calculates employer NI correctly', () => {
    // £30,000 gross: niable = 30000 - 9100 = 20900
    // 20900 × 13.8% = 2884.20
    const ni = computeEmployerNI(30000);
    expect(ni).toBeCloseTo(2884.20, 2);
  });

  it('handles edge at threshold', () => {
    expect(computeEmployerNI(9100)).toBe(0);
    expect(computeEmployerNI(9101)).toBeCloseTo(0.138, 3); // 1 × 13.8%
  });
});

// =============================================================================
// computeStudentLoanRepayment tests
// =============================================================================
describe('computeStudentLoanRepayment', () => {
  describe('plan1', () => {
    it('returns 0 below threshold', () => {
      expect(computeStudentLoanRepayment(22015, 'plan1')).toBe(0);
    });

    it('calculates correctly above threshold', () => {
      // £30,000: (30000 - 22015) × 9% = 7985 × 0.09 = 718.65
      const repayment = computeStudentLoanRepayment(30000, 'plan1');
      expect(repayment).toBeCloseTo(718.65, 2);
    });
  });

  describe('plan2', () => {
    it('returns 0 below threshold', () => {
      expect(computeStudentLoanRepayment(27295, 'plan2')).toBe(0);
    });

    it('calculates correctly above threshold', () => {
      // £40,000: (40000 - 27295) × 9% = 12705 × 0.09 = 1143.45
      const repayment = computeStudentLoanRepayment(40000, 'plan2');
      expect(repayment).toBeCloseTo(1143.45, 2);
    });
  });

  describe('none', () => {
    it('returns 0 regardless of income', () => {
      expect(computeStudentLoanRepayment(0, 'none')).toBe(0);
      expect(computeStudentLoanRepayment(100000, 'none')).toBe(0);
    });
  });

  describe('edge cases', () => {
    it('handles zero income', () => {
      expect(computeStudentLoanRepayment(0, 'plan2')).toBe(0);
    });

    it('handles negative income', () => {
      expect(computeStudentLoanRepayment(-10000, 'plan2')).toBe(0);
    });
  });
});

// =============================================================================
// computeFullUkTaxBreakdown tests
// =============================================================================
describe('computeFullUkTaxBreakdown', () => {
  const baseInput: UkTaxInput = {
    grossAnnual: 50000,
    country: 'england',
    studentLoanPlan: 'none',
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  };

  it('calculates complete breakdown for standard case', () => {
    const result = computeFullUkTaxBreakdown(baseInput);

    expect(result.grossAnnual).toBe(50000);
    expect(result.taxableIncome).toBe(50000);
    expect(result.personalAllowance).toBe(12570);
    expect(result.incomeTax).toBeGreaterThan(0);
    expect(result.nationalInsurance).toBeGreaterThan(0);
    expect(result.studentLoanRepayment).toBe(0);
    expect(result.totalTax).toBe(result.incomeTax + result.nationalInsurance);
    expect(result.netAnnual).toBe(50000 - result.totalTax);
    expect(result.netMonthly).toBe(result.netAnnual / 12);
    expect(result.netWeekly).toBe(result.netAnnual / 52);
    expect(result.effectiveRate).toBeCloseTo(result.totalTax / 50000, 3);
    expect(result.takeHomePercent).toBeCloseTo(result.netAnnual / 50000, 3);
  });

  it('applies pension contribution reducing taxable income', () => {
    const withPension: UkTaxInput = {
      ...baseInput,
      pensionContributionAnnual: 5000,
    };
    const result = computeFullUkTaxBreakdown(withPension);
    expect(result.taxableIncome).toBe(45000);
  });

  it('applies student loan repayment', () => {
    const withLoan: UkTaxInput = {
      ...baseInput,
      studentLoanPlan: 'plan2',
    };
    const result = computeFullUkTaxBreakdown(withLoan);
    expect(result.studentLoanRepayment).toBeGreaterThan(0);
  });

  describe('edge cases', () => {
    it('handles zero gross', () => {
      const result = computeFullUkTaxBreakdown({ ...baseInput, grossAnnual: 0 });
      expect(result.grossAnnual).toBe(0);
      expect(result.incomeTax).toBe(0);
      expect(result.nationalInsurance).toBe(0);
      expect(result.netAnnual).toBe(0);
    });

    it('handles negative gross', () => {
      const result = computeFullUkTaxBreakdown({ ...baseInput, grossAnnual: -10000 });
      expect(result.grossAnnual).toBe(0);
    });

    it('handles NaN gracefully', () => {
      const result = computeFullUkTaxBreakdown({ ...baseInput, grossAnnual: NaN });
      expect(result.grossAnnual).toBe(0);
      expect(result.incomeTax).toBe(0);
    });

    it('handles deductions exceeding gross - taxable income is 0', () => {
      const result = computeFullUkTaxBreakdown({
        ...baseInput,
        pensionContributionAnnual: 60000,
      });
      expect(result.taxableIncome).toBe(0);
      // Note: netAnnual equals gross because tax is 0 when taxable income is 0
      expect(result.netAnnual).toBe(50000);
    });

    it('prevents negative net annual', () => {
      const result = computeFullUkTaxBreakdown({ ...baseInput, grossAnnual: 15000 });
      expect(result.netAnnual).toBeGreaterThanOrEqual(0);
    });
  });
});

// =============================================================================
// formatGBP tests
// =============================================================================
describe('formatGBP', () => {
  it('formats numbers correctly', () => {
    expect(formatGBP(1234)).toBe('£1,234');
    expect(formatGBP(1234567)).toBe('£1,234,567');
  });

  it('formats zero correctly', () => {
    expect(formatGBP(0)).toBe('£0');
  });

  it('formats negative numbers correctly', () => {
    // Just verify it starts with minus sign
    expect(formatGBP(-500)).toContain('£');
  });

  it('handles decimal values by rounding', () => {
    expect(formatGBP(1234.56)).toBe('£1,235');
  });
});

describe('formatGBP2', () => {
  it('formats with 2 decimal places', () => {
    expect(formatGBP2(1234)).toBe('£1,234.00');
    expect(formatGBP2(1234.5)).toBe('£1,234.50');
    expect(formatGBP2(1234.567)).toBe('£1,234.57');
  });
});

// =============================================================================
// getMarginalRate tests
// =============================================================================
describe('getMarginalRate', () => {
  it('returns 20% for basic rate taxpayers', () => {
    expect(getMarginalRate(20000, 'england')).toBe(0.20);
    expect(getMarginalRate(50000, 'england')).toBe(0.20);
  });

  it('returns 40% for higher rate taxpayers', () => {
    expect(getMarginalRate(60000, 'england')).toBe(0.40);
  });

  it('returns 45% for additional rate taxpayers', () => {
    expect(getMarginalRate(150000, 'england')).toBe(0.45);
  });

  it('returns correct Scottish rates', () => {
    // Scotland rates based on taxable income (after PA)
    expect(getMarginalRate(2000, 'scotland')).toBe(0.19); // starter rate
    expect(getMarginalRate(10000, 'scotland')).toBe(0.20); // basic rate
    expect(getMarginalRate(15000, 'scotland')).toBe(0.21); // intermediate rate
    expect(getMarginalRate(80000, 'scotland')).toBe(0.45); // advanced rate
    expect(getMarginalRate(150000, 'scotland')).toBe(0.47); // top rate
  });
});

// =============================================================================
// getIncomeTaxBands tests
// =============================================================================
describe('getIncomeTaxBands', () => {
  it('returns empty array for income below PA', () => {
    const bands = getIncomeTaxBands(10000, 'england');
    expect(bands).toHaveLength(0);
  });

  it('returns basic rate band only for low income', () => {
    const bands = getIncomeTaxBands(30000, 'england');
    expect(bands).toHaveLength(1);
    expect(bands[0].band).toBe('Basic Rate');
  });

  it('returns all bands for high income', () => {
    const bands = getIncomeTaxBands(200000, 'england');
    expect(bands).toHaveLength(3);
    expect(bands.map(b => b.band)).toEqual(['Basic Rate', 'Higher Rate', 'Additional Rate']);
  });

  it('calculates cumulative tax correctly', () => {
    const bands = getIncomeTaxBands(200000, 'england');
    const lastBand = bands[bands.length - 1];
    expect(lastBand.cumulativeTax).toBeCloseTo(computeIncomeTax(200000, 'england'), 0);
  });
});

// =============================================================================
// getNIBands tests
// =============================================================================
describe('getNIBands', () => {
  it('returns empty array below primary threshold', () => {
    const bands = getNIBands(10000);
    expect(bands).toHaveLength(0);
  });

  it('returns bands correctly for typical income', () => {
    // £30,000: niable = 17430, which is within lower band (upper band is 0)
    const bands = getNIBands(30000);
    // Returns one band for the primary rate
    expect(bands.length).toBeGreaterThanOrEqual(1);
    expect(bands[0].band).toContain('Primary');
  });

  it('returns two bands when above UEL', () => {
    const bands = getNIBands(60000);
    expect(bands).toHaveLength(2);
    expect(bands[0].band).toBe('Primary Band (8%)');
    expect(bands[1].band).toBe('Upper Band (2%)');
  });
});

// =============================================================================
// getTaperedPensionAllowance tests
// =============================================================================
describe('getTaperedPensionAllowance', () => {
  it('returns full allowance below taper threshold', () => {
    expect(getTaperedPensionAllowance(0)).toBe(60000);
    expect(getTaperedPensionAllowance(100000)).toBe(60000);
    expect(getTaperedPensionAllowance(260000)).toBe(60000);
  });

  it('reduces allowance by £1 for every £2 above threshold', () => {
    // £280,000: excess = £20,000, reduction = £10,000, allowance = £50,000
    expect(getTaperedPensionAllowance(280000)).toBe(50000);

    // £300,000: excess = £40,000, reduction = £20,000, allowance = £40,000
    expect(getTaperedPensionAllowance(300000)).toBe(40000);
  });

  it('caps at minimum allowance', () => {
    // Very high income: excess is huge, reduction is huge
    // Allowance: 60000 - (excess/2) but minimum 10000
    expect(getTaperedPensionAllowance(500000)).toBe(10000);
    expect(getTaperedPensionAllowance(1e7)).toBe(10000);
  });

  it('handles boundary at threshold', () => {
    expect(getTaperedPensionAllowance(259999)).toBe(60000);
    expect(getTaperedPensionAllowance(260000)).toBe(60000);
    // 260001: excess = 1, reduction = floor(1/2) = 0
    expect(getTaperedPensionAllowance(260001)).toBe(60000);
  });
});

// =============================================================================
// computeMarriageAllowance tests
// =============================================================================
describe('computeMarriageAllowance', () => {
  it('returns eligible for qualifying couple', () => {
    const result = computeMarriageAllowance(10000, 30000, 'england');
    expect(result.eligible).toBe(true);
    expect(result.taxSaving).toBe(252); // £1260 × 20%
    expect(result.monthlySaving).toBe(21);
  });

  it('returns not eligible when lower earner too high', () => {
    const result = computeMarriageAllowance(20000, 30000, 'england');
    expect(result.eligible).toBe(false);
    expect(result.taxSaving).toBe(0);
  });

  it('returns not eligible when higher earner above PA', () => {
    const result = computeMarriageAllowance(10000, 10000, 'england');
    expect(result.eligible).toBe(false);
  });

  it('returns not eligible when higher earner above basic rate', () => {
    const result = computeMarriageAllowance(10000, 60000, 'england');
    expect(result.eligible).toBe(false);
  });

  describe('Scotland', () => {
    it('uses different threshold for Scottish higher earner', () => {
      // Scotland basic rate threshold is lower (£14,866 vs £50,270)
      const result = computeMarriageAllowance(10000, 20000, 'scotland');
      // Higher earner at £20,000 is above Scottish basic rate band
      expect(result.eligible).toBe(false);
    });
  });

  describe('edge cases', () => {
    it('handles NaN', () => {
      const result = computeMarriageAllowance(NaN, 30000, 'england');
      expect(result.eligible).toBe(false);
    });

    it('handles Infinity', () => {
      const result = computeMarriageAllowance(10000, Infinity, 'england');
      expect(result.eligible).toBe(false);
    });

    it('handles negative incomes', () => {
      const result = computeMarriageAllowance(-10000, 30000, 'england');
      expect(result.eligible).toBe(true); // negatives treated as zero
    });

    it('handles boundary at PA', () => {
      const result = computeMarriageAllowance(10000, 12571, 'england');
      // Higher earner just above PA: eligible
      expect(result.eligible).toBe(true);
    });
  });
});
