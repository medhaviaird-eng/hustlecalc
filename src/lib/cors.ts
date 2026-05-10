import { NextRequest, NextResponse } from "next/server";

const ALLOWED_ORIGINS = (
  process.env.CORS_ALLOWED_ORIGINS ?? ""
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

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

  return allowed
    ? {
        "Access-Control-Allow-Origin": allowed,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
      }
    : {};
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
 */
export function securityHeaders(): Record<string, string> {
  return {
    "X-Content-Type-Options": "nosniff",
    "X-XSS-Protection": "1; mode=block",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "require-corp",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
}
