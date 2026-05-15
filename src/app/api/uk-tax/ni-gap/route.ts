import { NextRequest, NextResponse } from "next/server";
import { STATE_PENSION, CLASS3_NI_RATES } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";
import { validateBody } from "@/lib/api-validation";
import { NIGapSchema } from "@/lib/api-schemas";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

// POST /api/uk-tax/ni-gap — NI gap fill analysis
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

  const parsed = await validateBody(req, NIGapSchema);
  if ("error" in parsed) return parsed.error;

  const { currentQualifyingYears, missingYears, taxBand, contributionType } = parsed.data;

  const FULL_STATE_PENSION_ANNUAL = STATE_PENSION.fullNewStatePension * 52;
  const QUALIFYING_YEARS_FOR_FULL = STATE_PENSION.qualifyingYearsForFull;

  // Use current year Class 3 rate
  const class3WeeklyCurrent = CLASS3_NI_RATES["2024-25"]; // latest available
  const class3AnnualCurrent = class3WeeklyCurrent * 52;

  const gapYears = Math.max(0, QUALIFYING_YEARS_FOR_FULL - currentQualifyingYears);
  const yearsCanFill = Math.min(missingYears, gapYears);

  const costPerYear = contributionType === "class3" ? class3AnnualCurrent : class3AnnualCurrent * 0.80;

  const taxReliefRates: Record<string, number> = { basic: 0.20, higher: 0.40, additional: 0.45 };
  const taxReliefPerYear = costPerYear * taxReliefRates[taxBand];
  const netCostPerYear = costPerYear - taxReliefPerYear;
  const totalNetCostAll = yearsCanFill * netCostPerYear;

  const currentProjectedPension = (Math.min(currentQualifyingYears, QUALIFYING_YEARS_FOR_FULL) / QUALIFYING_YEARS_FOR_FULL) * FULL_STATE_PENSION_ANNUAL;
  const projectedPensionAfterFill = Math.min((currentQualifyingYears + yearsCanFill) / QUALIFYING_YEARS_FOR_FULL, 1) * FULL_STATE_PENSION_ANNUAL;
  const pensionIncreaseFromFill = Math.max(0, projectedPensionAfterFill - currentProjectedPension);

  const breakEvenYears = pensionIncreaseFromFill > 0 ? totalNetCostAll / pensionIncreaseFromFill : null;
  const lifetimeValue10yr = pensionIncreaseFromFill * 10;

  return NextResponse.json(
    {
      gapYears,
      yearsCanFill,
      costPerYear,
      netCostPerYear,
      totalNetCostAll,
      pensionIncreaseFromFill,
      currentProjectedPension,
      projectedPensionAfterFill,
      breakEvenYears,
      lifetimeValue10yr,
      fullStatePensionAnnual: FULL_STATE_PENSION_ANNUAL,
      class3WeeklyRate: class3WeeklyCurrent,
      taxYear: "2026-27",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/ni-gap — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "ni-gap", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
