import { NextRequest, NextResponse } from "next/server";
import { getPersonalAllowance } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 200 };

// GET /api/uk-tax/personal-allowance — tapered personal allowance
// Query params: grossAnnual, country
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  const key = getRateLimitKey(req);
  const rl = checkRateLimit(key, CONFIG);
  if (!rl.allowed) {
    return new NextResponse(
      JSON.stringify({ error: "Too many requests" }),
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetIn / 1000)), ...corsHeaders(req), ...securityHeaders() } }
    );
  }

  const url = new URL(req.url);
  const grossAnnual = validateCurrency(Number(url.searchParams.get("grossAnnual") ?? 0), 10_000_000);

  const personalAllowance = getPersonalAllowance(grossAnnual);

  return NextResponse.json(
    { grossAnnual, personalAllowance },
    {
      headers: {
        "X-RateLimit-Remaining": String(rl.remaining),
        "Cache-Control": "public, max-age=300",
        ...corsHeaders(req),
        ...securityHeaders(),
      },
    }
  );
}
