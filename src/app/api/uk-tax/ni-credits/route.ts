import { NextRequest, NextResponse } from "next/server";
import { STATE_PENSION, CLASS3_NI_RATES } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// POST /api/uk-tax/ni-credits — NI credits projection analysis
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

  let body: { currentQualifyingYears?: unknown; gapYears?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const currentQualifyingYears = clamp(Math.floor(Number(body.currentQualifyingYears ?? 20)), 0, 35);
  const rawGapYears = Array.isArray(body.gapYears) ? body.gapYears : [];

  // Filter to valid tax years that exist in CLASS3_NI_RATES
  const validYears = Object.keys(CLASS3_NI_RATES);
  const gapYears: string[] = rawGapYears
    .slice(0, 35)
    .filter((y): y is string => typeof y === "string" && validYears.includes(y));

  const projectedYears = currentQualifyingYears + gapYears.length;
  const fullWeeklyPension = STATE_PENSION.fullNewStatePension;
  const qualifyingYearsForFull = STATE_PENSION.qualifyingYearsForFull;
  const weeklyPension = Math.min(projectedYears, qualifyingYearsForFull) / qualifyingYearsForFull * fullWeeklyPension;
  const pensionGap = Math.max(0, fullWeeklyPension - weeklyPension);
  const weeklyIncreasePerGapYear = fullWeeklyPension / qualifyingYearsForFull;

  // Cost per gap year using the most recent rate
  const mostRecentYear = Object.keys(CLASS3_NI_RATES).sort().pop() ?? "2024-25";
  const class3WeeklyCurrent = CLASS3_NI_RATES[mostRecentYear as keyof typeof CLASS3_NI_RATES];
  const class3AnnualCurrent = class3WeeklyCurrent * 52;

  const costPerYear = class3AnnualCurrent;
  const totalCost = gapYears.length * costPerYear;
  const pensionIncreaseFromFill = gapYears.length * weeklyIncreasePerGapYear;

  return NextResponse.json(
    {
      currentQualifyingYears,
      gapYears,
      projectedYears,
      weeklyPension,
      fullWeeklyPension,
      pensionGap,
      weeklyIncreasePerGapYear,
      costPerYear,
      totalCost,
      pensionIncreaseFromFill,
      fullStatePensionWeekly: fullWeeklyPension,
      qualifyingYearsForFull,
      class3WeeklyRate: class3WeeklyCurrent,
      taxYear: mostRecentYear,
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/ni-credits — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "ni-credits", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
