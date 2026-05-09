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

  // Handle /widget/[slug] — allow framing from the domain specified in ?embed= query param
  if (pathname.startsWith("/widget/")) {
    const embedDomain = req.nextUrl.searchParams.get("embed") ?? "";

    // Validate embed domain (basic hostname check)
    const safeDomain = /^[\w.-]+$/.test(embedDomain) ? embedDomain : "";

    const frameAncestors = safeDomain ? `'self' https://${safeDomain} https://*.${safeDomain}` : "'self'";

    const headers = new Headers(req.headers);
    headers.set(
      "Content-Security-Policy",
      [CSP_BASE, `frame-ancestors ${frameAncestors}`].join("; ")
    );
    headers.set("X-Frame-Options", safeDomain ? "SAMEORIGIN" : "DENY");

    return NextResponse.next({ request: { headers } });
  }

  // Apply global security headers to all other routes
  const response = NextResponse.next();

  // Frame-ancestors: none for everything except /widget/
  // (embed pages use frame-ancestors 'self' via next.config.mjs)
  if (!pathname.startsWith("/embed/")) {
    response.headers.set(
      "Content-Security-Policy",
      [CSP_BASE, "frame-ancestors 'none'"].join("; ")
    );
    response.headers.set("X-Frame-Options", "DENY");
  }

  return response;
}

export const config = {
  matcher: [
    "/widget/:path*",
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
