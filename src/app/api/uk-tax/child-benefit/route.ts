import { NextRequest, NextResponse } from "next/server";
import { CHILD_BENEFIT_RATES } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// POST /api/uk-tax/child-benefit — HCTC (High Income Child Benefit Charge) calculation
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

  let body: { householdIncome?: unknown; numChildren?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const householdIncome = clamp(Number(body.householdIncome ?? 0), 0, 10_000_000);
  const numChildren = clamp(Math.floor(Number(body.numChildren ?? 1)), 1, 10);

  const grossBenefit =
    (numChildren === 1 ? CHILD_BENEFIT_RATES.firstChild : CHILD_BENEFIT_RATES.firstChild + (numChildren - 1) * CHILD_BENEFIT_RATES.additionalChild);

  const incomeOverThreshold = Math.max(0, householdIncome - CHILD_BENEFIT_RATES.hctcThreshold);
  const clawbackBand = CHILD_BENEFIT_RATES.hctcCutoff - CHILD_BENEFIT_RATES.hctcThreshold;
  const clawbackPercentPerHundred = clawbackBand > 0
    ? Math.min(1, (Math.ceil(incomeOverThreshold / 100) * 100) / clawbackBand * CHILD_BENEFIT_RATES.hctcRate)
    : (householdIncome >= CHILD_BENEFIT_RATES.hctcCutoff ? 1 : 0);

  const annualClawback = grossBenefit * clawbackPercentPerHundred;
  const netBenefit = Math.max(0, grossBenefit - annualClawback);
  const monthlyNet = netBenefit / 12;

  return NextResponse.json(
    {
      grossBenefit,
      annualClawback,
      netBenefit,
      monthlyNet,
      clawbackPercent: clawbackPercentPerHundred * 100,
      taxYear: "2026-27",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/child-benefit — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "child-benefit", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
