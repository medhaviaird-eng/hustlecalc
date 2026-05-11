/**
 * GET /api/uk-tax/income-tax - Income Tax on Gross Income
 *
 * @summary Calculate income tax on gross income with optional pension relief.
 * @description Computes income tax using country-specific bands (England, Scotland, Wales, Northern Ireland).
 *   Supports salary sacrifice to model pension contributions reducing taxable income.
 *
 * @param {number} grossAnnual - Gross annual income in GBP (required)
 * @param {string} [country=england] - Country for tax calculation: england, scotland, wales, northern_ireland
 * @param {number} [pensionAnnual=0] - Annual pension contribution via salary sacrifice
 *
 * @tag UK Tax
 * @tag Income
 *
 * @example get /api/uk-tax/income-tax?grossAnnual=50000&country=england&pensionAnnual=5000
 *
 * @response 200 - Returns income tax and band breakdown
 *   - incomeTax: number (annual income tax in GBP)
 *   - taxBands: TaxBandEntry[] (detailed band breakdown with rate, taxable amount, tax, cumulative)
 *
 * @response 400 - Invalid query parameters
 * @response 429 - Rate limit exceeded (Retry-After header provided)
 */

/**
 * POST /api/uk-tax/income-tax - Income Tax on Taxable Income
 *
 * @summary Calculate income tax on taxable (post-deduction) income.
 * @description Computes income tax directly on the provided taxable income amount.
 *   Use this for income already reduced by pension, salary sacrifice, or other pre-tax deductions.
 *
 * @tag UK Tax
 * @tag Income
 *
 * @requestBody
 *   - taxableIncome: number (required, GBP)
 *   - country: string (optional, default: england)
 *
 * @example POST /api/uk-tax/income-tax
 *   Body: { "taxableIncome": 45000, "country": "england" }
 *
 * @response 200 - Returns income tax amount
 * @response 400 - Invalid JSON body or missing taxableIncome
 * @response 429 - Rate limit exceeded
 */

import { NextRequest, NextResponse } from "next/server";
import { computeIncomeTax, getIncomeTaxBands } from "@/lib/uk-tax-engine";
import { validateQuery, validateBody } from "@/lib/api-validation";
import { IncomeTaxGetSchema, IncomeTaxPostSchema } from "@/lib/api-schemas";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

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

  const validated = validateQuery(req, IncomeTaxGetSchema);
  if ("error" in validated) return validated.error;

  const { grossAnnual, country, pensionAnnual } = validated.data;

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

  const validated = await validateBody(req, IncomeTaxPostSchema);
  if ("error" in validated) return validated.error;

  const { taxableIncome, country } = validated.data;

  const incomeTax = computeIncomeTax(taxableIncome, country);

  return NextResponse.json(
    { incomeTax },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), "Cache-Control": "no-store", ...corsHeaders(req), ...securityHeaders() } }
  );
}
