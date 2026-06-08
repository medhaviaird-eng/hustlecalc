import { NextRequest, NextResponse } from "next/server";
import { WORKING_TAX_CREDIT, CHILD_TAX_CREDIT } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";
import { validateBody } from "@/lib/api-validation";
import { TaxCreditsSchema } from "@/lib/api-schemas";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

const CHILDCARE_COSTS_MAP: Record<string, number> = { none: 0, ...WORKING_TAX_CREDIT.childcareCostsExample };

// POST /api/uk-tax/tax-credits — working tax credit and child tax credit calculation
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

  const parsed = await validateBody(req, TaxCreditsSchema);
  if ("error" in parsed) return parsed.error;

  const { isLoneParent, isDisabled, isSeverelyDisabled, numberOfChildren, annualIncome, childcareCosts, hoursPerWeek } = parsed.data;
  const childcareAmount = CHILDCARE_COSTS_MAP[childcareCosts] ?? 0;
  const numChildren = numberOfChildren;

  const childcareEligibleAmount = childcareAmount;

  // Working Tax Credit calculation
  let wtcEntitlement = WORKING_TAX_CREDIT.basicElement;
  if (hoursPerWeek >= 30) wtcEntitlement += WORKING_TAX_CREDIT.hoursElement;
  if (isLoneParent) wtcEntitlement += WORKING_TAX_CREDIT.loneParentElement;
  if (isDisabled) wtcEntitlement += WORKING_TAX_CREDIT.disabilityElement;
  if (isSeverelyDisabled) wtcEntitlement += WORKING_TAX_CREDIT.severeDisabilityElement;

  let childcareElement = 0;
  if (hoursPerWeek >= 30 && childcareEligibleAmount > 0) {
    childcareElement = childcareEligibleAmount * WORKING_TAX_CREDIT.childCareElement;
    wtcEntitlement += childcareElement;
  }

  let wtcAfterIncome = wtcEntitlement;
  if (annualIncome > WORKING_TAX_CREDIT.secondThreshold) {
    wtcAfterIncome = 0;
  } else if (annualIncome > WORKING_TAX_CREDIT.firstThreshold) {
    const excessIncome = annualIncome - WORKING_TAX_CREDIT.firstThreshold;
    const taperReduction = excessIncome * WORKING_TAX_CREDIT.incomeTaperRate;
    wtcAfterIncome = Math.max(0, wtcEntitlement - taperReduction);
  }

  // Child Tax Credit calculation
  let ctcEntitlement = 0;
  if (numChildren > 0) {
    ctcEntitlement += CHILD_TAX_CREDIT.familyElement;
    ctcEntitlement += numChildren * CHILD_TAX_CREDIT.childElement;
    if (isDisabled) ctcEntitlement += CHILD_TAX_CREDIT.disabledChildElement;
    if (isSeverelyDisabled) ctcEntitlement += CHILD_TAX_CREDIT.severelyDisabledChildElement;
  }

  let ctcAfterIncome = ctcEntitlement;
  if (numChildren > 0 && annualIncome > CHILD_TAX_CREDIT.incomeThreshold) {
    const excessIncome = annualIncome - CHILD_TAX_CREDIT.incomeThreshold;
    const taperReduction = excessIncome * CHILD_TAX_CREDIT.incomeTaperRate;
    ctcAfterIncome = Math.max(0, ctcEntitlement - taperReduction);
  }

  const totalTaxCredits = wtcAfterIncome + ctcAfterIncome;
  const isAboveThreshold = annualIncome > WORKING_TAX_CREDIT.secondThreshold;

  return NextResponse.json(
    {
      isLoneParent, isDisabled, isSeverelyDisabled, numChildren,
      annualIncome, childcareAmount, hoursPerWeek,
      wtcEntitlement, wtcAfterIncome,
      ctcEntitlement, ctcAfterIncome,
      totalTaxCredits, isAboveThreshold,
      taxYear: "2026-27",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/tax-credits — health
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
    { status: "ok", endpoint: "tax-credits", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
