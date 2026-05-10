import { NextRequest, NextResponse } from 'next/server'

const LOOPS_API_KEY = process.env.LOOPS_API_KEY
const LOOPS_LIST_ID = process.env.LOOPS_LIST_ID

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 })
    }

    if (!LOOPS_API_KEY || !LOOPS_LIST_ID) {
      console.error('LOOPS_API_KEY or LOOPS_LIST_ID not configured')
      return NextResponse.json({ error: 'Email service not configured' }, { status: 500 })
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
      return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 })
    }

    const data = await response.json()
    console.log('Waitlist subscription:', email, data)

    return NextResponse.json({ success: true, message: 'You are on the list!' })
  } catch (error) {
    console.error('Waitlist subscription error:', error)
    return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 })
  }
}

// GET /api/waitlist — health
export async function GET() {
  return NextResponse.json(
    { status: "ok", endpoint: "waitlist", method: "POST required" },
    { headers: { "Cache-Control": "public, max-age=3600" } }
  );
}