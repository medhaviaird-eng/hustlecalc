import { NextRequest, NextResponse } from "next/server";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { validateBody } from "@/lib/api-validation";
import { CapitalGainsSchema } from "@/lib/api-schemas";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

// POST /api/uk-tax/capital-gains — Capital Gains Tax calculation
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

  const validated = await validateBody(req, CapitalGainsSchema);
  if ("error" in validated) return validated.error;

  const {
    proceeds, cost, assetType, incomeTaxBand, residenceRelief,
    residenceReliefAmount, hasLetPropertyElection, isRightToBuy,
    rightToBuyDiscount, claimsBADR, annualGainUsed, allowableLosses,
    previousYearLosses,
  } = validated.data;

  // Gain calculation
  const grossGain = Math.max(0, proceeds - cost);
  const prrAmount = residenceRelief === "full" ? grossGain
    : residenceRelief === "partial" ? Math.min(residenceReliefAmount, grossGain)
    : 0;
  const lettingRelief = hasLetPropertyElection ? Math.min(40_000, grossGain - prrAmount) : 0;
  const adjustedGain = grossGain - prrAmount - lettingRelief;

  // Right-to-buy
  const costAfterRTB = isRightToBuy ? Math.max(0, cost - rightToBuyDiscount) : cost;
  const gainAfterRTB = Math.max(0, proceeds - costAfterRTB);
  const totalGain = isRightToBuy ? Math.min(adjustedGain, gainAfterRTB) : adjustedGain;

  // Losses
  const currentYearLosses = Math.min(allowableLosses, totalGain);
  const afterLosses = Math.max(0, totalGain - currentYearLosses);
  const previousYearLossUsed = Math.min(previousYearLosses, Math.min(5_000, afterLosses));
  const afterPrevLosses = Math.max(0, afterLosses - previousYearLossUsed);
  const exemptionUsed = Math.min(annualGainUsed, Math.min(CGT_RATES.annualExemption, afterPrevLosses));
  const taxableGain = Math.max(0, afterPrevLosses - exemptionUsed);

  // CGT rate
  const cgtRate = assetType === "business" && claimsBADR ? 0.10
    : assetType === "property" ? (incomeTaxBand === "basic" ? 0.18 : 0.28)
    : incomeTaxBand === "basic" ? 0.10
    : incomeTaxBand === "higher" ? 0.20
    : 0.24;

  const cgt = taxableGain * cgtRate;
  const netProceeds = proceeds - cgt;

  return NextResponse.json(
    {
      proceeds, cost, grossGain, prrAmount, lettingRelief, adjustedGain,
      totalGain, currentYearLosses, afterLosses, previousYearLossUsed,
      afterPrevLosses, exemptionUsed, taxableGain, cgtRate, cgt, netProceeds,
      annualExemption: CGT_RATES.annualExemption,
      taxYear: "2026-27",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/capital-gains — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "capital-gains", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
