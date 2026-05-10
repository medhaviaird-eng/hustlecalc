import { NextRequest, NextResponse } from "next/server";
import { computeMarriageAllowance, type Country } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function parseCountry(c: unknown): Country {
  const valid = ["england", "scotland", "wales", "northern_ireland"] as const;
  return valid.includes(c as typeof valid[number]) ? (c as Country) : "england";
}

// POST /api/uk-tax/marriage-allowance — Marriage Allowance eligibility
// Body: { lowerEarnerIncome, higherEarnerIncome, country }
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

  let body: { lowerEarnerIncome?: unknown; higherEarnerIncome?: unknown; country?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const lowerEarnerIncome = validateCurrency(body.lowerEarnerIncome as number ?? 0, 10_000_000);
  const higherEarnerIncome = validateCurrency(body.higherEarnerIncome as number ?? 0, 10_000_000);
  const country = parseCountry(body.country);

  const result = computeMarriageAllowance(lowerEarnerIncome, higherEarnerIncome, country);

  return NextResponse.json(
    result,
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/marriage-allowance — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "marriage-allowance", method: "POST required" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
