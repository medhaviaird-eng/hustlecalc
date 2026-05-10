import { NextRequest, NextResponse } from "next/server";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function parseAssetType(t: unknown): string {
  const valid = ["property", "shares", "crypto", "business", "other"];
  return valid.includes(t as string) ? (t as string) : "other";
}

function parseIncomeBand(b: unknown): string {
  const valid = ["basic", "higher", "additional"];
  return valid.includes(b as string) ? (b as string) : "higher";
}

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

  let body: {
    proceeds?: unknown; cost?: unknown; assetType?: unknown; incomeTaxBand?: unknown;
    residenceRelief?: unknown; residenceReliefAmount?: unknown; hasLetPropertyElection?: unknown;
    isRightToBuy?: unknown; rightToBuyDiscount?: unknown; claimsBADR?: unknown;
    annualGainUsed?: unknown; allowableLosses?: unknown; previousYearLosses?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const proceeds = clamp(Number(body.proceeds ?? 0), 0, 1_000_000_000);
  const cost = clamp(Number(body.cost ?? 0), 0, 1_000_000_000);
  const assetType = parseAssetType(body.assetType);
  const incomeTaxBand = parseIncomeBand(body.incomeTaxBand);
  const residenceRelief = body.residenceRelief === "full" || body.residenceRelief === "partial" ? (body.residenceRelief as string) : "none";
  const residenceReliefAmount = clamp(Number(body.residenceReliefAmount ?? 0), 0, proceeds);
  const hasLetPropertyElection = Boolean(body.hasLetPropertyElection);
  const isRightToBuy = Boolean(body.isRightToBuy);
  const rightToBuyDiscount = clamp(Number(body.rightToBuyDiscount ?? 0), 0, cost);
  const claimsBADR = Boolean(body.claimsBADR);
  const annualGainUsed = clamp(Number(body.annualGainUsed ?? 0), 0, CGT_RATES.annualExemption);
  const allowableLosses = clamp(Number(body.allowableLosses ?? 0), 0, proceeds);
  const previousYearLosses = clamp(Number(body.previousYearLosses ?? 0), 0, 5000);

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
      taxYear: "2024-25",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/capital-gains — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "capital-gains", method: "POST required", taxYear: "2024-25" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
