import { NextRequest, NextResponse } from "next/server";
import { DIVIDEND_RATES, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";
import { validateBody } from "@/lib/api-validation";
import { DividendSchema } from "@/lib/api-schemas";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

type TaxBand = "basic" | "higher" | "additional";

// POST /api/uk-tax/dividend — dividend tax calculation
// Body: { dividendAmount, incomeTaxBand }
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

  const parsed = await validateBody(req, DividendSchema);
  if ("error" in parsed) return parsed.error;

  const { dividendAmount, incomeTaxBand } = parsed.data;

  const rates: Record<TaxBand, number> = {
    basic: DIVIDEND_RATES.basicRate,
    higher: DIVIDEND_RATES.higherRate,
    additional: DIVIDEND_RATES.additionalRate,
  };
  const rateLabels: Record<TaxBand, string> = {
    basic: "Basic 8.75%",
    higher: "Higher 33.75%",
    additional: "Additional 39.35%",
  };

  const allowance = DIVIDEND_RATES.allowance;
  const afterAllowance = Math.max(0, dividendAmount - allowance);
  const basicRateBand = UK_INCOME_TAX_BANDS.basicRate.threshold;
  const higherRateBand = UK_INCOME_TAX_BANDS.higherRate.threshold;
  const basicRatePortion = Math.min(afterAllowance, basicRateBand);
  const higherRatePortion = Math.max(0, Math.min(afterAllowance - basicRateBand, higherRateBand - basicRateBand));
  const additionalRatePortion = Math.max(0, afterAllowance - higherRateBand);
  // Dividend tax: each portion taxed at respective dividend rate
  const tax = basicRatePortion * rates.basic + higherRatePortion * rates.higher + additionalRatePortion * rates.additional;
  const net = dividendAmount - tax;
  const effectiveRate = dividendAmount > 0 && Number.isFinite(tax / dividendAmount) ? tax / dividendAmount : 0;

  return NextResponse.json(
    {
      dividendAmount,
      incomeTaxBand,
      allowance,
      afterAllowance,
      basicRatePortion,
      higherRatePortion,
      additionalRatePortion,
      tax,
      net,
      effectiveRate,
      taxYear: "2026-27",
      rates: {
        allowance: DIVIDEND_RATES.allowance,
        basic: DIVIDEND_RATES.basicRate,
        higher: DIVIDEND_RATES.higherRate,
        additional: DIVIDEND_RATES.additionalRate,
      },
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/dividend — health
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
    { status: "ok", endpoint: "dividend", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
