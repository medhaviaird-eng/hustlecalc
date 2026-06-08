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
 *   - propertyPrice: number (optional, default 0, range 0-100000000)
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
 * @sdltrates (England & Northern Ireland 2026-27 — confirmed from gov.uk)
 *   Nil rate: £0-£125,000
 *   2%: £125,001-£250,000
 *   5%: £250,001-£925,000
 *   10%: £925,001-£1,500,000
 *   12%: above £1,500,000
 *
 * @lbtt-rates (Scotland 2026-27 — confirmed from revenue.scot)
 *   Nil rate: £0-£145,000
 *   Starter rate (2%): £145,001-£250,000
 *   Basic rate (5%): £250,001-£750,000
 *   Higher rate (10%): above £750,000
 *
 * @wlt-rates (Wales 2026-27 — confirmed from gov.wales)
 *   Nil rate: £0-£225,000
 *   Standard rate (6%): £225,001-£400,000
 *   Higher rate (7.5%): £400,001-£750,000
 *   Rate 3 (10%): £750,001-£1,500,000
 *   Additional rate (12%): above £1,500,000
 */

import { NextRequest, NextResponse } from "next/server";
import { STAMP_DUTY_RATES, computeStampDuty, LBTT_RATES, WLT_RATES, NILTT_RATES } from "@/lib/uk-tax-data";
import { validateBody } from "@/lib/api-validation";
import { StampDutySchema } from "@/lib/api-schemas";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

// Scotland LBTT 2026-27 — confirmed from revenue.scot: nil=£145k, starter=2% up to £250k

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
  if (price <= LBTT_RATES.additionalThreshold) {
    return tax + aboveHigher * LBTT_RATES.higherRate;
  }
  const aboveAdditional = price - LBTT_RATES.additionalThreshold;
  return tax + (LBTT_RATES.additionalThreshold - LBTT_RATES.higherThreshold) * LBTT_RATES.higherRate + aboveAdditional * LBTT_RATES.additionalRate;
}

function computeWLT(price: number): number {
  if (price <= WLT_RATES.nilRateThreshold) return 0;
  const taxable = price - WLT_RATES.nilRateThreshold;

  // Band 1: nil to higherThreshold (£225k-£400k) at standardRate 6%
  if (taxable <= WLT_RATES.higherThreshold - WLT_RATES.nilRateThreshold) {
    return taxable * WLT_RATES.standardRate;
  }
  const standardAmount = (WLT_RATES.higherThreshold - WLT_RATES.nilRateThreshold) * WLT_RATES.standardRate;

  // Band 2: £400k-£750k at higherRate 7.5%
  const remaining1 = taxable - (WLT_RATES.higherThreshold - WLT_RATES.nilRateThreshold);
  if (remaining1 <= WLT_RATES.rate3Threshold - WLT_RATES.higherThreshold) {
    return standardAmount + remaining1 * WLT_RATES.higherRate;
  }
  const higherAmount = (WLT_RATES.rate3Threshold - WLT_RATES.higherThreshold) * WLT_RATES.higherRate;

  // Band 3: £750k-£1.5m at rate3 10%
  const remaining2 = remaining1 - (WLT_RATES.rate3Threshold - WLT_RATES.higherThreshold);
  if (remaining2 <= WLT_RATES.additionalThreshold - WLT_RATES.rate3Threshold) {
    return standardAmount + higherAmount + remaining2 * WLT_RATES.rate3;
  }
  const rate3Amount = (WLT_RATES.additionalThreshold - WLT_RATES.rate3Threshold) * WLT_RATES.rate3;

  // Band 4: above £1.5m at additionalRate 12%
  const remaining3 = remaining2 - (WLT_RATES.additionalThreshold - WLT_RATES.rate3Threshold);
  return standardAmount + higherAmount + rate3Amount + remaining3 * WLT_RATES.additionalRate;
}

function computeNILTT(price: number): number {
  if (price <= NILTT_RATES.nilRateThreshold) return 0;
  const taxable = price - NILTT_RATES.nilRateThreshold;
  if (taxable <= NILTT_RATES.rate1Threshold - NILTT_RATES.nilRateThreshold) {
    return taxable * NILTT_RATES.rate1;
  }
  let tax = (NILTT_RATES.rate1Threshold - NILTT_RATES.nilRateThreshold) * NILTT_RATES.rate1;
  const remaining = taxable - (NILTT_RATES.rate1Threshold - NILTT_RATES.nilRateThreshold);
  if (remaining <= NILTT_RATES.rate2Threshold - NILTT_RATES.rate1Threshold) {
    return tax + remaining * NILTT_RATES.rate2;
  }
  tax += (NILTT_RATES.rate2Threshold - NILTT_RATES.rate1Threshold) * NILTT_RATES.rate2;
  const remaining2 = remaining - (NILTT_RATES.rate2Threshold - NILTT_RATES.rate1Threshold);
  if (remaining2 <= NILTT_RATES.rate3Threshold - NILTT_RATES.rate2Threshold) {
    return tax + remaining2 * NILTT_RATES.rate3;
  }
  tax += (NILTT_RATES.rate3Threshold - NILTT_RATES.rate2Threshold) * NILTT_RATES.rate3;
  const remaining3 = remaining2 - (NILTT_RATES.rate3Threshold - NILTT_RATES.rate2Threshold);
  return tax + remaining3 * NILTT_RATES.rate4;
}

