/**
 * URL-based scenario sharing utilities.
 * Enables sharing calculator state via URL query parameters.
 */

import { clampNumber } from "./validation";

/**
 * Escapes HTML special characters in a string to prevent XSS
 * when values are rendered in the DOM.
 */
function escapeHtml(str: string): string {
  const htmlEscapes: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return String(str).replace(/[&<>"']/g, (chr) => htmlEscapes[chr]);
}

/**
 * Encodes a key-value object into a URLSearchParams string.
 * Only serializes primitive values (string, number, boolean) to prevent
 * injection of malformed parameters.
 * Values are truncated to 500 characters to prevent URL length DoS attacks.
 */
export function encodeInputs<T extends object>(inputs: T): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(inputs)) {
    if (value !== undefined && value !== null) {
      // Only handle primitive types; skip objects/arrays to prevent injection
      if (typeof value === "object") continue;
      // Truncate string values to prevent excessively long URLs
      const stringValue = String(value).slice(0, 500);
      params.set(key, stringValue);
    }
  }
  return params.toString();
}

/**
 * Decodes a URLSearchParams string back into a key-value object.
 * Number-like values are parsed back to numbers where possible.
 * All parsed numbers are validated using clampNumber to prevent injection of extreme values.
 * Keys are validated to contain only safe characters (alphanumeric, underscore, hyphen).
 * Values are truncated to 500 characters to prevent DoS via large strings.
 */
export function decodeInputs(queryString: string): Record<string, unknown> {
  const params = new URLSearchParams(queryString);
  const result: Record<string, unknown> = {};
  const entries = Array.from(params.entries());
  for (const [key, value] of entries) {
    // Validate key contains only safe characters to prevent injection attacks
    if (!/^[a-zA-Z0-9_-]+$/.test(key)) continue;

    // Truncate values to 500 chars to prevent DoS and memory issues
    const truncatedValue = value.slice(0, 500);

    // Validate value doesn't contain dangerous patterns (script tags, data URIs, etc.)
    const dangerousPatterns = /<(script|data:|javascript:|vbscript:)/i;
    if (dangerousPatterns.test(truncatedValue)) continue;

    // Attempt to parse numbers
    const parsed = Number(truncatedValue);
    if (isNaN(parsed)) {
      result[key] = truncatedValue;
    } else {
      // Apply general numeric validation to prevent extreme values
      // Clamp to a safe range: -1 quadrillion to 1 quadrillion
      result[key] = clampNumber(parsed, -1e15, 1e15);
    }
  }
  return result;
}

/**
 * Builds a full shareable URL given a base path and an inputs object.
 * Validates basePath doesn't contain dangerous protocols (javascript:, data:, etc.)
 */
export function buildShareUrl<T extends object>(
  basePath: string,
  inputs: T
): string {
  // Prevent javascript: and other dangerous protocols in basePath
  if (/^(javascript:|data:|vbscript:)/i.test(basePath)) {
    return "/";
  }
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

/**
 * Saves an HTML element as a PNG image using canvas.
 * Captures the element's content and downloads it as "calculator-result.png".
 * Returns true on success, false on failure.
 */
export async function saveElementAsImage(elementId: string, filename: string = "calculator-result.png"): Promise<boolean> {
  if (typeof window === 'undefined' || !window.html2canvas) {
    console.warn('html2canvas is not loaded. Install it to enable Save as Image feature.');
    return false;
  }

  try {
    const element = document.getElementById(elementId);
    if (!element) {
      console.warn(`Element with id "${elementId}" not found.`);
      return false;
    }

    const canvas = await window.html2canvas(element, {
      backgroundColor: '#ffffff',
      scale: 2,
      useCORS: true,
      logging: false,
    });

    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
    return true;
  } catch (err) {
    console.error('Failed to save as image:', err);
    return false;
  }
}