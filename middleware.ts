import { NextRequest, NextResponse } from "next/server";
import { generateCorrelationId, CORRELATION_ID_HEADER } from "@/lib/correlation";

const ALLOWED_EMBED_DOMAINS = (
  process.env.ALLOWED_EMBED_DOMAINS ?? ""
)
  .split(",")
  .map((d) => d.trim())
  .filter(Boolean);

function buildCsp(nonce: string, isEmbed: boolean, frameAncestors?: string): string {
  const scriptSrc = isEmbed
    ? `'self' 'nonce-${nonce}' https://plausible.io`
    : `'self' 'nonce-${nonce}'`;
  const parts = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' data: https:",
    "font-src 'self'",
    isEmbed ? "connect-src 'self' https://plausible.io" : "connect-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  if (frameAncestors) {
    parts.push(`frame-ancestors ${frameAncestors}`);
  }
  return parts.join("; ");
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (!req.headers.has(CORRELATION_ID_HEADER)) {
    req.headers.set(CORRELATION_ID_HEADER, generateCorrelationId());
  }

  // Next.js 14 with nonce: true experimental config provides request.nonce
  const nonce = (req as NextRequest & { nonce?: string }).nonce ?? "";

  const addSecurityHeaders = (response: NextResponse, correlationId: string) => {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    response.headers.set("X-Content-Type-Options", "nosniff");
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
    response.headers.set("Content-Security-Policy", buildCsp(nonce, true, "'self'"));
    response.headers.set("X-Frame-Options", "DENY");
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
      // Per RFC 1123: each domain label must not start or end with a hyphen
      const labels = d.split(".");
      for (const label of labels) {
        if (!label || label.startsWith("-") || label.endsWith("-")) return false;
      }
      return true;
    }
    // Only allow embedding if ALLOWED_EMBED_DOMAINS is explicitly configured with at least one domain
    const safeDomain =
      isSafeDomain(embedDomain) && ALLOWED_EMBED_DOMAINS.length > 0 && ALLOWED_EMBED_DOMAINS.map(d => d.toLowerCase()).includes(embedDomain.toLowerCase())
        ? embedDomain
        : "";

    const frameAncestors = safeDomain
      ? `'self' https://${safeDomain} https://*.${safeDomain}`
      : "'none'";

    const correlationId = req.headers.get(CORRELATION_ID_HEADER) ?? generateCorrelationId();

    const response = NextResponse.next();
    response.headers.set("Content-Security-Policy", buildCsp(nonce, false, frameAncestors));
    response.headers.set("X-Frame-Options", safeDomain ? "SAMEORIGIN" : "DENY");
    return addSecurityHeaders(response, correlationId);
  }

  // Apply global security headers to all other routes
  const correlationId = req.headers.get(CORRELATION_ID_HEADER) ?? generateCorrelationId();
  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", buildCsp(nonce, false, "'none'"));
  response.headers.set("X-Frame-Options", "DENY");
  return addSecurityHeaders(response, correlationId);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
