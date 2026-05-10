import { NextRequest, NextResponse } from "next/server";
import { getIncomeTaxBands, getPersonalAllowance, type Country } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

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
    ? (countryParam as Country)
    : "england";

  const personalAllowance = getPersonalAllowance(income);
  const taxableIncome = Math.max(0, income - personalAllowance);
  const bands = getIncomeTaxBands(income, country);

  return NextResponse.json(
    {
      income,
      country,
      personalAllowance,
      taxableIncome,
      bands,
      taxYear: "2024-25",
    },
    {
      headers: {
        "X-RateLimit-Remaining": String(rl.remaining),
        "Cache-Control": "public, max-age=60",
        ...corsHeaders(req),
        ...securityHeaders(),
      },
    }
  );
}
