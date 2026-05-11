/**
 * Financial number formatting utilities.
 * Provides consistent formatting for currencies, numbers, percentages, and years.
 */

/**
 * Formats a number as a US currency string (e.g. $1,250,000).
 */
export function formatCurrency(amount: number, decimals: number = 0): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

/**
 * Formats a number with thousand separators (e.g. 1,250,000).
 */
export function formatNumber(num: number, decimals: number = 0): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

/**
 * Formats a number in compact notation (e.g. 1.2M, 450K).
 */
export function formatCompact(num: number): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(num);
}

/**
 * Formats a decimal or number as a percentage string (e.g. 42.5%).
 */
export function formatPercent(num: number, decimals: number = 1): string {
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

/**
 * Formats a year count in human-readable form.
 * Shows months if under 1 year.
 */
export function formatYears(years: number): string {
  if (years < 1) {
    const months = Math.round(years * 12);
    return months === 1 ? '1 month' : `${months} months`;
  }
  return years === 1 ? '1 year' : `${formatNumber(years, 1)} years`;
}

/**
 * Parses a formatted number string back to a numeric value.
 * Strips commas, dollar signs, percent signs, and parses the remainder.
 */
export function parseFormattedNumber(value: string): number {
  // Fixed regex: properly escape $ as literal character in character class
  const cleaned = value.replace(/[,$%\s]/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Auto-formats a numeric string as the user types.
 * Inserts thousand separators and handles decimal input.
 * Uses regex-free approach for better performance.
 */
export function formatInputCurrency(value: string): string {
  // Remove all non-numeric characters except decimal point
  const digitsOnly = value.replace(/[^0-9.]/g, '');

  const [integerPart, decimalPart] = digitsOnly.split('.');
  if (!integerPart) return decimalPart ? `0.${decimalPart}` : '';

  // Add thousand separators using math for efficiency
  const num = parseInt(integerPart, 10);
  if (Number.isNaN(num)) return '';

  const formattedInteger = num.toLocaleString('en-US');
  return decimalPart !== undefined ? `${formattedInteger}.${decimalPart}` : formattedInteger;
}