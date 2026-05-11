/**
 * GET /api/calculations - Retrieve Calculation History
 *
 * @summary Get saved calculation records for the current user.
 * @description Returns up to 50 calculation records ordered by creation date (newest first).
 *   User identification: x-user-id header (preferred) or IP-based key (fallback).
 *
 * @tag History
 * @tag Calculations
 *
 * @header x-user-id - Optional user identifier (defaults to IP-based key)
 *
 * @param {number} [limit=20] - Number of records to return (1-50)
 *
 * @example get /api/calculations?limit=10
 *
 * @response 200 - Returns records array with id, calculatorSlug, inputs, results, createdAt
 * @response 429 - Rate limit exceeded (Retry-After header provided)
 */

/**
 * POST /api/calculations - Save a Calculation
 *
 * @summary Save a calculation to history for the current user.
 * @description Stores the calculator slug, inputs, and results. Keys and string values
 *   are truncated (100 and 500 chars respectively) to prevent abuse.
 *
 * @tag History
 * @tag Calculations
 *
 * @requestBody
 *   - calculatorSlug: string (required, max 100 chars)
 *   - inputs: object (optional, keys truncated to 100 chars, string values to 500 chars)
 *   - results: object (optional, same truncation rules)
 *
 * @example POST /api/calculations
 *   Body: {
 *     "calculatorSlug": "income-tax",
 *     "inputs": { "grossAnnual": 50000, "country": "england" },
 *     "results": { "incomeTax": 7400, "netAnnual": 42600 }
 *   }
 *
 * @response 201 - Returns id, createdAt, message
 * @response 400 - Invalid JSON body or missing calculatorSlug
 * @response 429 - Rate limit exceeded (Retry-After header provided)
 */

import { NextRequest, NextResponse } from 'next/server'
import { saveCalculation, getCalculations } from '@/lib/calcHistory'
import { validateQuery, validateBody } from '@/lib/api-validation'
import { CalculationsGetSchema, CalculationsPostSchema } from '@/lib/api-schemas'
import { checkRateLimit, getRateLimitKey } from '@/lib/rateLimit'
import { corsHeaders, handleCors, securityHeaders } from '@/lib/cors'

const CONFIG = { windowMs: 60_000, maxRequests: 100 }

// GET /api/calculations — retrieve calculation history
export async function GET(req: NextRequest) {
  const preflight = handleCors(req)
  if (preflight) return preflight

  const key = getRateLimitKey(req)
  const rl = checkRateLimit(key, { windowMs: 60_000, maxRequests: 100 })
  if (!rl.allowed) {
    return new NextResponse(
      JSON.stringify({ error: 'Too many requests' }),
      { status: 429, headers: { 'Retry-After': String(Math.ceil(rl.resetIn / 1000)), ...corsHeaders(req), ...securityHeaders() } }
    )
  }

  // User identification from header or IP fallback
  const userKey = req.headers.get('x-user-id') ?? getRateLimitKey(req)

  const validated = validateQuery(req, CalculationsGetSchema);
  if ("error" in validated) return validated.error;

  const { limit } = validated.data;

  const records = getCalculations(userKey, limit)

  return NextResponse.json(
    {
      records,
      count: records.length,
      userKey,
    },
    { headers: { 'X-RateLimit-Remaining': String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  )
}

// POST /api/calculations — save a calculation
export async function POST(req: NextRequest) {
  const preflight = handleCors(req)
  if (preflight) return preflight

  const key = getRateLimitKey(req)
  const rl = checkRateLimit(key, CONFIG)
  if (!rl.allowed) {
    return new NextResponse(
      JSON.stringify({ error: 'Too many requests' }),
      { status: 429, headers: { 'Retry-After': String(Math.ceil(rl.resetIn / 1000)), ...corsHeaders(req), ...securityHeaders() } }
    )
  }

  const validated = await validateBody(req, CalculationsPostSchema);
  if ("error" in validated) return validated.error;

  const { calculatorSlug, inputs, results } = validated.data;

  const userKey = req.headers.get('x-user-id') ?? getRateLimitKey(req);

  const record = saveCalculation(userKey, { calculatorSlug, inputs: inputs ?? {}, results: results ?? {} })

  return NextResponse.json(
    {
      id: record.id,
      createdAt: record.createdAt,
      message: 'Calculation saved',
    },
    { status: 201, headers: { 'X-RateLimit-Remaining': String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  )
}