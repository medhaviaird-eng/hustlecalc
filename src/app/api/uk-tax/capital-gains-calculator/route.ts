/**
 * POST /api/uk-tax/capital-gains-calculator - Capital Gains Tax Calculator
 *
 * @summary Calculate Capital Gains Tax on asset disposal proceeds.
 * @description Computes CGT based on proceeds, cost basis, asset type, and income tax band.
 *   Supports shares, property, and other assets. Uses the annual exemption (£3,000 for 2026-27).
 *
 * @tag UK Tax
 * @tag Capital Gains
 *
 * @requestBody
 *   - proceeds: number (required, GBP, max 1 billion)
 *   - cost: number (required, GBP, max 1 billion)
 *   - assetType: string (optional, default: shares, one of: shares, property, other)
 *   - annualGainUsed: number (optional, default: 0, GBP, max annual exemption)
 *   - incomeTaxBand: string (optional, default: basic, one of: basic, higher, additional)
 *
 * @example POST /api/uk-tax/capital-gains-calculator
 *   Body: { "proceeds": 100000, "cost": 60000, "assetType": "shares", "incomeTaxBand": "higher" }
 *
 * @response 200 - Returns grossGain, taxableGain, cgt, netProceeds, cgtRate, annualExemption, taxYear
 * @response 400 - Invalid JSON body
 * @response 429 - Rate limit exceeded (Retry-After header provided)
 *
 * @cgt-rates (2026-27)
 *   Annual exemption: £3,000
 *   Shares/other: basic 18%, higher 24%
 *   Property: basic 26% (18%+8% surcharge), higher 32% (24%+8% surcharge)
 */

import { NextRequest, NextResponse } from "next/server";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";
import { getCache, createCacheKey } from "@/lib/cache";
import { validateBody } from "@/lib/api-validation";
import { CapitalGainsCalculatorSchema } from "@/lib/api-schemas";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

const cgtCache = getCache<ReturnType<typeof computeCGT>>("cgt", { defaultTtlMs: 5 * 60_000, maxEntries: 500 });

function computeCGT(params: { proceeds: number; cost: number; assetType: string; annualGainUsed: number; incomeTaxBand: string }) {
  const { proceeds, cost, assetType, annualGainUsed, incomeTaxBand } = params;
  const grossGain = Math.max(0, proceeds - cost);
  const remainingExemption = Math.max(0, CGT_RATES.annualExemption - annualGainUsed);
  const taxableGain = Math.max(0, grossGain - remainingExemption);

  const isProperty = assetType === "property";
  const basicCGT = isProperty ? CGT_RATES.basicRate + CGT_RATES.propertyAdditional : CGT_RATES.basicRate;
  const higherCGT = isProperty ? CGT_RATES.higherRate + CGT_RATES.propertyAdditional : CGT_RATES.higherRate;
  const cgtRate = incomeTaxBand === "higher" ? higherCGT : basicCGT;
  const cgt = taxableGain * cgtRate;
  const netProceeds = proceeds - cgt;

  return {
    grossGain, remainingExemption, taxableGain, cgt, netProceeds,
    cgtRate, annualExemption: CGT_RATES.annualExemption,
  };
}

// POST /api/uk-tax/capital-gains-calculator — simpler CGT calculation
export async function POST(req: NextRequest) {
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

  const parsed = await validateBody(req, CapitalGainsCalculatorSchema);
  if ("error" in parsed) return parsed.error;

  const { proceeds, cost, assetType, annualGainUsed, incomeTaxBand } = parsed.data;

  const cacheKey = createCacheKey(proceeds, cost, assetType, annualGainUsed, incomeTaxBand);
  let result = cgtCache.get(cacheKey);

  if (!result) {
    result = computeCGT({ proceeds, cost, assetType, annualGainUsed, incomeTaxBand });
    cgtCache.set(cacheKey, result);
  }

  return NextResponse.json(
    {
      proceeds, cost, assetType, annualGainUsed, incomeTaxBand,
      ...result,
      taxYear: "2026-27",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/capital-gains-calculator — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;
  const key = getRateLimitKey(req);
  const rl = checkRateLimit(key, CONFIG);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetIn / 1000)), ...corsHeaders(req), ...securityHeaders() } }
    );
  }

  return NextResponse.json(
    { status: "ok", endpoint: "capital-gains-calculator", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
