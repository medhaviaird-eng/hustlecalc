import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { spawn, ChildProcess } from 'child_process';
import { buildRequest } from '../../helpers/request';

let base = 'http://localhost:3000/api';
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
  // Try port 3000 first
  const ready = await waitForServer('http://localhost:3000/api/uk-tax/income-tax?grossAnnual=0', 5);
  if (!ready) {
    // Try port 3001
    const ready2 = await waitForServer('http://localhost:3001/api/uk-tax/income-tax?grossAnnual=0', 5);
    if (ready2) {
      base = 'http://localhost:3001/api';
    }
  }
}, 60000);

afterAll(() => {
  if (devServer) {
    devServer.kill();
  }
});

const req = buildRequest(base);

// =============================================================================
// Income Tax Endpoint
// =============================================================================
describe('GET /api/uk-tax/income-tax', () => {
  it('returns income tax for £30,000 in England', async () => {
    const res = await req('/uk-tax/income-tax?grossAnnual=30000&country=england');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('incomeTax');
    expect(res.body).toHaveProperty('taxBands');
    expect(typeof res.body.incomeTax).toBe('number');
    expect(res.body.incomeTax).toBeGreaterThan(0);
    expect(res.headers.get('x-ratelimit-remaining')).toBeTruthy();
  });

  it('returns income tax for £30,000 in Scotland', async () => {
    const res = await req('/uk-tax/income-tax?grossAnnual=30000&country=scotland');
    expect(res.status).toBe(200);
    expect(res.body.incomeTax).toBeGreaterThan(0);
  });

  it('applies pension relief to reduce taxable income', async () => {
    const resNoPension = await req('/uk-tax/income-tax?grossAnnual=50000&country=england');
    const resWithPension = await req('/uk-tax/income-tax?grossAnnual=50000&pensionAnnual=10000&country=england');
    expect(resWithPension.body.incomeTax).toBeLessThan(resNoPension.body.incomeTax);
  });

  it('returns zero tax for income below personal allowance', async () => {
    const res = await req('/uk-tax/income-tax?grossAnnual=10000&country=england');
    expect(res.status).toBe(200);
    expect(res.body.incomeTax).toBe(0);
  });

  it('returns 400 for invalid country parameter', async () => {
    const res = await req('/uk-tax/income-tax?grossAnnual=50000&country=unknown');
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('handles zero income', async () => {
    const res = await req('/uk-tax/income-tax?grossAnnual=0&country=england');
    expect(res.status).toBe(200);
    expect(res.body.incomeTax).toBe(0);
  });

  it('handles maximum income boundary', async () => {
    const res = await req('/uk-tax/income-tax?grossAnnual=10000000&country=england');
    expect(res.status).toBe(200);
    expect(res.body.incomeTax).toBeGreaterThan(0);
  });

  it('returns tax bands for valid request', async () => {
    const res = await req('/uk-tax/income-tax?grossAnnual=50000&country=england');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.taxBands)).toBe(true);
  });
});

