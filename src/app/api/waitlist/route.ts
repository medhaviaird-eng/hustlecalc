/**
 * POST /api/waitlist - Subscribe to HustleCalc Waitlist
 *
 * @summary Add an email address to the HustleCalc waitlist.
 * @description Validates the email format and subscribes via Loops API.
 *   Requires LOOPS_API_KEY and LOOPS_LIST_ID environment variables.
 *
 * @tag Waitlist
 * @tag Marketing
 *
 * @requestBody
 *   - email: string (required, must be valid email format)
 *
 * @example POST /api/waitlist
 *   Body: { "email": "user@example.com" }
 *
 * @response 200 - success: true, message: "You are on the list!"
 * @response 400 - Invalid email format or missing email
 * @response 429 - Rate limit exceeded (Retry-After header provided)
 * @response 500 - Email service not configured or Loops API error
 */

import { NextRequest, NextResponse } from 'next/server'
import { validateBody } from '@/lib/api-validation'
import { WaitlistSchema } from '@/lib/api-schemas'
import { checkRateLimit, getRateLimitKey } from '@/lib/rateLimit'
import { corsHeaders, handleCors, securityHeaders } from '@/lib/cors'

const LOOPS_API_KEY = process.env.LOOPS_API_KEY
const LOOPS_LIST_ID = process.env.LOOPS_LIST_ID
const CONFIG = { windowMs: 60_000, maxRequests: 30 }

// OPTIONS /api/waitlist — CORS preflight
export async function OPTIONS(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;
  return new NextResponse(null, { status: 204, headers: { ...corsHeaders(req), ...securityHeaders() } });
}

export async function POST(req: NextRequest) {
  const preflight = handleCors(req)
  if (preflight) return preflight

  const key = getRateLimitKey(req)
  const rl = checkRateLimit(key, CONFIG)
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil(rl.resetIn / 1000)), ...corsHeaders(req), ...securityHeaders() } }
    )
  }

  const validated = await validateBody(req, WaitlistSchema);
  if ("error" in validated) return validated.error;

  const { email } = validated.data;

  if (!LOOPS_API_KEY || !LOOPS_LIST_ID) {
    // Log server-side only — do not expose which env vars are missing
    return NextResponse.json({ error: 'Email service not configured' }, { status: 500, headers: { ...corsHeaders(req), ...securityHeaders() } })
  }

  let response: Response;
  try {
    response = await fetch('https://app.loops.so/api/v1/contacts/create', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOOPS_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        listId: LOOPS_LIST_ID,
        source: 'waitlist-form',
      }),
    });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500, headers: { ...corsHeaders(req), ...securityHeaders() } })
  }

  if (!response.ok) {
    // Log status only — do not log response body which may contain sensitive data
    return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500, headers: { ...corsHeaders(req), ...securityHeaders() } })
  }

  return NextResponse.json({ success: true, message: 'You are on the list!' }, { headers: { 'X-RateLimit-Remaining': String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } })
}

// GET /api/waitlist — health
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
    { status: "ok", endpoint: "waitlist", method: "POST required" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}