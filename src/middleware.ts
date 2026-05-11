import { NextRequest, NextResponse } from "next/server";
import { generateCorrelationId, CORRELATION_ID_HEADER } from "@/lib/correlation";

const ALLOWED_EMBED_DOMAINS = (
  process.env.ALLOWED_EMBED_DOMAINS ?? ""
)
  .split(",")
  .map((d) => d.trim())
  .filter(Boolean);

const CSP_BASE = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Inject correlation ID for all requests if not present
  if (!req.headers.has(CORRELATION_ID_HEADER)) {
    req.headers.set(CORRELATION_ID_HEADER, generateCorrelationId());
  }

  const addSecurityHeaders = (response: NextResponse, correlationId: string) => {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-XSS-Protection", "1; mode=block");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
    response.headers.set("Cross-Origin-Embedder-Policy", "require-corp");
    response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
    response.headers.set("X-Correlation-ID", correlationId);
    response.headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), vr=()"
    );
    return response;
  };

  // Handle /widget/[slug] — allow framing from the domain specified in ?embed= query param
  if (pathname.startsWith("/widget/")) {
    const embedDomain = req.nextUrl.searchParams.get("embed") ?? "";

    // Validate embed domain: must look like a registered domain (not an IP, not bare hostname)
    // Reject IPs (digits-only or IPv6), require at least one dot with a valid TLD-like suffix
    // Note: ASCII-only restriction prevents IDN homograph attacks (e.g. Cyrillic раурау.com)
    // Lookalike ASCII typosquatting (e.g. g00gle.com) is not covered — add to allowlist to block
    function isSafeDomain(d: string): boolean {
      if (!d || d.length > 253) return false;
      // Reject IPs: bare digits with dots, or anything with colons (IPv6)
      if (/^[\d.]+$/.test(d) || d.includes(":")) return false;
      // Must start with a letter or number
      if (!/^[a-zA-Z0-9]/.test(d)) return false;
      // Must have at least one dot, and not start or end with dot/hyphen
      if (!d.includes(".") || /^[.-]|[.-]$/.test(d)) return false;
      // No consecutive dots
      if (/\.\./.test(d)) return false;
      // Alphanumeric, dots, hyphens only — ASCII-only blocks IDN homograph attacks
      if (!/^[a-zA-Z0-9.-]+$/.test(d)) return false;
      return true;
    }
    const safeDomain =
      isSafeDomain(embedDomain) &&
      (ALLOWED_EMBED_DOMAINS.length === 0 || ALLOWED_EMBED_DOMAINS.includes(embedDomain))
        ? embedDomain
        : "";

    const frameAncestors = safeDomain
      ? `'self' https://${safeDomain} https://*.${safeDomain}`
      : "'self'";

    const correlationId = req.headers.get(CORRELATION_ID_HEADER) ?? generateCorrelationId();

    const response = NextResponse.next();
    response.headers.set(
      "Content-Security-Policy",
      [CSP_BASE, `frame-ancestors ${frameAncestors}`].join("; ")
    );
    response.headers.set("X-Frame-Options", safeDomain ? "SAMEORIGIN" : "DENY");
    return addSecurityHeaders(response, correlationId);
  }

  // Apply global security headers to all other routes
  // (embed pages get 'self' frame-ancestors via next.config.mjs)
  // (/widget/ handled above)
  if (!pathname.startsWith("/embed/")) {
    const correlationId = req.headers.get(CORRELATION_ID_HEADER) ?? generateCorrelationId();
    const response = NextResponse.next();
    response.headers.set(
      "Content-Security-Policy",
      [CSP_BASE, "frame-ancestors 'none'"].join("; ")
    );
    response.headers.set("X-Frame-Options", "DENY");
    return addSecurityHeaders(response, correlationId);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
