import { NextRequest, NextResponse } from "next/server";
import { generateCorrelationId, CORRELATION_ID_HEADER } from "@/lib/correlation";

const ALLOWED_EMBED_DOMAINS = (
  process.env.ALLOWED_EMBED_DOMAINS ?? ""
)
  .split(",")
  .map((d) => d.trim())
  .filter(Boolean);

const CSP_BASE_EMBED = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://plausible.io",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self'",
  "connect-src 'self' https://plausible.io",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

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

  if (!req.headers.has(CORRELATION_ID_HEADER)) {
    req.headers.set(CORRELATION_ID_HEADER, generateCorrelationId());
  }

  const addSecurityHeaders = (response: NextResponse, correlationId: string) => {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-XSS-Protection", "1; mode=block");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
    response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
    response.headers.set("X-Correlation-ID", correlationId);
    response.headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), vr=()"
    );
    return response;
  };

  // Handle /embed/[slug] — partner embeddable pages (COEP required for cross-origin isolation)
  if (pathname.startsWith("/embed/")) {
    const correlationId = req.headers.get(CORRELATION_ID_HEADER) ?? generateCorrelationId();
    const response = NextResponse.next();
    response.headers.set("Cross-Origin-Embedder-Policy", "require-corp");
    response.headers.set(
      "Content-Security-Policy",
      [CSP_BASE_EMBED, "frame-ancestors 'self'"].join("; ")
    );
    response.headers.set("X-Frame-Options", "SAMEORIGIN");
    return addSecurityHeaders(response, correlationId);
  }

  // Handle /widget/[slug] — allow framing from the domain specified in ?embed= query param
  if (pathname.startsWith("/widget/")) {
    const embedDomain = req.nextUrl.searchParams.get("embed") ?? "";

    function isSafeDomain(d: string): boolean {
      if (!d || d.length > 253) return false;
      if (/^[\d.]+$/.test(d) || d.includes(":")) return false;
      if (!/^[a-zA-Z0-9]/.test(d)) return false;
      if (!d.includes(".") || /^[.-]|[.-]$/.test(d)) return false;
      if (/\.\./.test(d)) return false;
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
  const correlationId = req.headers.get(CORRELATION_ID_HEADER) ?? generateCorrelationId();
  const response = NextResponse.next();
  response.headers.set(
    "Content-Security-Policy",
    [CSP_BASE, "frame-ancestors 'none'"].join("; ")
  );
  response.headers.set("X-Frame-Options", "DENY");
  return addSecurityHeaders(response, correlationId);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
