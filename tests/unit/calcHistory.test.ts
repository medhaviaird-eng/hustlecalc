import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  saveCalculation,
  getCalculations,
  getCalculationById,
  deleteCalculation,
  generateId,
  type CalculationRecord,
} from '@/lib/calcHistory';

// =============================================================================
// generateId tests
// =============================================================================

describe('generateId', () => {
  it('generates unique IDs', () => {
    const id1 = generateId();
    const id2 = generateId();
    expect(id1).not.toBe(id2);
  });

  it('generates ID with expected format', () => {
    const id = generateId();
    expect(id).toMatch(/^calc_\d+_[a-z0-9]+$/);
  });

  it('generates ID that starts with calc_', () => {
    const id = generateId();
    expect(id.startsWith('calc_')).toBe(true);
  });

  it('generates different IDs on rapid calls', () => {
    const ids = new Set();
    for (let i = 0; i < 100; i++) {
      ids.add(generateId());
    }
    // All 100 should be unique
    expect(ids.size).toBe(100);
  });
});

// =============================================================================
// saveCalculation tests
// =============================================================================

describe('saveCalculation', () => {
  // Use unique user keys to avoid state pollution
  const uniqueUser = `test-user-${Date.now()}`;

  afterEach(() => {
    // Clean up test data
    const records = getCalculations(uniqueUser, 100);
    for (const record of records) {
      deleteCalculation(uniqueUser, record.id);
    }
  });

  it('saves a calculation record', () => {
    const record = saveCalculation(uniqueUser, {
      calculatorSlug: 'mortgage',
      inputs: { amount: 250000, rate: 5.5 },
      results: { monthly: 1418, total: 510480 },
    });

    expect(record.id).toBeDefined();
    expect(record.calculatorSlug).toBe('mortgage');
    expect(record.inputs.amount).toBe(250000);
    expect(record.results.monthly).toBe(1418);
    expect(record.createdAt).toBeDefined();
  });

  it('generates unique ID for each saved record', () => {
    const record1 = saveCalculation(uniqueUser, {
      calculatorSlug: 'mortgage',
      inputs: { amount: 100 },
      results: { result: 100 },
    });
    const record2 = saveCalculation(uniqueUser, {
      calculatorSlug: 'mortgage',
      inputs: { amount: 200 },
      results: { result: 200 },
    });

    expect(record1.id).not.toBe(record2.id);
  });

  it('sets createdAt timestamp', () => {
    const before = Date.now();
    const record = saveCalculation(uniqueUser, {
      calculatorSlug: 'test',
      inputs: {},
      results: {},
    });
    const after = Date.now();

    expect(record.createdAt).toBeGreaterThanOrEqual(before);
    expect(record.createdAt).toBeLessThanOrEqual(after);
  });

  it('saves calculation that can be retrieved', () => {
    const saved = saveCalculation(uniqueUser, {
      calculatorSlug: 'retirement',
      inputs: { age: 30, savings: 50000 },
      results: { target: 1000000 },
    });

    const retrieved = getCalculationById(uniqueUser, saved.id);
    expect(retrieved).not.toBeNull();
    expect(retrieved?.calculatorSlug).toBe('retirement');
    expect(retrieved?.inputs.age).toBe(30);
  });
});

// =============================================================================
// getCalculations tests
// =============================================================================

describe('getCalculations', () => {
  const uniqueUser = `get-calc-user-${Date.now()}`;

  afterEach(() => {
    const records = getCalculations(uniqueUser, 100);
    for (const record of records) {
      deleteCalculation(uniqueUser, record.id);
    }
  });

  it('returns empty array for new user', () => {
    const calculations = getCalculations(`new-user-${Date.now()}`);
    expect(calculations).toEqual([]);
  });

  it('returns all saved calculations', () => {
    saveCalculation(uniqueUser, {
      calculatorSlug: 'calc1',
      inputs: { a: 1 },
      results: { r: 1 },
    });
    saveCalculation(uniqueUser, {
      calculatorSlug: 'calc2',
      inputs: { b: 2 },
      results: { r: 2 },
    });

    const calculations = getCalculations(uniqueUser);
    expect(calculations.length).toBe(2);
  });

  it('returns newest first', () => {
    const calc1 = saveCalculation(uniqueUser, {
      calculatorSlug: 'first',
      inputs: {},
      results: {},
    });
    const calc2 = saveCalculation(uniqueUser, {
      calculatorSlug: 'second',
      inputs: {},
      results: {},
    });

    const calculations = getCalculations(uniqueUser);
    expect(calculations[0].id).toBe(calc2.id);
    expect(calculations[1].id).toBe(calc1.id);
  });

  it('respects limit parameter', () => {
    for (let i = 0; i < 5; i++) {
      saveCalculation(uniqueUser, {
        calculatorSlug: `calc${i}`,
        inputs: {},
        results: {},
      });
    }

    const calculations = getCalculations(uniqueUser, 2);
    expect(calculations.length).toBe(2);
  });

  it('defaults to limit of 20', () => {
    for (let i = 0; i < 25; i++) {
      saveCalculation(uniqueUser, {
        calculatorSlug: `calc${i}`,
        inputs: {},
        results: {},
      });
    }

    const calculations = getCalculations(uniqueUser);
    expect(calculations.length).toBe(20);
  });
});

// =============================================================================
// getCalculationById tests
// =============================================================================

