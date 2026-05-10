import { NextRequest, NextResponse } from 'next/server'
import { checkRateLimit, getRateLimitKey } from '@/lib/rateLimit'
import { corsHeaders, handleCors, securityHeaders } from '@/lib/cors'

const LOOPS_API_KEY = process.env.LOOPS_API_KEY
const LOOPS_LIST_ID = process.env.LOOPS_LIST_ID
const CONFIG = { windowMs: 60_000, maxRequests: 30 }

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

  try {
    const { email } = await req.json()

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400, headers: { ...corsHeaders(req), ...securityHeaders() } })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400, headers: { ...corsHeaders(req), ...securityHeaders() } })
    }

    if (!LOOPS_API_KEY || !LOOPS_LIST_ID) {
      console.error('LOOPS_API_KEY or LOOPS_LIST_ID not configured')
      return NextResponse.json({ error: 'Email service not configured' }, { status: 500, headers: { ...corsHeaders(req), ...securityHeaders() } })
    }

    const response = await fetch('https://app.loops.so/api/v1/contacts/create', {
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
    })

    if (!response.ok) {
      const error = await response.text()
      console.error('Loops API error:', error)
      return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500, headers: { ...corsHeaders(req), ...securityHeaders() } })
    }

    const data = await response.json()
    console.log('Waitlist subscription:', email, data)

    return NextResponse.json({ success: true, message: 'You are on the list!' }, { headers: { ...corsHeaders(req), ...securityHeaders() } })
  } catch (error) {
    console.error('Waitlist subscription error:', error)
    return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500, headers: { ...corsHeaders(req), ...securityHeaders() } })
  }
}

// GET /api/waitlist — health
export async function GET(req: NextRequest) {
  return NextResponse.json(
    { status: "ok", endpoint: "waitlist", method: "POST required" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}