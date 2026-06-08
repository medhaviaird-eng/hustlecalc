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
  const lettingRelief = hasLetPropertyElection ? Math.min(CGT_RATES.lettingReliefMax, grossGain - prrAmount) : 0;
  const adjustedGain = grossGain - prrAmount - lettingRelief;

  // Right-to-buy
  const costAfterRTB = isRightToBuy ? Math.max(0, cost - rightToBuyDiscount) : cost;
  const gainAfterRTB = Math.max(0, proceeds - costAfterRTB);
  const totalGain = isRightToBuy ? Math.min(adjustedGain, gainAfterRTB) : adjustedGain;

  // Losses
  const currentYearLosses = Math.min(allowableLosses, totalGain);
  const afterLosses = Math.max(0, totalGain - currentYearLosses);
  const previousYearLossUsed = Math.min(previousYearLosses, Math.min(CGT_RATES.previousYearLossCap, afterLosses));
  const afterPrevLosses = Math.max(0, afterLosses - previousYearLossUsed);
  const exemptionUsed = Math.min(annualGainUsed, Math.min(CGT_RATES.annualExemption, afterPrevLosses));
  const taxableGain = Math.max(0, afterPrevLosses - exemptionUsed);

  // CGT rate — uses CGT_RATES from uk-tax-data.ts (2026-27: basic 18%, higher 24%, property +8% surcharge)
  // Note: CGT has no "additional" rate band — incomeTaxBand="additional" falls through to higherRate (24%)
  const cgtRate = assetType === "business" && claimsBADR ? CGT_RATES.badrRate  // 14% from April 2025
    : assetType === "property" ? (incomeTaxBand === "basic" ? CGT_RATES.basicRate + CGT_RATES.propertyAdditional : CGT_RATES.higherRate + CGT_RATES.propertyAdditional)
    : incomeTaxBand === "basic" ? CGT_RATES.basicRate
    : incomeTaxBand === "higher" ? CGT_RATES.higherRate
    : CGT_RATES.higherRate;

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
  const key = getRateLimitKey(req);
  const rl = checkRateLimit(key, CONFIG);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetIn / 1000)), ...corsHeaders(req), ...securityHeaders() } }
    );
  }

  return NextResponse.json(
    { status: "ok", endpoint: "capital-gains", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
