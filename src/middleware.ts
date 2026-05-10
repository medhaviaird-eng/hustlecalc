import { NextRequest, NextResponse } from "next/server";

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

  const addSecurityHeaders = (response: NextResponse) => {
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-XSS-Protection", "1; mode=block");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
    response.headers.set("Cross-Origin-Embedder-Policy", "require-corp");
    response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
    response.headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), vr=()"
    );
    return response;
  };

  // Handle /widget/[slug] — allow framing from the domain specified in ?embed= query param
  if (pathname.startsWith("/widget/")) {
    const embedDomain = req.nextUrl.searchParams.get("embed") ?? "";

    // Validate embed domain (basic hostname check)
    const safeDomain = /^[\w.-]+$/.test(embedDomain) ? embedDomain : "";

    const frameAncestors = safeDomain
      ? `'self' https://${safeDomain} https://*.${safeDomain}`
      : "'self'";

    const response = NextResponse.next();
    response.headers.set(
      "Content-Security-Policy",
      [CSP_BASE, `frame-ancestors ${frameAncestors}`].join("; ")
    );
    response.headers.set("X-Frame-Options", safeDomain ? "SAMEORIGIN" : "DENY");
    return addSecurityHeaders(response);
  }

  // Apply global security headers to all other routes
  // (embed pages get 'self' frame-ancestors via next.config.mjs)
  // (/widget/ handled above)
  if (!pathname.startsWith("/embed/")) {
    const response = NextResponse.next();
    response.headers.set(
      "Content-Security-Policy",
      [CSP_BASE, "frame-ancestors 'none'"].join("; ")
    );
    response.headers.set("X-Frame-Options", "DENY");
    return addSecurityHeaders(response);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/widget/:path*",
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
