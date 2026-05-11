/**
 * POST /api/uk-tax/stamp-duty - Stamp Duty Land Tax / LBTT / WLT
 *
 * @summary Calculate property purchase taxes across UK nations.
 * @description Supports SDLT (England/Northern Ireland), LBTT (Scotland), and WLT (Wales).
 *   England rates: nil 0%, 2% (£125k-£250k), 5% (£250k-£925k), 10% (£925k-£1.5m), 12% (>£1.5m)
 *   First-time buyer relief: nil up to £425k, 5% on £425k-£625k
 *   Additional property surcharge: +3% on portion above £125k
 *
 * @tag UK Tax
 * @tag Stamp Duty
 *
 * @requestBody
 *   - propertyPrice: number (optional, default 350000, range 0-100000000)
 *   - isFirstTimeBuyer: boolean (optional, default false)
 *   - isAdditionalProperty: boolean (optional, default false)
 *   - country: string (optional, default: england, one of: england, scotland, wales, northern_ireland)
 *
 * @example POST /api/uk-tax/stamp-duty
 *   Body: { "propertyPrice": 350000, "isFirstTimeBuyer": true, "country": "england" }
 *
 * @response 200 - Returns stampDuty, effectiveRate, breakdown, taxYear
 * @response 400 - Invalid JSON body
 * @response 429 - Rate limit exceeded (Retry-After header provided)
 *
 * @sdltrates
 *   Nil rate: £0-£125,000
 *   2%: £125,001-£250,000
 *   5%: £250,001-£925,000
 *   10%: £925,001-£1,500,000
 *   12%: above £1,500,000
 *
 * @lbtt-rates (Scotland 2024-25)
 *   Nil rate: £0-£145,000
 *   2%: £145,001-£175,000
 *   5%: £175,001-£250,000
 *   10%: £250,001+
 *
 * @wlt-rates (Wales 2024-25)
 *   Nil rate: £0-£225,000
 *   6%: £225,001-£400,000
 *   7.5%: £400,001-£1,750,000
 *   10%: above £1,750,000
 */

import { NextRequest, NextResponse } from "next/server";
import { STAMP_DUTY_RATES, computeStampDuty } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// Scotland LBTT 2024-25
const LBTT_RATES = {
  nilRateThreshold: 145000,
  starterRate: 0.02,
  starterThreshold: 175000,
  basicRate: 0.05,
  higherRate: 0.10,
  higherThreshold: 250000,
  additionalRate: 0.12,
};

function computeLBTT(price: number): number {
  if (price <= LBTT_RATES.nilRateThreshold) return 0;
  const taxable = price - LBTT_RATES.nilRateThreshold;
  if (taxable <= 0) return 0;
  if (taxable <= LBTT_RATES.starterThreshold - LBTT_RATES.nilRateThreshold) {
    return taxable * LBTT_RATES.starterRate;
  }
  let tax = (LBTT_RATES.starterThreshold - LBTT_RATES.nilRateThreshold) * LBTT_RATES.starterRate;
  const remaining = taxable - (LBTT_RATES.starterThreshold - LBTT_RATES.nilRateThreshold);
  if (remaining <= LBTT_RATES.higherThreshold - LBTT_RATES.starterThreshold) {
    return tax + remaining * LBTT_RATES.basicRate;
  }
  tax += (LBTT_RATES.higherThreshold - LBTT_RATES.starterThreshold) * LBTT_RATES.basicRate;
  const aboveHigher = remaining - (LBTT_RATES.higherThreshold - LBTT_RATES.starterThreshold);
  return tax + aboveHigher * LBTT_RATES.higherRate;
}

// Wales WLT 2024-25
const WLT_RATES = {
  nilRateThreshold: 225000,
  standardRate: 0.06,
  higherRate: 0.075,
  higherThreshold: 400000,
  additionalRate: 0.10,
};

function computeWLT(price: number): number {
  if (price <= WLT_RATES.nilRateThreshold) return 0;
  const taxable = price - WLT_RATES.nilRateThreshold;
  if (taxable <= WLT_RATES.higherThreshold - WLT_RATES.nilRateThreshold) {
    return taxable * WLT_RATES.standardRate;
  }
  const standardAmount = (WLT_RATES.higherThreshold - WLT_RATES.nilRateThreshold) * WLT_RATES.standardRate;
  const remaining = taxable - (WLT_RATES.higherThreshold - WLT_RATES.nilRateThreshold);
  if (remaining <= 1_500_000 - WLT_RATES.higherThreshold) {
    return standardAmount + remaining * WLT_RATES.higherRate;
  }
  return standardAmount + 1_500_000 * WLT_RATES.higherRate + (remaining - 1_500_000) * WLT_RATES.additionalRate;
}

