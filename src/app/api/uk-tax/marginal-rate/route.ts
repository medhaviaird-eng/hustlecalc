import { NextRequest, NextResponse } from "next/server";
import { getMarginalRate } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";
import { log, logRequest } from "@/lib/logger";
import { buildLogContext, getCorrelationId } from "@/lib/correlation";

const CONFIG = { windowMs: 60_000, maxRequests: 200 };

export async function GET(req: NextRequest) {
  const start = Date.now();
  const correlationId = getCorrelationId(req);
  const ctx = buildLogContext(req, { service: "uk-tax", endpoint: "marginal-rate" });

  log("Request started", { ...ctx, correlationId });

  const preflight = handleCors(req);
  if (preflight) return preflight;

  const key = getRateLimitKey(req);
  const rl = checkRateLimit(key, CONFIG);
  if (!rl.allowed) {
    log("Rate limit exceeded", { ...ctx, correlationId, key, remaining: rl.remaining });
    return new NextResponse(
      JSON.stringify({ error: "Too many requests" }),
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetIn / 1000)), "X-Correlation-ID": correlationId, ...corsHeaders(req), ...securityHeaders() } }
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

  const response = NextResponse.json(
    {
      income,
      country,
      marginalRate,
      marginalRatePercent: `${(marginalRate * 100).toFixed(1)}%`,
    },
    {
      headers: {
        "X-RateLimit-Remaining": String(rl.remaining),
        "X-Correlation-ID": correlationId,
        "Cache-Control": "public, max-age=300",
        ...corsHeaders(req),
        ...securityHeaders(),
      },
    }
  );

  logRequest(req.method, "/api/uk-tax/marginal-rate", response.status, Date.now() - start, ctx);

  return response;
}
