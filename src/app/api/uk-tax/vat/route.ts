import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { validateBody } from "@/lib/api-validation";
import { VATSchema } from "@/lib/api-schemas";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

// UK VAT rates as of 2024-25
const VAT_RATES: Record<string, number> = {
  standard: 20,
  reduced: 5,
  zero: 0,
};

// POST /api/uk-tax/vat — VAT calculation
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

  const validated = await validateBody(req, VATSchema);
  if ("error" in validated) return validated.error;

  const { amount, rateType, customRate, mode } = validated.data;

  const effectiveRate = rateType === "custom" ? customRate : (VAT_RATES[rateType] ?? 20);
  const vatAmount = mode === "add"
    ? amount * (effectiveRate / 100)
    : amount - (amount / (1 + effectiveRate / 100));
  const grossAmount = mode === "add" ? amount + vatAmount : amount;
  const netAmount = mode === "add" ? amount : amount - vatAmount;

  return NextResponse.json(
    {
      amount,
      rateType,
      customRate,
      mode,
      effectiveRate,
      vatAmount,
      grossAmount,
      netAmount,
      taxYear: "2024-25",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/vat — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "vat", method: "POST required", taxYear: "2024-25" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
