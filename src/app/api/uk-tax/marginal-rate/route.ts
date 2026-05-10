import { NextRequest, NextResponse } from "next/server";
import { getMarginalRate } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 200 };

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
  const income = validateCurrency(Number(url.searchParams.get("income") ?? 0), 10_000_000);
  const countryParam = url.searchParams.get("country") ?? "england";

  const validCountries = ["england", "scotland", "wales", "northern_ireland"];
  const country = validCountries.includes(countryParam)
    ? countryParam as "england" | "scotland" | "wales" | "northern_ireland"
    : "england";

  const marginalRate = getMarginalRate(income, country);

  return NextResponse.json(
    {
      income,
      country,
      marginalRate,
      marginalRatePercent: `${(marginalRate * 100).toFixed(1)}%`,
    },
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
