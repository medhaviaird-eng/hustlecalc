import { NextRequest, NextResponse } from "next/server";
import { getMarginalRate } from "@/lib/uk-tax-engine";
import { validateQuery } from "@/lib/api-validation";
import { MarginalRateSchema } from "@/lib/api-schemas";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";
import { log, logRequest } from "@/lib/logger";
import { buildLogContext, getCorrelationId } from "@/lib/correlation";
import { getCache, createCacheKey } from "@/lib/cache";

const CONFIG = { windowMs: 60_000, maxRequests: 200 };

const marginalRateCache = getCache<{ marginalRate: number }>("marginal-rate", { defaultTtlMs: 5 * 60_000, maxEntries: 500 });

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

  const validated = validateQuery(req, MarginalRateSchema);
  if ("error" in validated) return validated.error;

  const { income, country } = validated.data;

  const cacheKey = createCacheKey(income, country);
  let result = marginalRateCache.get(cacheKey);
  if (!result) {
    result = { marginalRate: getMarginalRate(income, country) };
    marginalRateCache.set(cacheKey, result);
  }

  const response = NextResponse.json(
    {
      income,
      country,
      marginalRate: result.marginalRate,
      marginalRatePercent: `${(result.marginalRate * 100).toFixed(1)}%`,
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
