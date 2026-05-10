import { NextRequest, NextResponse } from "next/server";
import { computeFullUkTaxBreakdown, type UkTaxInput } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const STANDARD_CONFIG = { windowMs: 60_000, maxRequests: 100 };

function build429(resetIn: number, remaining: number, req: NextRequest) {
  return new NextResponse(
    JSON.stringify({ error: "Too many requests. Please wait and retry." }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(Math.ceil(resetIn / 1000)),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(resetIn),
        ...corsHeaders(req),
        ...securityHeaders(),
      },
    }
  );
}

function rateLimitHeaders(remaining: number, resetIn: number, req: NextRequest) {
  return {
    "X-RateLimit-Remaining": String(remaining),
    "X-RateLimit-Reset": String(resetIn),
    "Cache-Control": "no-store",
    ...corsHeaders(req),
    ...securityHeaders(),
  };
}

// POST /api/uk-tax — full tax breakdown
export async function POST(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  const key = getRateLimitKey(req);
  const rl = checkRateLimit(key, STANDARD_CONFIG);
  if (!rl.allowed) return build429(rl.resetIn, rl.remaining, req);

  let body: Partial<UkTaxInput>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400, headers: { ...corsHeaders(req), ...securityHeaders() } });
  }

  const grossAnnual = validateCurrency(body.grossAnnual ?? 0, 10_000_000);
  const pensionContributionAnnual = validateCurrency(body.pensionContributionAnnual ?? 0, 1_000_000);
  const salarySacrificeAnnual = validateCurrency(body.salarySacrificeAnnual ?? 0, 1_000_000);
  const giftAidAnnual = validateCurrency(body.giftAidAnnual ?? 0, 100_000);

  const validCountries = ["england", "scotland", "wales", "northern_ireland"] as const;
  const country = validCountries.includes(body.country as typeof validCountries[number])
    ? (body.country as UkTaxInput["country"])
    : "england";

  const validPlans = ["none", "plan1", "plan2", "plan4", "postgraduate"] as const;
  const studentLoanPlan = validPlans.includes(body.studentLoanPlan as typeof validPlans[number])
    ? (body.studentLoanPlan as UkTaxInput["studentLoanPlan"])
    : "none";

  const input: UkTaxInput = {
    grossAnnual,
    country,
    studentLoanPlan,
    pensionContributionAnnual,
    salarySacrificeAnnual,
    giftAidAnnual,
  };

  const result = computeFullUkTaxBreakdown(input);

  return NextResponse.json(
    { input, result },
    { headers: rateLimitHeaders(rl.remaining, rl.resetIn, req) }
  );
}

// GET /api/uk-tax — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", service: "uk-tax-api", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=60", ...corsHeaders(req), ...securityHeaders() } }
  );
}
