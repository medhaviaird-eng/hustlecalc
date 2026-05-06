/**
 * URL-based scenario sharing utilities.
 * Enables sharing calculator state via URL query parameters.
 */

/**
 * Encodes a key-value object into a URLSearchParams string.
 */
export function encodeInputs(inputs: Record<string, unknown>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(inputs)) {
    if (value !== undefined && value !== null) {
      params.set(key, String(value));
    }
  }
  return params.toString();
}

/**
 * Decodes a URLSearchParams string back into a key-value object.
 * Number-like values are parsed back to numbers where possible.
 */
export function decodeInputs(queryString: string): Record<string, unknown> {
  const params = new URLSearchParams(queryString);
  const result: Record<string, unknown> = {};
  const entries = Array.from(params.entries());
  for (const [key, value] of entries) {
    // Attempt to parse numbers
    const parsed = Number(value);
    result[key] = isNaN(parsed) ? value : parsed;
  }
  return result;
}

/**
 * Builds a full shareable URL given a base path and an inputs object.
 */
export function buildShareUrl(
  basePath: string,
  inputs: Record<string, unknown>
): string {
  const qs = encodeInputs(inputs);
  return qs ? `${basePath}?${qs}` : basePath;
}

/**
 * Wrapper for navigator.clipboard.writeText.
 * Falls back gracefully in non-browser environments.
 */
export async function copyToClipboard(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(text);
  } else {
    // Fallback for environments without clipboard API
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'absolute';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
  }
}

/**
 * Formats text suitable for copying to clipboard when sharing a scenario.
 */
export function getShareText(
  label: string,
  value: string,
  sublabel?: string,
  brandName: string = 'GrindStack'
): string {
  const parts = [`${label}: ${value}`];
  if (sublabel) parts.push(sublabel);
  parts.push(`— via ${brandName}`);
  return parts.join(' | ');
}