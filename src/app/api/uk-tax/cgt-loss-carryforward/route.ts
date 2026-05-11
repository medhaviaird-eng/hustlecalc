import { NextRequest, NextResponse } from "next/server";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

interface YearEntry {
  year: string;
  gains: number;
  losses: number;
}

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

  let body: { years?: unknown; projectedGain?: unknown; cgtRate?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawYears = Array.isArray(body.years) ? body.years : [];
  const years: YearEntry[] = rawYears
    .slice(0, 10)
    .filter((y): y is YearEntry =>
      y !== null && typeof y === "object" &&
      typeof y.year === "string" &&
      typeof y.gains === "number" &&
      typeof y.losses === "number"
    );

  const projectedGain = clamp(Number(body.projectedGain ?? 0), 0, 100_000_000);
  const cgtRate = [0.10, 0.18, 0.20, 0.24, 0.28].includes(Number(body.cgtRate))
    ? Number(body.cgtRate)
    : CGT_RATES.higherRate;

  const totalAccumulatedLosses = years.reduce((sum, y) => sum + Math.max(0, y.losses), 0);
  const totalGains = years.reduce((sum, y) => sum + Math.max(0, y.gains), 0);
  const lossesUsedNow = Math.min(totalAccumulatedLosses, projectedGain);
  const remainingLossesAfterUse = totalAccumulatedLosses - lossesUsedNow;
  const gainAfterLosses = Math.max(0, projectedGain - lossesUsedNow);
  const taxableGain = Math.max(0, gainAfterLosses - CGT_RATES.annualExemption);
  const cgtDue = taxableGain * cgtRate;
  const netAfterTax = projectedGain - lossesUsedNow - cgtDue;
  const cgtWithoutLosses = Math.max(0, Math.max(0, projectedGain - CGT_RATES.annualExemption) * cgtRate);
  const lossSavings = cgtWithoutLosses - cgtDue;

  return NextResponse.json(
    {
      years,
      projectedGain,
      cgtRate,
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
      taxYear: "2024-25",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/cgt-loss-carryforward — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "cgt-loss-carryforward", method: "POST required", taxYear: "2024-25" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
