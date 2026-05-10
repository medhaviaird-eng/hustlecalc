import { NextRequest, NextResponse } from 'next/server'
import { saveCalculation, getCalculations } from '@/lib/calcHistory'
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

  const url = new URL(req.url)
  const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') ?? '20', 10), 1), 50)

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

  let body: {
    calculatorSlug?: unknown
    inputs?: unknown
    results?: unknown
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const calculatorSlug = typeof body.calculatorSlug === 'string' ? body.calculatorSlug.slice(0, 100) : ''
  if (!calculatorSlug) {
    return NextResponse.json({ error: 'calculatorSlug is required' }, { status: 400 })
  }

  const userKey = req.headers.get('x-user-id') ?? getRateLimitKey(req)

  // Validate and sanitize inputs
  const rawInputs = body.inputs
  const inputs: Record<string, string | number> = {}
  if (rawInputs && typeof rawInputs === 'object') {
    for (const [k, v] of Object.entries(rawInputs)) {
      if (typeof k === 'string' && (typeof v === 'string' || typeof v === 'number')) {
        const safeKey = k.slice(0, 100)
        const safeVal = typeof v === 'string' ? v.slice(0, 500) : v
        inputs[safeKey] = safeVal
      }
    }
  }

  // Validate and sanitize results
  const rawResults = body.results
  const results: Record<string, string | number> = {}
  if (rawResults && typeof rawResults === 'object') {
    for (const [k, v] of Object.entries(rawResults)) {
      if (typeof k === 'string' && (typeof v === 'string' || typeof v === 'number')) {
        const safeKey = k.slice(0, 100)
        const safeVal = typeof v === 'string' ? v.slice(0, 500) : v
        results[safeKey] = safeVal
      }
    }
  }

  const record = saveCalculation(userKey, { calculatorSlug, inputs, results })

  return NextResponse.json(
    {
      id: record.id,
      createdAt: record.createdAt,
      message: 'Calculation saved',
    },
    { status: 201, headers: { 'X-RateLimit-Remaining': String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  )
}