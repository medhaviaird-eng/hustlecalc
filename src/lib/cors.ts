import { NextRequest, NextResponse } from "next/server";

const ALLOWED_ORIGINS = (
  process.env.CORS_ALLOWED_ORIGINS ?? ""
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

/**
 * Cached CORS headers for common allowed origins.
 */
const _corsHeadersCache = new Map<string, Record<string, string>>();
const _defaultCorsHeaders: Record<string, string> = {
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

/**
 * Returns CORS headers for a given request origin.
 * Allows origins in CORS_ALLOWED_ORIGINS env var (comma-separated).
 * Falls back to 'self' for same-origin requests.
 */
export function corsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  // Only allow origins explicitly in the allowlist — no fallback
  const allowed =
    ALLOWED_ORIGINS.length > 0 && ALLOWED_ORIGINS.includes(origin)
      ? origin
      : "";

  if (!allowed) return {};

  // Use cached headers if available
  if (_corsHeadersCache.has(allowed)) {
    return _corsHeadersCache.get(allowed)!;
  }

  const headers = { ..._defaultCorsHeaders, "Access-Control-Allow-Origin": allowed };
  const frozen = Object.freeze(headers);
  _corsHeadersCache.set(allowed, frozen);
  return frozen;
}

/**
 * Handle CORS preflight OPTIONS requests.
 * Returns an empty response with CORS headers, or null if no CORS needed.
 */
export function handleCors(req: NextRequest): NextResponse | null {
  if (req.method === "OPTIONS") {
    const headers = corsHeaders(req);
    if (Object.keys(headers).length === 0) return null;
    return new NextResponse(null, { status: 204, headers });
  }
  return null;
}

/**
 * Standard security headers for API responses.
 * Cached as a frozen object for reuse across requests.
 */
let _securityHeaders: Record<string, string> | null = null;

export function securityHeaders(): Record<string, string> {
  if (!_securityHeaders) {
    _securityHeaders = Object.freeze({
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), vr=()",
    });
  }
  return _securityHeaders;
}