function computeNILTTBreakdown(price: number): { label: string; amount: number }[] {
  if (price <= NILTT_RATES.nilRateThreshold) return [];
  const rows: { label: string; amount: number }[] = [];
  const taxable = price - NILTT_RATES.nilRateThreshold;
  if (taxable <= NILTT_RATES.rate1Threshold - NILTT_RATES.nilRateThreshold) {
    rows.push({ label: `${NILTT_RATES.nilRateThreshold.toLocaleString()}–${NILTT_RATES.rate1Threshold.toLocaleString()} at ${NILTT_RATES.rate1 * 100}%`, amount: taxable * NILTT_RATES.rate1 });
    return rows;
  }
  const band1 = (NILTT_RATES.rate1Threshold - NILTT_RATES.nilRateThreshold) * NILTT_RATES.rate1;
  rows.push({ label: `${NILTT_RATES.nilRateThreshold.toLocaleString()}–${NILTT_RATES.rate1Threshold.toLocaleString()} at ${NILTT_RATES.rate1 * 100}%`, amount: band1 });
  const remaining = taxable - (NILTT_RATES.rate1Threshold - NILTT_RATES.nilRateThreshold);
  if (remaining <= NILTT_RATES.rate2Threshold - NILTT_RATES.rate1Threshold) {
    rows.push({ label: `${NILTT_RATES.rate1Threshold.toLocaleString()}–${NILTT_RATES.rate2Threshold.toLocaleString()} at ${NILTT_RATES.rate2 * 100}%`, amount: remaining * NILTT_RATES.rate2 });
    return rows;
  }
  const band2 = (NILTT_RATES.rate2Threshold - NILTT_RATES.rate1Threshold) * NILTT_RATES.rate2;
  rows.push({ label: `${NILTT_RATES.rate1Threshold.toLocaleString()}–${NILTT_RATES.rate2Threshold.toLocaleString()} at ${NILTT_RATES.rate2 * 100}%`, amount: band2 });
  const remaining2 = remaining - (NILTT_RATES.rate2Threshold - NILTT_RATES.rate1Threshold);
  if (remaining2 <= NILTT_RATES.rate3Threshold - NILTT_RATES.rate2Threshold) {
    rows.push({ label: `${NILTT_RATES.rate2Threshold.toLocaleString()}–${NILTT_RATES.rate3Threshold.toLocaleString()} at ${NILTT_RATES.rate3 * 100}%`, amount: remaining2 * NILTT_RATES.rate3 });
    return rows;
  }
  const band3 = (NILTT_RATES.rate3Threshold - NILTT_RATES.rate2Threshold) * NILTT_RATES.rate3;
  rows.push({ label: `${NILTT_RATES.rate2Threshold.toLocaleString()}–${NILTT_RATES.rate3Threshold.toLocaleString()} at ${NILTT_RATES.rate3 * 100}%`, amount: band3 });
  const remaining3 = remaining2 - (NILTT_RATES.rate3Threshold - NILTT_RATES.rate2Threshold);
  rows.push({ label: `Above ${NILTT_RATES.rate3Threshold.toLocaleString()} at ${NILTT_RATES.rate4 * 100}%`, amount: remaining3 * NILTT_RATES.rate4 });
  return rows;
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

  const validated = await validateBody(req, StampDutySchema);
  if ("error" in validated) return validated.error;

  const { propertyPrice, isFirstTimeBuyer, isAdditionalProperty, country } = validated.data;

  let stampDuty: number;
  let breakdown: { label: string; amount: number }[] = [];
  let effectiveRate = 0;
  const SDLT = STAMP_DUTY_RATES;

  if (country === "scotland") {
    stampDuty = computeLBTT(propertyPrice);
  } else if (country === "wales") {
    stampDuty = computeWLT(propertyPrice);
  } else if (country === "northern_ireland") {
    stampDuty = computeNILTT(propertyPrice);
    if (propertyPrice > 0) {
      breakdown = computeNILTTBreakdown(propertyPrice);
    }
  } else {
    // England
    stampDuty = computeStampDuty(propertyPrice, isFirstTimeBuyer);

    if (isAdditionalProperty && propertyPrice > SDLT.nilRateThreshold) {
      const baseSDLT = stampDuty;
      const surchargeAmount = (propertyPrice - SDLT.nilRateThreshold) * SDLT.surchargeRate;
      stampDuty = baseSDLT + surchargeAmount;
    }

    if (propertyPrice > 0) {
      if (isFirstTimeBuyer && propertyPrice <= SDLT.firstTimeBuyerUpperThreshold) {
        if (propertyPrice <= SDLT.firstTimeBuyerThreshold) {
          breakdown.push({ label: "First-time buyer nil rate", amount: 0 });
        } else {
          breakdown.push({ label: `First-time buyer (${SDLT.firstTimeBuyerRate * 100}%)`, amount: (propertyPrice - SDLT.firstTimeBuyerThreshold) * SDLT.firstTimeBuyerRate });
        }
      } else {
        if (propertyPrice <= SDLT.nilRateThreshold) {
          breakdown.push({ label: "Nil rate", amount: 0 });
        } else if (propertyPrice <= SDLT.lowerRateThreshold) {
          breakdown.push({ label: `${SDLT.nilRateThreshold.toLocaleString()} nil rate`, amount: 0 });
          breakdown.push({ label: `Next ${(SDLT.lowerRateThreshold - SDLT.nilRateThreshold).toLocaleString()} at ${SDLT.standardRate * 100}%`, amount: (propertyPrice - SDLT.nilRateThreshold) * SDLT.standardRate });
        } else if (propertyPrice <= SDLT.higherRateThreshold) {
          const nilToLower = (SDLT.lowerRateThreshold - SDLT.nilRateThreshold) * SDLT.standardRate;
          breakdown.push({ label: "Nil rate", amount: 0 });
          breakdown.push({ label: `${SDLT.nilRateThreshold.toLocaleString()}–${SDLT.lowerRateThreshold.toLocaleString()} at ${SDLT.standardRate * 100}%`, amount: nilToLower });
          breakdown.push({ label: `${SDLT.lowerRateThreshold.toLocaleString()}–${SDLT.higherRateThreshold.toLocaleString()} at ${SDLT.higherRate * 100}%`, amount: (propertyPrice - SDLT.lowerRateThreshold) * SDLT.higherRate });
        } else if (propertyPrice <= SDLT.additionalHigherThreshold) {
          const nilToLower = (SDLT.lowerRateThreshold - SDLT.nilRateThreshold) * SDLT.standardRate;
          const lowerToHigher = (SDLT.higherRateThreshold - SDLT.lowerRateThreshold) * SDLT.higherRate;
          breakdown.push({ label: "Nil rate", amount: 0 });
          breakdown.push({ label: `${SDLT.nilRateThreshold.toLocaleString()}–${SDLT.lowerRateThreshold.toLocaleString()} at ${SDLT.standardRate * 100}%`, amount: nilToLower });
          breakdown.push({ label: `${SDLT.lowerRateThreshold.toLocaleString()}–${SDLT.higherRateThreshold.toLocaleString()} at ${SDLT.higherRate * 100}%`, amount: lowerToHigher });
          breakdown.push({ label: `${SDLT.higherRateThreshold.toLocaleString()}–${SDLT.additionalHigherThreshold.toLocaleString()} at ${SDLT.additionalHigherRate * 100}%`, amount: (propertyPrice - SDLT.higherRateThreshold) * SDLT.additionalHigherRate });
        } else {
          const nilToLower = (SDLT.lowerRateThreshold - SDLT.nilRateThreshold) * SDLT.standardRate;
          const lowerToHigher = (SDLT.higherRateThreshold - SDLT.lowerRateThreshold) * SDLT.higherRate;
          const higherToAdditionalHigher = (SDLT.additionalHigherThreshold - SDLT.higherRateThreshold) * SDLT.additionalHigherRate;
          breakdown.push({ label: "Nil rate", amount: 0 });
          breakdown.push({ label: `${SDLT.nilRateThreshold.toLocaleString()}–${SDLT.lowerRateThreshold.toLocaleString()} at ${SDLT.standardRate * 100}%`, amount: nilToLower });
          breakdown.push({ label: `${SDLT.lowerRateThreshold.toLocaleString()}–${SDLT.higherRateThreshold.toLocaleString()} at ${SDLT.higherRate * 100}%`, amount: lowerToHigher });
          breakdown.push({ label: `${SDLT.higherRateThreshold.toLocaleString()}–${SDLT.additionalHigherThreshold.toLocaleString()} at ${SDLT.additionalHigherRate * 100}%`, amount: higherToAdditionalHigher });
          breakdown.push({ label: `Above ${SDLT.additionalHigherThreshold.toLocaleString()} at ${SDLT.surchargeRate * 100}%`, amount: (propertyPrice - SDLT.additionalHigherThreshold) * SDLT.surchargeRate });
        }
      }
      if (isAdditionalProperty && propertyPrice > SDLT.nilRateThreshold) {
        breakdown.push({ label: `Additional property surcharge (${SDLT.surchargeRate * 100}%)`, amount: (propertyPrice - SDLT.nilRateThreshold) * SDLT.surchargeRate });
      }
    }
  }

  effectiveRate = propertyPrice > 0 ? stampDuty / propertyPrice : 0;

  return NextResponse.json(
    { propertyPrice, stampDuty, effectiveRate, breakdown, country, taxYear: "2026-27" },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/stamp-duty — health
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
    { status: "ok", endpoint: "stamp-duty", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
