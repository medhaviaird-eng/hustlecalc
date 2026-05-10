import { NextRequest, NextResponse } from "next/server";
import { DIVIDEND_RATES, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { validateCurrency } from "@/lib/validation";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

type TaxBand = "basic" | "higher" | "additional";

function parseTaxBand(b: unknown): TaxBand {
  const valid: TaxBand[] = ["basic", "higher", "additional"];
  return valid.includes(b as TaxBand) ? (b as TaxBand) : "basic";
}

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

  let body: { dividendAmount?: unknown; incomeTaxBand?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const dividendAmount = validateCurrency(body.dividendAmount as number ?? 0, 10_000_000);
  const incomeTaxBand = parseTaxBand(body.incomeTaxBand);

  const rates: Record<TaxBand, number> = {
    basic: DIVIDEND_RATES.basicRate,
    higher: DIVIDEND_RATES.higherRate,
    additional: DIVIDEND_RATES.additionalRate,
  };
  const rateLabels: Record<TaxBand, string> = {
    basic: "Basic 8%",
    higher: "Higher 33%",
    additional: "Additional 39%",
  };

  const allowance = DIVIDEND_RATES.allowance;
  const afterAllowance = Math.max(0, dividendAmount - allowance);
  const basicRateBand = UK_INCOME_TAX_BANDS.basicRate.threshold;
  const basicRatePortion = Math.min(afterAllowance, basicRateBand);
  const higherRatePortion = Math.max(0, afterAllowance - basicRateBand);
  const rate = rates[incomeTaxBand];
  const tax = basicRatePortion * rates.basic + higherRatePortion * rate;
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
      tax,
      net,
      effectiveRate,
      taxYear: "2024-25",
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

  return NextResponse.json(
    { status: "ok", endpoint: "dividend", method: "POST required", taxYear: "2024-25" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
