/**
 * POST /api/uk-tax/compare - Tax Scenario Comparison
 *
 * @summary Compare two tax scenarios side-by-side to see the difference in take-home pay.
 * @description Computes full tax breakdown for two scenarios and returns the delta between them.
 *   Use for comparing salary sacrifice, pension contributions, job offers, or tax planning options.
 *
 * @tag UK Tax
 * @tag Compare
 *
 * @requestBody
 *   - scenarioA: object (optional, defaults to empty scenario)
 *   - scenarioB: object (optional, defaults to empty scenario)
 *
 * @scenario-fields
 *   - grossAnnual: number (GBP)
 *   - country: string (england, scotland, wales, northern_ireland)
 *   - studentLoanPlan: string (none, plan1, plan2, plan4, postgraduate)
 *   - pensionContributionAnnual: number (GBP)
 *   - salarySacrificeAnnual: number (GBP)
 *   - giftAidAnnual: number (GBP)
 *
 * @example POST /api/uk-tax/compare
 *   Body: {
 *     "scenarioA": { "grossAnnual": 50000, "studentLoanPlan": "plan2" },
 *     "scenarioB": { "grossAnnual": 50000, "studentLoanPlan": "none", "pensionContributionAnnual": 5000 }
 *   }
 *
 * @response 200 - Returns scenarioA, scenarioB (with input and result), diff (deltas), taxYear
 * @response 400 - Invalid JSON body
 * @response 429 - Rate limit exceeded (Retry-After header provided)
 */

import { NextRequest, NextResponse } from "next/server";
import { computeFullUkTaxBreakdown, type UkTaxInput, type Country } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 50 };

function parseCountry(c: unknown): Country {
  const valid = ["england", "scotland", "wales", "northern_ireland"] as const;
  return valid.includes(c as typeof valid[number]) ? (c as Country) : "england";
}

function parsePlan(p: unknown): UkTaxInput["studentLoanPlan"] {
  const valid = ["none", "plan1", "plan2", "plan4", "postgraduate"] as const;
  return valid.includes(p as typeof valid[number]) ? (p as UkTaxInput["studentLoanPlan"]) : "none";
}

function parseInput(body: Record<string, unknown>): UkTaxInput {
  return {
    grossAnnual: validateCurrency(body.grossAnnual as number ?? 0, 10_000_000),
    country: parseCountry(body.country),
    studentLoanPlan: parsePlan(body.studentLoanPlan),
    pensionContributionAnnual: validateCurrency(body.pensionContributionAnnual as number ?? 0, 1_000_000),
    salarySacrificeAnnual: validateCurrency(body.salarySacrificeAnnual as number ?? 0, 1_000_000),
    giftAidAnnual: validateCurrency(body.giftAidAnnual as number ?? 0, 100_000),
  };
}

// POST /api/uk-tax/compare — compare two tax scenarios side-by-side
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

  let body: { scenarioA?: Record<string, unknown>; scenarioB?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const scenarioAInput = body.scenarioA ? parseInput(body.scenarioA) : parseInput({});
  const scenarioBInput = body.scenarioB ? parseInput(body.scenarioB) : parseInput({});

  const resultA = computeFullUkTaxBreakdown(scenarioAInput);
  const resultB = computeFullUkTaxBreakdown(scenarioBInput);

  // Compute deltas
  const diff = {
    grossAnnual: resultB.grossAnnual - resultA.grossAnnual,
    netAnnual: resultB.netAnnual - resultA.netAnnual,
    netMonthly: resultB.netMonthly - resultA.netMonthly,
    incomeTax: resultB.incomeTax - resultA.incomeTax,
    nationalInsurance: resultB.nationalInsurance - resultA.nationalInsurance,
    studentLoan: resultB.studentLoanRepayment - resultA.studentLoanRepayment,
    effectiveRate: resultB.effectiveRate - resultA.effectiveRate,
  };

  return NextResponse.json(
    {
      scenarioA: { input: scenarioAInput, result: resultA },
      scenarioB: { input: scenarioBInput, result: resultB },
      diff,
      taxYear: "2026-27",
    },
    {
      headers: {
        "X-RateLimit-Remaining": String(rl.remaining),
        "Cache-Control": "no-store",
        ...corsHeaders(req),
        ...securityHeaders(),
      },
    }
  );
}

// GET /api/uk-tax/compare — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "compare", method: "POST required" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
