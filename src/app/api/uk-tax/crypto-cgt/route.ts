import { NextRequest, NextResponse } from "next/server";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// POST /api/uk-tax/crypto-cgt — crypto asset disposal CGT calculation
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

  let body: { disposalProceeds?: unknown; costBasis?: unknown; annualGainUsed?: unknown; incomeTaxBand?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const disposalProceeds = clamp(Number(body.disposalProceeds ?? 0), 0, 1_000_000_000);
  const costBasis = clamp(Number(body.costBasis ?? 0), 0, 1_000_000_000);
  const annualGainUsed = clamp(Number(body.annualGainUsed ?? 0), 0, CGT_RATES.annualExemption);
  const incomeTaxBand = ["basic", "higher", "additional"].includes(body.incomeTaxBand as string)
    ? (body.incomeTaxBand as string)
    : "higher";

  const grossGain = Math.max(0, disposalProceeds - costBasis);
  const remainingExemption = Math.max(0, CGT_RATES.annualExemption - annualGainUsed);
  const taxableGain = Math.max(0, grossGain - remainingExemption);
  const rate = incomeTaxBand === "basic" ? CGT_RATES.basicRate : CGT_RATES.higherRate;
  const cgt = taxableGain * rate;
  const netAfterTax = disposalProceeds - costBasis - cgt;

  return NextResponse.json(
    {
      disposalProceeds, costBasis, annualGainUsed, incomeTaxBand,
      grossGain, remainingExemption, taxableGain, cgt, netAfterTax,
      annualExemption: CGT_RATES.annualExemption,
      cgtRate: rate,
      taxYear: "2026-27",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/crypto-cgt — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "crypto-cgt", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