// POST /api/uk-tax/stamp-duty — SDLT / LBTT / WLT calculation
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

  let body: { propertyPrice?: unknown; isFirstTimeBuyer?: unknown; isAdditionalProperty?: unknown; country?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const propertyPrice = clamp(Number(body.propertyPrice ?? 350000), 0, 100_000_000);
  const isFirstTimeBuyer = Boolean(body.isFirstTimeBuyer);
  const isAdditionalProperty = Boolean(body.isAdditionalProperty);
  const country = ["england", "scotland", "wales", "northern_ireland"].includes(body.country as string)
    ? (body.country as string)
    : "england";

  let stampDuty: number;
  let breakdown: { label: string; amount: number }[] = [];
  let effectiveRate = 0;
  const SDLT = STAMP_DUTY_RATES;

  if (country === "scotland") {
    stampDuty = computeLBTT(propertyPrice);
  } else if (country === "wales") {
    stampDuty = computeWLT(propertyPrice);
  } else {
    // England / Northern Ireland
    stampDuty = computeStampDuty(propertyPrice, isFirstTimeBuyer);

    if (isAdditionalProperty && propertyPrice > SDLT.nilRateThreshold) {
      const baseSDLT = stampDuty;
      const surchargeAmount = (propertyPrice - SDLT.nilRateThreshold) * SDLT.surchargeRate;
      stampDuty = baseSDLT + surchargeAmount;
    }

    if (propertyPrice > 0) {
      if (isFirstTimeBuyer && propertyPrice <= 625000) {
        if (propertyPrice <= SDLT.firstTimeBuyerThreshold) {
          breakdown.push({ label: "First-time buyer nil rate", amount: 0 });
        } else {
          breakdown.push({ label: "First-time buyer (5%)", amount: (propertyPrice - SDLT.firstTimeBuyerThreshold) * 0.05 });
        }
      } else {
        if (propertyPrice <= SDLT.nilRateThreshold) {
          breakdown.push({ label: "Nil rate", amount: 0 });
        } else if (propertyPrice <= SDLT.lowerRateThreshold) {
          breakdown.push({ label: `${SDLT.nilRateThreshold.toLocaleString()} nil rate`, amount: 0 });
          breakdown.push({ label: `Next ${(SDLT.lowerRateThreshold - SDLT.nilRateThreshold).toLocaleString()} at 2%`, amount: (propertyPrice - SDLT.nilRateThreshold) * 0.02 });
        } else if (propertyPrice <= SDLT.higherRateThreshold) {
          breakdown.push({ label: "Nil rate", amount: 0 });
          breakdown.push({ label: "£125k-£250k at 2%", amount: 2500 });
          breakdown.push({ label: "£250k-£925k at 5%", amount: (propertyPrice - SDLT.lowerRateThreshold) * 0.05 });
        } else if (propertyPrice <= SDLT.additionalHigherThreshold) {
          breakdown.push({ label: "Nil rate", amount: 0 });
          breakdown.push({ label: "£125k-£250k at 2%", amount: 2500 });
          breakdown.push({ label: "£250k-£925k at 5%", amount: 37500 });
          breakdown.push({ label: "£925k-£1.5m at 10%", amount: (propertyPrice - SDLT.higherRateThreshold) * 0.10 });
        } else {
          breakdown.push({ label: "Nil rate", amount: 0 });
          breakdown.push({ label: "£125k-£250k at 2%", amount: 2500 });
          breakdown.push({ label: "£250k-£925k at 5%", amount: 37500 });
          breakdown.push({ label: "£925k-£1.5m at 10%", amount: 57500 });
          breakdown.push({ label: "Above £1.5m at 12%", amount: (propertyPrice - SDLT.additionalHigherThreshold) * 0.12 });
        }
      }
      if (isAdditionalProperty && propertyPrice > SDLT.nilRateThreshold) {
        breakdown.push({ label: "Additional property surcharge (3%)", amount: (propertyPrice - SDLT.nilRateThreshold) * 0.03 });
      }
    }
  }

  effectiveRate = propertyPrice > 0 ? stampDuty / propertyPrice : 0;

  return NextResponse.json(
    { propertyPrice, stampDuty, effectiveRate, breakdown, country, taxYear: "2024-25" },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/stamp-duty — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "stamp-duty", method: "POST required", taxYear: "2024-25" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
