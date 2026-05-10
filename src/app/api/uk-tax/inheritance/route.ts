import { NextRequest, NextResponse } from "next/server";
import { INHERITANCE_TAX } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function parseGiftTiming(t: unknown): keyof typeof INHERITANCE_TAX.taperThresholds | "none" {
  const valid = ["none", "3_4", "4_5", "5_6", "6_7"] as const;
  return valid.includes(t as typeof valid[number])
    ? (t as typeof valid[number])
    : "none";
}

// POST /api/uk-tax/inheritance — Inheritance Tax calculation
// Body: { estateValue, giftsInLast7Years, giftTiming, annualGiftsFromIncome,
//         charityPercentage, spouseExemption, residenceNilRateBandUsed }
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

  let body: {
    estateValue?: unknown; giftsInLast7Years?: unknown; giftTiming?: unknown;
    annualGiftsFromIncome?: unknown; charityPercentage?: unknown;
    spouseExemption?: unknown; residenceNilRateBandUsed?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const estateValue = clamp(Number(body.estateValue ?? 0), 0, 100_000_000);
  const giftsInLast7Years = clamp(Number(body.giftsInLast7Years ?? 0), 0, 10_000_000);
  const giftTiming = parseGiftTiming(body.giftTiming);
  const annualGiftsFromIncome = clamp(Number(body.annualGiftsFromIncome ?? 0), 0, 1_000_000);
  const charityPercentage = clamp(Number(body.charityPercentage ?? 0), 0, 100);
  const spouseExemption = Boolean(body.spouseExemption);
  const residenceNilRateBandUsed = clamp(Number(body.residenceNilRateBandUsed ?? 0), 0, 1_000_000);

  // Nil-rate band
  const nilRateBand = INHERITANCE_TAX.nilRateBand;
  const residenceNilRateBand = INHERITANCE_TAX.residenceNilRateBand;
  const effectiveNilRateBand = spouseExemption ? nilRateBand * 2 : nilRateBand;
  const totalNilRateBand = effectiveNilRateBand + Math.min(residenceNilRateBandUsed, residenceNilRateBand);

  // Charity
  const charityAmount = (charityPercentage / 100) * estateValue;
  const usesReducedRate = charityPercentage >= 10;
  const ihtRate = usesReducedRate ? INHERITANCE_TAX.reducedRate : INHERITANCE_TAX.taxRate;

  // Taxable estate
  const estateAfterCharity = Math.max(0, estateValue - charityAmount);
  const taxableEstate = Math.max(0, estateAfterCharity - totalNilRateBand);

  // Gift taper
  let giftTax = 0;
  const exemptGifts = annualGiftsFromIncome;
  const chargeableGifts = Math.max(0, giftsInLast7Years - exemptGifts);
  if (chargeableGifts > 0 && giftTiming !== "none") {
    const taperRate = INHERITANCE_TAX.taperThresholds[giftTiming];
    giftTax = chargeableGifts * INHERITANCE_TAX.taxRate * taperRate;
  }

  // IHT totals
  const estateIHT = taxableEstate * ihtRate;
  const totalIHT = estateIHT + giftTax;
  const effectiveRate = estateValue > 0 ? totalIHT / estateValue : 0;

  return NextResponse.json(
    {
      estateValue,
      giftsInLast7Years,
      giftTiming,
      annualGiftsFromIncome,
      charityPercentage,
      spouseExemption,
      residenceNilRateBandUsed,
      charityAmount,
      effectiveNilRateBand,
      totalNilRateBand,
      taxableEstate,
      estateIHT,
      giftTax,
      totalIHT,
      effectiveRate,
      ihtRate,
      taxYear: "2026-27",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/inheritance — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "inheritance", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