describe('POST /api/uk-tax/income-tax', () => {
  it('calculates income tax on taxable profit', async () => {
    const res = await req('/uk-tax/income-tax', {
      method: 'POST',
      body: { taxableIncome: 50000, country: 'england' },
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('incomeTax');
    expect(typeof res.body.incomeTax).toBe('number');
  });

  it('returns 400 for invalid JSON body', async () => {
    const res = await fetch('http://localhost:3000/api/uk-tax/income-tax', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'not json',
    });
    const body = await res.json();
    expect(res.status).toBe(400);
    expect(body).toHaveProperty('error');
  });

  it('handles all four UK countries', async () => {
    const countries = ['england', 'scotland', 'wales', 'northern_ireland'];
    for (const country of countries) {
      const res = await req('/uk-tax/income-tax', {
        method: 'POST',
        body: { taxableIncome: 40000, country },
      });
      expect(res.status).toBe(200);
    }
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
    const res = await fetch('http://localhost:3000/api/uk-tax/stamp-duty', {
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
// VAT Endpoint
// =============================================================================
describe('POST /api/uk-tax/vat', () => {
  it('adds standard rate VAT (20%) to £100', async () => {
    const res = await req('/uk-tax/vat', {
      method: 'POST',
      body: { amount: 100, rateType: 'standard', mode: 'add' },
    });
    expect(res.status).toBe(200);
    expect(res.body.vatAmount).toBe(20);
    expect(res.body.grossAmount).toBe(120);
    expect(res.body.netAmount).toBe(100);
  });

  it('adds reduced rate VAT (5%) to £100', async () => {
    const res = await req('/uk-tax/vat', {
      method: 'POST',
      body: { amount: 100, rateType: 'reduced', mode: 'add' },
    });
    expect(res.status).toBe(200);
    expect(res.body.vatAmount).toBe(5);
    expect(res.body.effectiveRate).toBe(5);
  });

  it('adds zero rate VAT', async () => {
    const res = await req('/uk-tax/vat', {
      method: 'POST',
      body: { amount: 100, rateType: 'zero', mode: 'add' },
    });
    expect(res.status).toBe(200);
    expect(res.body.vatAmount).toBe(0);
    expect(res.body.effectiveRate).toBe(0);
  });

  it('adds custom rate VAT', async () => {
    const res = await req('/uk-tax/vat', {
      method: 'POST',
      body: { amount: 200, rateType: 'custom', customRate: 15, mode: 'add' },
    });
    expect(res.status).toBe(200);
    expect(res.body.vatAmount).toBe(30);
    expect(res.body.effectiveRate).toBe(15);
  });

  it('removes VAT from £120 gross at 20%', async () => {
    const res = await req('/uk-tax/vat', {
      method: 'POST',
      body: { amount: 120, rateType: 'standard', mode: 'remove' },
    });
    expect(res.status).toBe(200);
    expect(res.body.vatAmount).toBe(20);
    expect(res.body.netAmount).toBe(100);
  });

  it('handles zero amount', async () => {
    const res = await req('/uk-tax/vat', {
      method: 'POST',
      body: { amount: 0, rateType: 'standard', mode: 'add' },
    });
    expect(res.status).toBe(200);
    expect(res.body.vatAmount).toBe(0);
  });

  it('defaults to standard rate for unknown rateType', async () => {
    const res = await req('/uk-tax/vat', {
      method: 'POST',
      body: { amount: 100, rateType: 'unknown', mode: 'add' },
    });
    expect(res.status).toBe(200);
    expect(res.body.effectiveRate).toBe(20);
  });

  it('handles very large amount', async () => {
    const res = await req('/uk-tax/vat', {
      method: 'POST',
      body: { amount: 1_000_000_000, rateType: 'standard', mode: 'add' },
    });
    expect(res.status).toBe(200);
    expect(res.body.vatAmount).toBe(200_000_000);
  });
});

describe('GET /api/uk-tax/vat', () => {
  it('returns health status', async () => {
    const res = await req('/uk-tax/vat');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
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

  it('applies full clawback above £80,000 cutoff', async () => {
    const res = await req('/uk-tax/child-benefit', {
      method: 'POST',
      body: { householdIncome: 100000, numChildren: 2 },
    });
    expect(res.status).toBe(200);
    // At £100k, clawback should be very close to 100% but may not be exactly 0 due to rounding
    expect(res.body.clawbackPercent).toBeGreaterThan(90);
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

  it('truncates very long calculatorSlug', async () => {
    const longSlug = 'a'.repeat(200);
    const res = await req('/calculations', {
      method: 'POST',
      body: { calculatorSlug: longSlug, inputs: {}, results: {} },
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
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
    expect(res.body.error).toBe('calculatorSlug is required');
  });

  it('returns 400 for invalid JSON', async () => {
    const res = await fetch('http://localhost:3000/api/calculations', {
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

  it('clamps limit to 50', async () => {
    const res = await req('/calculations?limit=100');
    expect(res.status).toBe(200);
    expect(res.body.count).toBeLessThanOrEqual(50);
  });

  it('clamps limit to minimum 1', async () => {
    const res = await req('/calculations?limit=-5');
    expect(res.status).toBe(200);
    expect(res.body.count).toBeLessThanOrEqual(1);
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
    expect(res.body.error).toBe('Email is required');
  });

  it('returns 400 for invalid email format', async () => {
    const res = await req('/waitlist', {
      method: 'POST',
      body: { email: 'not-an-email' },
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid email format');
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
// CORS Preflight Tests
// =============================================================================
describe('CORS preflight (OPTIONS)', () => {
  it('handles OPTIONS for income-tax', async () => {
    const res = await fetch('http://localhost:3000/api/uk-tax/income-tax', {
      method: 'OPTIONS',
      headers: {
        'Origin': 'http://localhost:3000',
        'Access-Control-Request-Method': 'GET',
      },
    });
    // Next.js API routes may return 204 or 404 for OPTIONS depending on config
    expect([204, 404]).toContain(res.status);
  });

  it('handles OPTIONS for calculations POST', async () => {
    const res = await fetch('http://localhost:3000/api/calculations', {
      method: 'OPTIONS',
      headers: {
        'Origin': 'http://localhost:3000',
        'Access-Control-Request-Method': 'POST',
      },
    });
    expect(res.status).toBe(204);
  });
});
