import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";
import { validateBody } from "@/lib/api-validation";
import { SavingsSchema } from "@/lib/api-schemas";
import { PSA_LIMITS, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

const MARGINAL_RATES: Record<string, number> = {
  basic: UK_INCOME_TAX_BANDS.basicRate.rate,
  higher: UK_INCOME_TAX_BANDS.higherRate.rate,
  additional: UK_INCOME_TAX_BANDS.additionalRate.rate,
};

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

  const parsed = await validateBody(req, SavingsSchema);
  if ("error" in parsed) return parsed.error;

  const { savingsBalance, annualRate, incomeTaxBand } = parsed.data;

  const grossInterest = savingsBalance * (annualRate / 100);
  const psaLimit = PSA_LIMITS[incomeTaxBand] ?? 0;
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
  const key = getRateLimitKey(req);
  const rl = checkRateLimit(key, CONFIG);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetIn / 1000)), ...corsHeaders(req), ...securityHeaders() } }
    );
  }

  return NextResponse.json(
    { status: "ok", endpoint: "savings", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
