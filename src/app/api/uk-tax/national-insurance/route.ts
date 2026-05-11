/**
 * POST /api/uk-tax/national-insurance - Class 1 Employee National Insurance
 *
 * @summary Calculate Class 1 Employee NI contributions.
 * @description Computes employee NI using bands for 2024-25 tax year.
 *   Primary rate: 8% on income between Primary Threshold and Upper Earnings Limit.
 *   Upper rate: 2% on income above Upper Earnings Limit.
 *
 * @tag UK Tax
 * @tag National Insurance
 *
 * @requestBody
 *   - grossAnnual: number (required, GBP)
 *
 * @example POST /api/uk-tax/national-insurance
 *   Body: { "grossAnnual": 50000 }
 *
 * @response 200 - Returns ni, monthlyNI, weeklyNI, niBands
 * @response 400 - Invalid JSON body or missing grossAnnual
 * @response 429 - Rate limit exceeded (Retry-After header provided)
 *
 * @ni-bands
 *   Primary Threshold: £12,570/year
 *   Upper Earnings Limit: £50,270/year
 *   Main rate: 8%
 *   Upper rate: 2%
 */

import { NextRequest, NextResponse } from "next/server";
import { computeEmployeeNI, getNIBands } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";
import { log, logRequest } from "@/lib/logger";
import { buildLogContext, getCorrelationId } from "@/lib/correlation";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

// POST /api/uk-tax/national-insurance — Class 1 Employee NI
// Body: { grossAnnual }
export async function POST(req: NextRequest) {
  const start = Date.now();
  const correlationId = getCorrelationId(req);
  const ctx = buildLogContext(req, { service: "uk-tax", endpoint: "national-insurance" });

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

  let body: { grossAnnual?: unknown };
  try {
    body = await req.json();
  } catch {
    log("Invalid JSON body", { ...ctx, correlationId });
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400, headers: { "X-Correlation-ID": correlationId, ...corsHeaders(req), ...securityHeaders() } });
  }

  const grossAnnual = validateCurrency(body.grossAnnual as number ?? 0, 10_000_000);
  const ni = computeEmployeeNI(grossAnnual);
  const niBands = getNIBands(grossAnnual);

  const response = NextResponse.json(
    {
      ni,
      monthlyNI: ni / 12,
      weeklyNI: ni / 52,
      niBands,
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), "X-Correlation-ID": correlationId, ...corsHeaders(req), ...securityHeaders() } }
  );

  logRequest(req.method, "/api/uk-tax/national-insurance", response.status, Date.now() - start, ctx);

  return response;
}

// GET /api/uk-tax/national-insurance — health
export async function GET(req: NextRequest) {
  const start = Date.now();
  const correlationId = getCorrelationId(req);
  const ctx = buildLogContext(req, { service: "uk-tax", endpoint: "national-insurance", method: "GET" });

  const preflight = handleCors(req);
  if (preflight) return preflight;

  const response = NextResponse.json(
    { status: "ok", endpoint: "national-insurance", method: "POST required" },
    { headers: { "X-Correlation-ID": correlationId, "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );

  logRequest(req.method, "/api/uk-tax/national-insurance", response.status, Date.now() - start, ctx);

  return response;
}
