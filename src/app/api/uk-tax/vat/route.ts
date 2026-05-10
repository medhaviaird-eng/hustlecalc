import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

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

  let body: { amount?: unknown; rateType?: unknown; customRate?: unknown; mode?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const amount = clamp(Number(body.amount ?? 0), 0, 1_000_000_000);
  const rateType = ["standard", "reduced", "zero", "custom"].includes(body.rateType as string)
    ? (body.rateType as string)
    : "standard";
  const customRate = clamp(Number(body.customRate ?? 20), 0, 100);
  const mode = body.mode === "remove" ? "remove" : "add";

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
