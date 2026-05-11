/**
 * Validation utility functions for GrindStack calculators
 */

export function clampNumber(value: number, min?: number, max?: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return min ?? 0;
  }
  let result = value;
  if (min !== undefined) result = Math.max(min, result);
  if (max !== undefined) result = Math.min(max, result);
  return result;
}

export function parseNumber(value: string, defaultValue: number = 0): number {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? defaultValue : parsed;
}

// Type guard for safe number parsing
export function isValidNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function validateAge(age: number): number {
  return clampNumber(age, 0, 120);
}

export function validateCurrency(amount: number, max: number = 100_000_000_000): number {
  // Guard against non-finite values (Infinity, -Infinity) before clamping
  if (!Number.isFinite(amount)) return 0;
  return clampNumber(Math.max(0, amount), 0, max);
}

export function validatePercentage(value: number): number {
  return clampNumber(Math.max(0, value), 0, 100);
}

export function validatePositiveNumber(value: number, max: number = 1_000_000_000): number {
  // Clamp to [0, max] range to prevent calculation overflow
  // Default max of 1 billion prevents extreme values while allowing realistic inputs
  return clampNumber(value, 0, max);
}
