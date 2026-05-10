import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

// Personal Savings Allowance limits (frozen at 2024-25 rates)
const PSA_LIMITS: Record<string, number> = { basic: 1000, higher: 500, additional: 0 };
// Marginal tax rates for savings
const MARGINAL_RATES: Record<string, number> = { basic: 0.20, higher: 0.40, additional: 0.45 };

type TaxBand = "basic" | "higher" | "additional";

function parseTaxBand(b: unknown): TaxBand {
  const valid: TaxBand[] = ["basic", "higher", "additional"];
  return valid.includes(b as TaxBand) ? (b as TaxBand) : "basic";
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// POST /api/uk-tax/savings — savings interest tax calculation
// Body: { savingsBalance, annualRate, incomeTaxBand }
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

  let body: { savingsBalance?: unknown; annualRate?: unknown; incomeTaxBand?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const savingsBalance = clamp(Number(body.savingsBalance ?? 0), 0, 10_000_000);
  const annualRate = clamp(Number(body.annualRate ?? 0), 0, 100);
  const incomeTaxBand = parseTaxBand(body.incomeTaxBand);

  const grossInterest = savingsBalance * (annualRate / 100);
  const psaLimit = PSA_LIMITS[incomeTaxBand];
  const taxableInterest = Math.max(0, grossInterest - psaLimit);
  const taxOnInterest = taxableInterest * MARGINAL_RATES[incomeTaxBand];
  const netInterest = grossInterest - taxOnInterest;
  const effectiveRate = grossInterest > 0 ? taxOnInterest / grossInterest : 0;
  const netAPY = savingsBalance > 0 ? (netInterest / savingsBalance) * 100 : 0;

  return NextResponse.json(
    {
      savingsBalance,
      annualRate,
      incomeTaxBand,
      grossInterest,
      psaLimit,
      taxableInterest,
      taxOnInterest,
      netInterest,
      effectiveRate,
      netAPY,
      taxYear: "2026-27",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/savings — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "savings", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
