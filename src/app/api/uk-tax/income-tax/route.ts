import { NextRequest, NextResponse } from "next/server";
import { computeIncomeTax, getIncomeTaxBands, type Country } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function parseCountry(c: unknown): Country {
  const valid = ["england", "scotland", "wales", "northern_ireland"] as const;
  return valid.includes(c as typeof valid[number]) ? (c as Country) : "england";
}

// GET /api/uk-tax/income-tax — income tax on gross income with pension relief
// Query params: grossAnnual, country, pensionAnnual
export async function GET(req: NextRequest) {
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

  const url = new URL(req.url);
  const grossAnnual = validateCurrency(Number(url.searchParams.get("grossAnnual") ?? 0), 10_000_000);
  const country = parseCountry(url.searchParams.get("country"));
  const pensionAnnual = validateCurrency(Number(url.searchParams.get("pensionAnnual") ?? 0), 1_000_000);

  // Salary sacrifice reduces gross income for tax purposes
  const netGross = Math.max(0, grossAnnual - pensionAnnual);
  const incomeTax = computeIncomeTax(netGross, country);
  const taxBands = getIncomeTaxBands(netGross, country);

  return NextResponse.json(
    { incomeTax, taxBands },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), "Cache-Control": "public, max-age=60", ...corsHeaders(req), ...securityHeaders() } }
  );
}

// POST /api/uk-tax/income-tax — income tax on taxable profit
// Body: { taxableIncome, country }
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

  let body: { taxableIncome?: unknown; country?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const taxableIncome = validateCurrency(body.taxableIncome as number ?? 0, 10_000_000);
  const country = parseCountry(body.country);

  const incomeTax = computeIncomeTax(taxableIncome, country);

  return NextResponse.json(
    { incomeTax },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), "Cache-Control": "no-store", ...corsHeaders(req), ...securityHeaders() } }
  );
}
