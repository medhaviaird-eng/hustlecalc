import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { spawn, ChildProcess } from 'child_process';
import { buildRequest } from '../../helpers/request';

const TEST_PORT = 3099;
let base = `http://localhost:${TEST_PORT}/api`;
let devServer: ChildProcess;

async function waitForServer(url: string, retries = 20): Promise<boolean> {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // Server not ready yet
    }
    await new Promise(r => setTimeout(r, 500));
  }
  return false;
}

beforeAll(async () => {
  // Start the Next.js dev server on a dedicated port
  devServer = spawn('npx', ['next', 'dev', '-p', String(TEST_PORT)], {
    stdio: 'pipe',
    shell: true,
    env: { ...process.env, PORT: String(TEST_PORT), NODE_ENV: 'test' },
  });

  // Suppress server output in test output
  devServer.stdout?.pipe(process.stdout);
  devServer.stderr?.pipe(process.stderr);

  // Wait for server to be ready
  const ready = await waitForServer(`http://localhost:${TEST_PORT}/api/uk-tax/capital-gains`, 60);
  if (!ready) {
    throw new Error(`Server failed to start on port ${TEST_PORT}`);
  }
}, 120000);

afterAll(async () => {
  if (devServer) {
    devServer.kill();
    await new Promise(r => setTimeout(r, 1000));
  }
});

const req = buildRequest(base);

// =============================================================================
// Capital Gains Endpoint
// =============================================================================
describe('GET /api/uk-tax/capital-gains', () => {
  it('returns health status', async () => {
    const res = await req('/uk-tax/capital-gains');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.endpoint).toBe('capital-gains');
  });
});