describe('getCalculationById', () => {
  const uniqueUser = `get-by-id-user-${Date.now()}`;

  afterEach(() => {
    const records = getCalculations(uniqueUser, 100);
    for (const record of records) {
      deleteCalculation(uniqueUser, record.id);
    }
  });

  it('returns null for non-existent ID', () => {
    const result = getCalculationById(uniqueUser, 'non-existent-id');
    expect(result).toBeNull();
  });

  it('returns correct calculation by ID', () => {
    const saved = saveCalculation(uniqueUser, {
      calculatorSlug: 'specific',
      inputs: { target: 'value' },
      results: { output: 123 },
    });

    const result = getCalculationById(uniqueUser, saved.id);
    expect(result).not.toBeNull();
    expect(result?.calculatorSlug).toBe('specific');
    expect(result?.inputs.target).toBe('value');
    expect(result?.results.output).toBe(123);
  });

  it('returns null for different user', () => {
    const saved = saveCalculation(uniqueUser, {
      calculatorSlug: 'private',
      inputs: {},
      results: {},
    });

    const result = getCalculationById(`different-user-${Date.now()}`, saved.id);
    expect(result).toBeNull();
  });
});

// =============================================================================
// deleteCalculation tests
// =============================================================================

describe('deleteCalculation', () => {
  const uniqueUser = `delete-user-${Date.now()}`;

  afterEach(() => {
    const records = getCalculations(uniqueUser, 100);
    for (const record of records) {
      deleteCalculation(uniqueUser, record.id);
    }
  });

  it('returns false for non-existent ID', () => {
    const result = deleteCalculation(uniqueUser, 'non-existent-id');
    expect(result).toBe(false);
  });

  it('deletes existing calculation', () => {
    const saved = saveCalculation(uniqueUser, {
      calculatorSlug: 'to-delete',
      inputs: {},
      results: {},
    });

    const result = deleteCalculation(uniqueUser, saved.id);
    expect(result).toBe(true);

    const retrieved = getCalculationById(uniqueUser, saved.id);
    expect(retrieved).toBeNull();
  });

  it('only deletes the specified calculation', () => {
    const calc1 = saveCalculation(uniqueUser, {
      calculatorSlug: 'keep-1',
      inputs: {},
      results: {},
    });
    const calc2 = saveCalculation(uniqueUser, {
      calculatorSlug: 'delete-me',
      inputs: {},
      results: {},
    });
    const calc3 = saveCalculation(uniqueUser, {
      calculatorSlug: 'keep-2',
      inputs: {},
      results: {},
    });

    deleteCalculation(uniqueUser, calc2.id);

    const calculations = getCalculations(uniqueUser);
    expect(calculations.length).toBe(2);
    expect(calculations.find(c => c.id === calc1.id)).toBeDefined();
    expect(calculations.find(c => c.id === calc3.id)).toBeDefined();
  });

  it('returns false for different user', () => {
    const saved = saveCalculation(uniqueUser, {
      calculatorSlug: 'private',
      inputs: {},
      results: {},
    });

    const result = deleteCalculation(`different-user-${Date.now()}`, saved.id);
    expect(result).toBe(false);

    // Original user's calculation should still exist
    const retrieved = getCalculationById(uniqueUser, saved.id);
    expect(retrieved).not.toBeNull();
  });
});

// =============================================================================
// Edge cases and integration
// =============================================================================

describe('calcHistory edge cases', () => {
  const uniqueUser = `edge-case-user-${Date.now()}`;

  afterEach(() => {
    const records = getCalculations(uniqueUser, 100);
    for (const record of records) {
      deleteCalculation(uniqueUser, record.id);
    }
  });

  it('handles empty inputs and results', () => {
    const saved = saveCalculation(uniqueUser, {
      calculatorSlug: 'empty',
      inputs: {},
      results: {},
    });

    const retrieved = getCalculationById(uniqueUser, saved.id);
    expect(retrieved).not.toBeNull();
    expect(retrieved?.inputs).toEqual({});
    expect(retrieved?.results).toEqual({});
  });

  it('handles complex nested objects in inputs', () => {
    const complexInputs = {
      personal: {
        name: 'John',
        addresses: [
          { city: 'London', postcodes: ['SW1', 'EC1'] },
          { city: 'Manchester', postcodes: ['M1'] },
        ],
      },
      calculations: {
        mortgage: { principal: 250000, rates: [5.5, 5.25, 5.0] },
      },
    };

    const saved = saveCalculation(uniqueUser, {
      calculatorSlug: 'complex',
      inputs: complexInputs as Record<string, unknown>,
      results: { output: 'complex' },
    });

    const retrieved = getCalculationById(uniqueUser, saved.id);
    expect(retrieved).not.toBeNull();
    expect(retrieved?.inputs).toEqual(complexInputs);
  });

  it('limits stored calculations to 50 per user', () => {
    // Save more than 50 calculations
    for (let i = 0; i < 60; i++) {
      saveCalculation(uniqueUser, {
        calculatorSlug: `calc-${i}`,
        inputs: { index: i },
        results: { index: i },
      });
    }

    const calculations = getCalculations(uniqueUser, 100);
    expect(calculations.length).toBe(50);

    // Newest should be first
    expect(calculations[0].inputs.index).toBe(59);
  });

  it('CalculationRecord interface is correctly typed', () => {
    const record: CalculationRecord = {
      id: 'test-id',
      calculatorSlug: 'mortgage',
      inputs: { amount: 250000 },
      results: { monthly: 1418 },
      createdAt: Date.now(),
    };

    expect(record.id).toBe('test-id');
    expect(record.calculatorSlug).toBe('mortgage');
    expect(record.inputs.amount).toBe(250000);
  });
});