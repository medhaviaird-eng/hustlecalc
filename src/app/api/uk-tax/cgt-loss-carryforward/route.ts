import { NextRequest, NextResponse } from "next/server";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";
import { validateBody } from "@/lib/api-validation";
import { CGTLossCarryForwardSchema } from "@/lib/api-schemas";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

// POST /api/uk-tax/cgt-loss-carryforward — CGT loss carryforward analysis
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

  const parsed = await validateBody(req, CGTLossCarryForwardSchema);
  if ("error" in parsed) return parsed.error;

  const { years, projectedGain, cgtRate } = parsed.data;
  const validCgtRate = [0.10, 0.18, 0.20, 0.24, 0.28].includes(cgtRate) ? cgtRate : CGT_RATES.higherRate;

  const totalAccumulatedLosses = years.reduce((sum, y) => sum + Math.max(0, y.losses), 0);
  const totalGains = years.reduce((sum, y) => sum + Math.max(0, y.gains), 0);
  const lossesUsedNow = Math.min(totalAccumulatedLosses, projectedGain);
  const remainingLossesAfterUse = totalAccumulatedLosses - lossesUsedNow;
  const gainAfterLosses = Math.max(0, projectedGain - lossesUsedNow);
  const taxableGain = Math.max(0, gainAfterLosses - CGT_RATES.annualExemption);
  const cgtDue = taxableGain * validCgtRate;
  const netAfterTax = projectedGain - lossesUsedNow - cgtDue;
  const cgtWithoutLosses = Math.max(0, Math.max(0, projectedGain - CGT_RATES.annualExemption) * validCgtRate);
  const lossSavings = cgtWithoutLosses - cgtDue;

  return NextResponse.json(
    {
      years,
      projectedGain,
      cgtRate: validCgtRate,
      totalAccumulatedLosses,
      totalGains,
      lossesUsedNow,
      remainingLossesAfterUse,
      gainAfterLosses,
      taxableGain,
      cgtDue,
      netAfterTax,
      lossSavings,
      annualExemption: CGT_RATES.annualExemption,
      taxYear: "2026-27",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/cgt-loss-carryforward — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "cgt-loss-carryforward", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