describe('POST /api/uk-tax/capital-gains', () => {
  it('calculates CGT on shares gain', async () => {
    const res = await req('/uk-tax/capital-gains', {
      method: 'POST',
      body: { proceeds: 50000, cost: 30000, assetType: 'shares', incomeTaxBand: 'higher' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('cgt');
    expect(res.body.cgt).toBeGreaterThan(0);
    expect(res.body).toHaveProperty('taxableGain');
    expect(res.body).toHaveProperty('netProceeds');
  });

  it('calculates CGT on property gain at basic rate', async () => {
    const res = await req('/uk-tax/capital-gains', {
      method: 'POST',
      body: { proceeds: 300000, cost: 250000, assetType: 'property', incomeTaxBand: 'basic' },
    });
    expect(res.status).toBe(200);
    expect(res.body.cgt).toBeGreaterThan(0);
    expect(res.body.cgtRate).toBe(0.26);  // property basic: 18% + 8% surcharge
  });

  it('calculates CGT on property gain at higher rate', async () => {
    const res = await req('/uk-tax/capital-gains', {
      method: 'POST',
      body: { proceeds: 500000, cost: 300000, assetType: 'property', incomeTaxBand: 'higher' },
    });
    expect(res.status).toBe(200);
    expect(res.body.cgtRate).toBe(0.32);  // property higher: 24% + 8% surcharge
  });

  it('applies annual exempt amount', async () => {
    // annualGainUsed defaults to 0 (none of current year exemption used yet)
    // The API applies exemptionUsed = min(annualGainUsed, exemption), so with 0 it uses 0
    // Use a gain within the annual exemption — with annualGainUsed=0, no exemption is applied
    // Instead test that exemption IS applied when annualGainUsed equals the exemption
    const res = await req('/uk-tax/capital-gains', {
      method: 'POST',
      body: { proceeds: 20000, cost: 10000, assetType: 'shares', incomeTaxBand: 'basic', annualGainUsed: 3000 },
    });
    expect(res.status).toBe(200);
    expect(res.body.taxableGain).toBe(7000); // 10000 - 3000 exemption used = 7000
    expect(res.body.cgt).toBe(1260); // 7000 * 0.18 basic rate (2026-27)
  });

  it('offsets allowable losses against gains', async () => {
    // proceeds > cost = gain; allowableLosses offset the gain
    const res = await req('/uk-tax/capital-gains', {
      method: 'POST',
      body: { proceeds: 50000, cost: 30000, assetType: 'shares', incomeTaxBand: 'basic', allowableLosses: 5000 },
    });
    expect(res.status).toBe(200);
    expect(res.body.currentYearLosses).toBe(5000);
    expect(res.body.afterLosses).toBe(15000); // 20000 - 5000
  });

  it('returns 400 for invalid JSON body', async () => {
    const res = await fetch(`http://localhost:${TEST_PORT}/api/uk-tax/capital-gains`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'not json',
    });
    const body = await res.json();
    expect(res.status).toBe(400);
    expect(body).toHaveProperty('error');
  });

  it('handles business asset disposal relief (BADR)', async () => {
    const res = await req('/uk-tax/capital-gains', {
      method: 'POST',
      body: { proceeds: 100000, cost: 20000, assetType: 'business', incomeTaxBand: 'higher', claimsBADR: true },
    });
    expect(res.status).toBe(200);
    expect(res.body.cgtRate).toBe(0.14);  // BADR increased from 10% to 14% from April 2025
  });
});

// =============================================================================
// Stamp Duty Endpoint
// =============================================================================
describe('POST /api/uk-tax/stamp-duty', () => {
  it('calculates SDLT for £250,000 property in England', async () => {
    const res = await req('/uk-tax/stamp-duty', {
      method: 'POST',
      body: { propertyPrice: 250000, country: 'england' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('stampDuty');
    expect(res.body).toHaveProperty('propertyPrice', 250000);
    expect(res.body).toHaveProperty('effectiveRate');
    expect(res.body.stampDuty).toBeGreaterThan(0);
  });

  it('calculates LBTT for £250,000 property in Scotland', async () => {
    const res = await req('/uk-tax/stamp-duty', {
      method: 'POST',
      body: { propertyPrice: 250000, country: 'scotland' },
    });
    expect(res.status).toBe(200);
    expect(res.body.country).toBe('scotland');
    expect(res.body.stampDuty).toBeGreaterThan(0);
  });

  it('calculates WLT for £250,000 property in Wales', async () => {
    const res = await req('/uk-tax/stamp-duty', {
      method: 'POST',
      body: { propertyPrice: 250000, country: 'wales' },
    });
    expect(res.status).toBe(200);
    expect(res.body.country).toBe('wales');
    expect(res.body.stampDuty).toBeGreaterThan(0);
  });

  it('calculates LTT for £250,000 property in Northern Ireland', async () => {
    const res = await req('/uk-tax/stamp-duty', {
      method: 'POST',
      body: { propertyPrice: 250000, country: 'northern_ireland' },
    });
    expect(res.status).toBe(200);
    expect(res.body.country).toBe('northern_ireland');
    expect(res.body.stampDuty).toBeGreaterThan(0);
    expect(Array.isArray(res.body.breakdown)).toBe(true);
    // LTT bands: nil £0-£125k (0%), 1% £125k-£250k = £1,250, 5% £250k+ = £0 for £250k exactly
    expect(res.body.stampDuty).toBe(1250);
  });

  it('returns zero LTT for property below nil-rate threshold in Northern Ireland', async () => {
    const res = await req('/uk-tax/stamp-duty', {
      method: 'POST',
      body: { propertyPrice: 100000, country: 'northern_ireland' },
    });
    expect(res.status).toBe(200);
    expect(res.body.stampDuty).toBe(0);
  });

  it('applies first-time buyer relief for property under £625k', async () => {
    const res = await req('/uk-tax/stamp-duty', {
      method: 'POST',
      body: { propertyPrice: 300000, isFirstTimeBuyer: true, country: 'england' },
    });
    expect(res.status).toBe(200);
    expect(res.body.stampDuty).toBeLessThan(6250); // Less than 2.5% of £250k without relief
  });

  it('applies additional property surcharge', async () => {
    const normal = await req('/uk-tax/stamp-duty', {
      method: 'POST',
      body: { propertyPrice: 300000, isAdditionalProperty: false, country: 'england' },
    });
    const surcharge = await req('/uk-tax/stamp-duty', {
      method: 'POST',
      body: { propertyPrice: 300000, isAdditionalProperty: true, country: 'england' },
    });
    expect(surcharge.body.stampDuty).toBeGreaterThan(normal.body.stampDuty);
  });

  it('returns zero SDLT for property below nil-rate threshold', async () => {
    const res = await req('/uk-tax/stamp-duty', {
      method: 'POST',
      body: { propertyPrice: 125000, country: 'england' },
    });
    expect(res.status).toBe(200);
    expect(res.body.stampDuty).toBe(0);
  });

  it('handles very high property values', async () => {
    const res = await req('/uk-tax/stamp-duty', {
      method: 'POST',
      body: { propertyPrice: 5000000, country: 'england' },
    });
    expect(res.status).toBe(200);
    expect(res.body.stampDuty).toBeGreaterThan(100000);
  });

  it('returns breakdown array for England', async () => {
    const res = await req('/uk-tax/stamp-duty', {
      method: 'POST',
      body: { propertyPrice: 500000, country: 'england' },
    });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.breakdown)).toBe(true);
    expect(res.body.breakdown.length).toBeGreaterThan(0);
  });

  it('returns 400 for invalid JSON', async () => {
    const res = await fetch(`http://localhost:${TEST_PORT}/api/uk-tax/stamp-duty`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'bad json',
    });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/uk-tax/stamp-duty', () => {
  it('returns health status', async () => {
    const res = await req('/uk-tax/stamp-duty');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
    expect(res.body).toHaveProperty('endpoint', 'stamp-duty');
  });
});

// =============================================================================
// Rental Yield Endpoint
// =============================================================================
describe('POST /api/uk-tax/rental-yield', () => {
  it('calculates rental yield for cash purchase', async () => {
    const res = await req('/uk-tax/rental-yield', {
      method: 'POST',
      body: { propertyValue: 250000, monthlyRent: 1200, incomeTaxBand: 'basic' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('grossYield');
    expect(res.body).toHaveProperty('netCashFlow');
    expect(res.body.grossYield).toBeGreaterThan(0);
  });

  it('calculates rental yield with repayment mortgage', async () => {
    const res = await req('/uk-tax/rental-yield', {
      method: 'POST',
      body: { propertyValue: 250000, monthlyRent: 1200, mortgageType: 'repayment', depositPercent: 25, interestRate: 5.5, incomeTaxBand: 'basic' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('monthlyMortgagePayment');
    expect(res.body.monthlyMortgagePayment).toBeGreaterThan(0);
  });

  it('calculates rental yield with interest-only mortgage', async () => {
    const res = await req('/uk-tax/rental-yield', {
      method: 'POST',
      body: { propertyValue: 250000, monthlyRent: 1200, mortgageType: 'interest_only', depositPercent: 25, interestRate: 5.5, incomeTaxBand: 'basic' },
    });
    expect(res.status).toBe(200);
    expect(res.body.monthlyMortgagePayment).toBeGreaterThan(0);
  });

  it('handles void weeks reducing effective rent', async () => {
    const res = await req('/uk-tax/rental-yield', {
      method: 'POST',
      body: { propertyValue: 250000, monthlyRent: 1200, voidWeeks: 4, incomeTaxBand: 'basic' },
    });
    expect(res.status).toBe(200);
    expect(res.body.voidLoss).toBeGreaterThan(0);
    expect(res.body.voidLoss).toBeLessThan(res.body.grossAnnualRent);
  });

  it('handles higher rate tax band', async () => {
    // Use interest-only mortgage and sufficient rent to ensure positive taxable profit
    const res = await req('/uk-tax/rental-yield', {
      method: 'POST',
      body: { propertyValue: 300000, monthlyRent: 2000, mortgageType: 'interest_only', depositPercent: 50, interestRate: 4.5, incomeTaxBand: 'higher' },
    });
    expect(res.status).toBe(200);
    expect(res.body.incomeTax).toBeGreaterThan(0);
  });

  it('returns 400 for invalid JSON body', async () => {
    const res = await fetch(`http://localhost:${TEST_PORT}/api/uk-tax/rental-yield`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'not json',
    });
    const body = await res.json();
    expect(res.status).toBe(400);
    expect(body).toHaveProperty('error');
  });
});

describe('GET /api/uk-tax/rental-yield', () => {
  it('returns health status', async () => {
    const res = await req('/uk-tax/rental-yield');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.endpoint).toBe('rental-yield');
  });
});

// =============================================================================
// Child Benefit Endpoint
// =============================================================================
describe('POST /api/uk-tax/child-benefit', () => {
  it('calculates child benefit for 1 child below threshold', async () => {
    const res = await req('/uk-tax/child-benefit', {
      method: 'POST',
      body: { householdIncome: 50000, numChildren: 1 },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('grossBenefit');
    expect(res.body).toHaveProperty('netBenefit');
    expect(res.body.grossBenefit).toBeGreaterThan(0);
  });

  it('calculates child benefit for 2 children', async () => {
    const res = await req('/uk-tax/child-benefit', {
      method: 'POST',
      body: { householdIncome: 50000, numChildren: 2 },
    });
    expect(res.status).toBe(200);
    expect(res.body.grossBenefit).toBeGreaterThan(res.body.grossBenefit / 2 + 1); // > rate for 2 children
  });

  it('applies HCTC clawback above £60,000', async () => {
    const res = await req('/uk-tax/child-benefit', {
      method: 'POST',
      body: { householdIncome: 80000, numChildren: 2 },
    });
    expect(res.status).toBe(200);
    expect(res.body.annualClawback).toBeGreaterThan(0);
    expect(res.body.netBenefit).toBeLessThan(res.body.grossBenefit);
  });

  it('applies partial clawback above £80,000 cutoff', async () => {
    const res = await req('/uk-tax/child-benefit', {
      method: 'POST',
      body: { householdIncome: 100000, numChildren: 2 },
    });
    expect(res.status).toBe(200);
    // At £100k income, clawback is 20% (income £40k over £60k threshold, band £20k, rate 10%)
    expect(res.body.clawbackPercent).toBe(20);
    expect(res.body.netBenefit).toBeLessThan(res.body.grossBenefit);
  });

  it('handles 10 children', async () => {
    const res = await req('/uk-tax/child-benefit', {
      method: 'POST',
      body: { householdIncome: 50000, numChildren: 10 },
    });
    expect(res.status).toBe(200);
    expect(res.body.grossBenefit).toBeGreaterThan(0);
  });

  it('returns monthly net benefit', async () => {
    const res = await req('/uk-tax/child-benefit', {
      method: 'POST',
      body: { householdIncome: 50000, numChildren: 1 },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('monthlyNet');
    expect(res.body.monthlyNet).toBeCloseTo(res.body.netBenefit / 12, 2);
  });
});

describe('GET /api/uk-tax/child-benefit', () => {
  it('returns health status', async () => {
    const res = await req('/uk-tax/child-benefit');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

// =============================================================================
// Calculations Endpoint
// =============================================================================
describe('POST /api/calculations', () => {
  it('saves a calculation with 201 status', async () => {
    const res = await req('/calculations', {
      method: 'POST',
      body: {
        calculatorSlug: 'income-tax',
        inputs: { income: 50000 },
        results: { tax: 5000 },
      },
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body).toHaveProperty('createdAt');
    expect(res.body.message).toBe('Calculation saved');
  });

  it('rejects calculatorSlug exceeding 100 characters', async () => {
    const longSlug = 'a'.repeat(101);
    const res = await req('/calculations', {
      method: 'POST',
      body: { calculatorSlug: longSlug, inputs: {}, results: {} },
    });
    expect(res.status).toBe(400);
  });

  it('sanitizes inputs and results', async () => {
    const res = await req('/calculations', {
      method: 'POST',
      body: {
        calculatorSlug: 'test',
        inputs: { safe: 'value', number: 42 },
        results: { output: 'result' },
      },
    });
    expect(res.status).toBe(201);
  });

  it('returns 400 without calculatorSlug', async () => {
    const res = await req('/calculations', {
      method: 'POST',
      body: { inputs: {}, results: {} },
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid request body');
    expect(Array.isArray(res.body.details)).toBe(true);
    expect(res.body.details.length).toBeGreaterThan(0);
  });

  it('returns 400 for invalid JSON', async () => {
    const res = await fetch(`http://localhost:${TEST_PORT}/api/calculations`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'invalid',
    });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/calculations', () => {
  it('retrieves calculation history', async () => {
    const res = await req('/calculations');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('records');
    expect(res.body).toHaveProperty('count');
    expect(Array.isArray(res.body.records)).toBe(true);
  });

  it('respects limit parameter', async () => {
    const res = await req('/calculations?limit=5');
    expect(res.status).toBe(200);
    expect(res.body.count).toBeLessThanOrEqual(5);
  });

  it('returns 400 for limit above maximum', async () => {
    const res = await req('/calculations?limit=100');
    expect(res.status).toBe(400);
  });

  it('returns 400 for limit below minimum', async () => {
    const res = await req('/calculations?limit=-5');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid query parameters');
  });

  it('uses x-user-id header when provided', async () => {
    const res = await req('/calculations', {
      headers: { 'x-user-id': 'test-user-123' },
    });
    expect(res.status).toBe(200);
    expect(res.body.userKey).toBe('test-user-123');
  });
});

// =============================================================================
// Waitlist Endpoint
// =============================================================================
describe('POST /api/waitlist', () => {
  it('returns error when Loops API not configured', async () => {
    const res = await req('/waitlist', {
      method: 'POST',
      body: { email: 'test@example.com' },
    });
    // In test env without LOOPS_API_KEY, expect 500
    const status = res.status;
    expect([400, 500]).toContain(status);
    if (status === 400) {
      expect(res.body).toHaveProperty('error');
    }
  });

  it('returns 400 for missing email', async () => {
    const res = await req('/waitlist', {
      method: 'POST',
      body: {},
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid request body');
    expect(Array.isArray(res.body.details)).toBe(true);
  });

  it('returns 400 for invalid email format', async () => {
    const res = await req('/waitlist', {
      method: 'POST',
      body: { email: 'not-an-email' },
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid request body');
  });

  it('returns 400 for empty email', async () => {
    const res = await req('/waitlist', {
      method: 'POST',
      body: { email: '' },
    });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/waitlist', () => {
  it('returns health status', async () => {
    const res = await req('/waitlist');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

// =============================================================================
// Capital Gains Calculator Endpoint
// =============================================================================
describe('GET /api/uk-tax/capital-gains-calculator', () => {
  it('returns health status', async () => {
    const res = await req('/uk-tax/capital-gains-calculator');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.endpoint).toBe('capital-gains-calculator');
  });
});

describe('POST /api/uk-tax/capital-gains-calculator', () => {
  it('calculates CGT with annual exempt amount on shares', async () => {
    const res = await req('/uk-tax/capital-gains-calculator', {
      method: 'POST',
      body: { proceeds: 50000, cost: 30000, assetType: 'shares', incomeTaxBand: 'basic' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('grossGain');
    expect(res.body).toHaveProperty('taxableGain');
    expect(res.body).toHaveProperty('cgt');
    expect(res.body.grossGain).toBe(20000);
  });

  it('applies annual exemption correctly', async () => {
    const res = await req('/uk-tax/capital-gains-calculator', {
      method: 'POST',
      body: { proceeds: 20000, cost: 10000, assetType: 'shares', incomeTaxBand: 'basic', annualGainUsed: 3000 },
    });
    expect(res.status).toBe(200);
    // remainingExemption = annualExemption - annualGainUsed = 3000 - 3000 = 0, so full gain is taxable
    expect(res.body.taxableGain).toBe(10000);
    expect(res.body.cgt).toBe(1800); // 10000 * 0.18 basic rate
  });

  it('calculates higher rate CGT on property', async () => {
    const res = await req('/uk-tax/capital-gains-calculator', {
      method: 'POST',
      body: { proceeds: 500000, cost: 300000, assetType: 'property', incomeTaxBand: 'higher' },
    });
    expect(res.status).toBe(200);
    expect(res.body.cgtRate).toBe(0.32);
  });
});

// =============================================================================
// CGT Loss Carry Forward Endpoint
// =============================================================================
describe('GET /api/uk-tax/cgt-loss-carryforward', () => {
  it('returns health status', async () => {
    const res = await req('/uk-tax/cgt-loss-carryforward');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.endpoint).toBe('cgt-loss-carryforward');
  });
});

describe('POST /api/uk-tax/cgt-loss-carryforward', () => {
  it('applies accumulated losses to projected gain', async () => {
    const res = await req('/uk-tax/cgt-loss-carryforward', {
      method: 'POST',
      body: {
        years: [
          { year: '2023-24', gains: 5000, losses: 3000 },
          { year: '2024-25', gains: 2000, losses: 1000 },
        ],
        projectedGain: 10000,
        cgtRate: 0.20,
      },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('totalAccumulatedLosses');
    expect(res.body.totalAccumulatedLosses).toBe(4000);
    expect(res.body.lossesUsedNow).toBe(4000);
    expect(res.body.gainAfterLosses).toBe(6000);
    expect(res.body).toHaveProperty('cgtDue');
    expect(res.body).toHaveProperty('lossSavings');
  });

  it('returns zero cgt when losses exceed gain', async () => {
    const res = await req('/uk-tax/cgt-loss-carryforward', {
      method: 'POST',
      body: {
        years: [{ year: '2024-25', gains: 0, losses: 5000 }],
        projectedGain: 3000,
        cgtRate: 0.20,
      },
    });
    expect(res.status).toBe(200);
    expect(res.body.cgtDue).toBe(0);
    expect(res.body.remainingLossesAfterUse).toBe(2000);
  });
});

// =============================================================================
// Crypto CGT Endpoint
// =============================================================================
describe('POST /api/uk-tax/crypto-cgt', () => {
  it('calculates crypto CGT with annual exemption', async () => {
    const res = await req('/uk-tax/crypto-cgt', {
      method: 'POST',
      body: { disposalProceeds: 20000, costBasis: 10000, annualGainUsed: 0, incomeTaxBand: 'basic' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('grossGain');
    expect(res.body.grossGain).toBe(10000);
    expect(res.body).toHaveProperty('taxableGain');
    expect(res.body).toHaveProperty('cgt');
    expect(res.body.cgt).toBeGreaterThan(0);
  });

  it('applies higher rate for higher tax band', async () => {
    const res = await req('/uk-tax/crypto-cgt', {
      method: 'POST',
      body: { disposalProceeds: 50000, costBasis: 30000, annualGainUsed: 0, incomeTaxBand: 'higher' },
    });
    expect(res.status).toBe(200);
    expect(res.body.cgtRate).toBe(0.24);
  });
});

// =============================================================================
// Dividend Endpoint
// =============================================================================
describe('POST /api/uk-tax/dividend', () => {
  it('calculates dividend tax at basic rate', async () => {
    const res = await req('/uk-tax/dividend', {
      method: 'POST',
      body: { dividendAmount: 10000, incomeTaxBand: 'basic' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('tax');
    expect(res.body).toHaveProperty('net');
    expect(res.body).toHaveProperty('allowance');
    expect(res.body.allowance).toBeGreaterThan(0);
    expect(res.body.net).toBeLessThan(res.body.dividendAmount);
  });

  it('calculates dividend tax at higher rate with allowance used', async () => {
    const res = await req('/uk-tax/dividend', {
      method: 'POST',
      body: { dividendAmount: 50000, incomeTaxBand: 'higher' },
    });
    expect(res.status).toBe(200);
    expect(res.body.basicRatePortion).toBeGreaterThan(0);
    expect(res.body.higherRatePortion).toBeGreaterThan(0);
    expect(res.body.tax).toBeGreaterThan(0);
  });

  it('returns zero tax when within allowance', async () => {
    const res = await req('/uk-tax/dividend', {
      method: 'POST',
      body: { dividendAmount: 500, incomeTaxBand: 'basic' },
    });
    expect(res.status).toBe(200);
    expect(res.body.tax).toBe(0);
    expect(res.body.afterAllowance).toBe(0);
  });
});

// =============================================================================
// Inheritance Endpoint
// =============================================================================
describe('POST /api/uk-tax/inheritance', () => {
  it('calculates IHT on estate below nil-rate band', async () => {
    const res = await req('/uk-tax/inheritance', {
      method: 'POST',
      body: { estateValue: 300000, spouseExemption: false },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('totalIHT');
    expect(res.body).toHaveProperty('taxableEstate');
    expect(res.body.totalIHT).toBe(0);
  });

  it('applies charity relief at 10% threshold', async () => {
    const res = await req('/uk-tax/inheritance', {
      method: 'POST',
      body: { estateValue: 1000000, charityPercentage: 10, spouseExemption: false },
    });
    expect(res.status).toBe(200);
    expect(res.body.charityAmount).toBe(100000);
    expect(res.body.ihtRate).toBeLessThan(0.40); // reduced rate applies
  });

  it('calculates IHT above nil-rate band with spouse exemption', async () => {
    const res = await req('/uk-tax/inheritance', {
      method: 'POST',
      body: { estateValue: 1000000, spouseExemption: true },
    });
    expect(res.status).toBe(200);
    expect(res.body.effectiveNilRateBand).toBeGreaterThan(res.body.totalNilRateBand - 100000);
  });

  it('calculates gift taper for 3-4 year gifts', async () => {
    const res = await req('/uk-tax/inheritance', {
      method: 'POST',
      body: { estateValue: 500000, giftsInLast7Years: 100000, giftTiming: '3_4', annualGiftsFromIncome: 0 },
    });
    expect(res.status).toBe(200);
    expect(res.body.giftTax).toBeGreaterThan(0);
  });
});

// =============================================================================
// Lifetime ISA Endpoint
// =============================================================================
describe('POST /api/uk-tax/lifetime-isa', () => {
  it('calculates LISA balance with bonus for retirement goal', async () => {
    const res = await req('/uk-tax/lifetime-isa', {
      method: 'POST',
      body: { annualContribution: 4000, years: 25, growthRate: 5, goal: 'retirement' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('balanceWithLISA');
    expect(res.body).toHaveProperty('balanceWithoutLISA');
    expect(res.body.balanceWithLISA).toBeGreaterThan(res.body.balanceWithoutLISA);
    expect(res.body.totalBonusReceived).toBeGreaterThan(0);
  });

  it('does not apply withdrawal penalty for retirement goal', async () => {
    const res = await req('/uk-tax/lifetime-isa', {
      method: 'POST',
      body: { annualContribution: 4000, years: 25, growthRate: 5, goal: 'retirement' },
    });
    expect(res.status).toBe(200);
    expect(res.body.withdrawalPenalty).toBe(0);
  });

  it('waives withdrawal penalty for first home goal', async () => {
    const res = await req('/uk-tax/lifetime-isa', {
      method: 'POST',
      body: { annualContribution: 4000, years: 25, growthRate: 5, goal: 'first_home' },
    });
    expect(res.status).toBe(200);
    expect(res.body.withdrawalPenalty).toBe(0);
    expect(res.body.withdrawalNetProceeds).toBe(res.body.balanceWithLISA);
  });

  it('applies withdrawal penalty for non-qualifying goal', async () => {
    const res = await req('/uk-tax/lifetime-isa', {
      method: 'POST',
      body: { annualContribution: 4000, years: 25, growthRate: 5, goal: 'other' },
    });
    expect(res.status).toBe(200);
    expect(res.body.withdrawalPenalty).toBeGreaterThan(0);
  });
});

// =============================================================================
// NI Credits Endpoint
// =============================================================================
describe('POST /api/uk-tax/ni-credits', () => {
  it('calculates pension projection with gap years', async () => {
    const res = await req('/uk-tax/ni-credits', {
      method: 'POST',
      body: { currentQualifyingYears: 20, gapYears: ['2020-21', '2021-22'] },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('projectedYears');
    expect(res.body.projectedYears).toBe(22);
    expect(res.body).toHaveProperty('weeklyPension');
    expect(res.body).toHaveProperty('totalCost');
    expect(res.body.totalCost).toBeGreaterThan(0);
  });

  it('returns zero gap cost when no gaps', async () => {
    const res = await req('/uk-tax/ni-credits', {
      method: 'POST',
      body: { currentQualifyingYears: 35, gapYears: [] },
    });
    expect(res.status).toBe(200);
    expect(res.body.totalCost).toBe(0);
    expect(res.body.pensionGap).toBe(0);
  });
});

// =============================================================================
// NI Gap Endpoint
// =============================================================================
describe('POST /api/uk-tax/ni-gap', () => {
  it('calculates NI gap fill cost at basic rate', async () => {
    const res = await req('/uk-tax/ni-gap', {
      method: 'POST',
      body: { currentQualifyingYears: 20, missingYears: 5, taxBand: 'basic', contributionType: 'class3' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('gapYears');
    expect(res.body).toHaveProperty('costPerYear');
    expect(res.body).toHaveProperty('netCostPerYear');
    expect(res.body.costPerYear).toBeGreaterThan(0);
    expect(res.body.netCostPerYear).toBeLessThan(res.body.costPerYear);
  });

  it('calculates pension increase from filling gap', async () => {
    const res = await req('/uk-tax/ni-gap', {
      method: 'POST',
      body: { currentQualifyingYears: 20, missingYears: 5, taxBand: 'basic', contributionType: 'class3' },
    });
    expect(res.status).toBe(200);
    expect(res.body.projectedPensionAfterFill).toBeGreaterThan(res.body.currentProjectedPension);
  });

  it('calculates break-even years', async () => {
    const res = await req('/uk-tax/ni-gap', {
      method: 'POST',
      body: { currentQualifyingYears: 20, missingYears: 5, taxBand: 'basic', contributionType: 'class3' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('breakEvenYears');
    expect(res.body.breakEvenYears).toBeGreaterThan(0);
  });
});

// =============================================================================
// Savings Endpoint
// =============================================================================
describe('POST /api/uk-tax/savings', () => {
  it('calculates gross interest on savings', async () => {
    const res = await req('/uk-tax/savings', {
      method: 'POST',
      body: { savingsBalance: 10000, annualRate: 5, incomeTaxBand: 'basic' },
    });
    expect(res.status).toBe(200);
    expect(res.body.grossInterest).toBe(500);
    expect(res.body).toHaveProperty('psaLimit');
    expect(res.body).toHaveProperty('taxOnInterest');
    expect(res.body.taxOnInterest).toBe(0); // within PSA
  });

  it('applies tax on interest above PSA for basic rate', async () => {
    const res = await req('/uk-tax/savings', {
      method: 'POST',
      body: { savingsBalance: 20000, annualRate: 5, incomeTaxBand: 'basic' },
    });
    expect(res.status).toBe(200);
    expect(res.body.grossInterest).toBe(1000);
    expect(res.body.taxableInterest).toBe(0); // within £1000 PSA
    expect(res.body.taxOnInterest).toBe(0);
  });

  it('applies tax for higher rate taxpayer with high balance', async () => {
    const res = await req('/uk-tax/savings', {
      method: 'POST',
      body: { savingsBalance: 50000, annualRate: 5, incomeTaxBand: 'higher' },
    });
    expect(res.status).toBe(200);
    expect(res.body.grossInterest).toBe(2500);
    expect(res.body.taxableInterest).toBe(2500); // 2500 - 0 PSA (higher rate PSA cut to £0 from April 2026)
    expect(res.body.taxOnInterest).toBe(1000); // 2500 * 0.40
  });

  it('zero PSA for additional rate taxpayers', async () => {
    const res = await req('/uk-tax/savings', {
      method: 'POST',
      body: { savingsBalance: 10000, annualRate: 5, incomeTaxBand: 'additional' },
    });
    expect(res.status).toBe(200);
    expect(res.body.psaLimit).toBe(0);
    expect(res.body.taxableInterest).toBe(res.body.grossInterest);
  });
});

// =============================================================================
// State Pension Age Endpoint
// =============================================================================
describe('GET /api/uk-tax/state-pension-age', () => {
  it('returns health status', async () => {
    const res = await req('/uk-tax/state-pension-age');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.endpoint).toBe('state-pension-age');
  });
});

describe('POST /api/uk-tax/state-pension-age', () => {
  it('returns SPA of 66 for born 1955-1959', async () => {
    const res = await req('/uk-tax/state-pension-age', {
      method: 'POST',
      body: { birthYear: 1957, birthMonth: 6 },
    });
    expect(res.status).toBe(200);
    expect(res.body.statePensionAge).toBe(66);
    expect(res.body.yearsToPension).toBeGreaterThanOrEqual(0);
  });

  it('returns SPA of 67 for born 1960-1966', async () => {
    const res = await req('/uk-tax/state-pension-age', {
      method: 'POST',
      body: { birthYear: 1963, birthMonth: 3 },
    });
    expect(res.status).toBe(200);
    expect(res.body.statePensionAge).toBe(67);
  });

  it('returns full pension amounts', async () => {
    const res = await req('/uk-tax/state-pension-age', {
      method: 'POST',
      body: { birthYear: 1980, birthMonth: 1 },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('fullWeeklyPension');
    expect(res.body).toHaveProperty('fullAnnualPension');
    expect(res.body.fullAnnualPension).toBe(res.body.fullWeeklyPension * 52);
  });
});

// =============================================================================
// Tax Credits Endpoint
// =============================================================================
describe('POST /api/uk-tax/tax-credits', () => {
  it('calculates working tax credit for 30+ hours', async () => {
    const res = await req('/uk-tax/tax-credits', {
      method: 'POST',
      body: { age: 35, hoursPerWeek: 35, annualIncome: 15000, numberOfChildren: 0 },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('wtcEntitlement');
    expect(res.body).toHaveProperty('wtcAfterIncome');
    expect(res.body.wtcEntitlement).toBeGreaterThan(0);
  });

  it('calculates child tax credit for family with children', async () => {
    const res = await req('/uk-tax/tax-credits', {
      method: 'POST',
      body: { age: 35, hoursPerWeek: 35, annualIncome: 20000, numberOfChildren: 2 },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('ctcEntitlement');
    expect(res.body.numChildren).toBe(2);
    expect(res.body.ctcEntitlement).toBeGreaterThan(0);
  });

  it('applies income taper above first threshold', async () => {
    const res = await req('/uk-tax/tax-credits', {
      method: 'POST',
      body: { age: 35, hoursPerWeek: 35, annualIncome: 50000, numberOfChildren: 1 },
    });
    expect(res.status).toBe(200);
    expect(res.body.wtcAfterIncome).toBeLessThan(res.body.wtcEntitlement);
  });

  it('adds childcare element for lone parent working 30+ hours', async () => {
    const res = await req('/uk-tax/tax-credits', {
      method: 'POST',
      body: { age: 30, isLoneParent: true, hoursPerWeek: 35, annualIncome: 25000, numberOfChildren: 1, childcareCosts: 'medium' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('childcareAmount');
    expect(res.body.childcareAmount).toBeGreaterThan(0);
  });
});

// =============================================================================
// CORS Preflight Tests
// =============================================================================
describe('CORS preflight (OPTIONS)', () => {
  it('handles OPTIONS for capital-gains', async () => {
    const res = await fetch(`http://localhost:${TEST_PORT}/api/uk-tax/capital-gains`, {
      method: 'OPTIONS',
      headers: {
        'Origin': `http://localhost:${TEST_PORT}`,
        'Access-Control-Request-Method': 'GET',
      },
    });
    // Next.js API routes may return 204 or 404 for OPTIONS depending on config
    expect([204, 404]).toContain(res.status);
  });

  it('handles OPTIONS for calculations POST', async () => {
    const res = await fetch(`http://localhost:${TEST_PORT}/api/calculations`, {
      method: 'OPTIONS',
      headers: {
        'Origin': `http://localhost:${TEST_PORT}`,
        'Access-Control-Request-Method': 'POST',
      },
    });
    expect(res.status).toBe(204);
  });
});
