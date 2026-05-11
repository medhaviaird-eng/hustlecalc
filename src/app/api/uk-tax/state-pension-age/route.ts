import { NextRequest, NextResponse } from "next/server";
import { STATE_PENSION } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// POST /api/uk-tax/state-pension-age — SPA calculation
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

  let body: { birthYear?: unknown; birthMonth?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const birthYear = clamp(Math.floor(Number(body.birthYear ?? 1980)), 1900, 2010);
  const birthMonth = clamp(Math.floor(Number(body.birthMonth ?? 1)), 1, 12);

  let spa: number;
  if (birthYear < 1954) {
    spa = 65;
  } else if (birthYear >= 1955 && birthYear <= 1959) {
    spa = 66;
  } else if (birthYear >= 1960 && birthYear <= 1966) {
    spa = 67;
  } else if (birthYear >= 1967 && birthYear <= 1976) {
    spa = 68;
  } else {
    spa = birthYear === 1977 ? 68 : 69;
  }

  const spaDate = new Date(birthYear + spa, birthMonth - 1, 1);
  const now = new Date();
  const yearsToPension = Math.max(0,
    spaDate.getFullYear() - now.getFullYear() -
    (spaDate.getMonth() < now.getMonth() ? 1 : 0) -
    (spaDate.getMonth() === now.getMonth() && now.getDate() > spaDate.getDate() ? 1 : 0)
  );

  const fullWeeklyPension = STATE_PENSION.fullNewStatePension;
  const fullAnnualPension = fullWeeklyPension * 52;

  const months = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];

  return NextResponse.json(
    {
      birthYear,
      birthMonth,
      statePensionAge: spa,
      statePensionDate: `${months[birthMonth - 1]} ${birthYear + spa}`,
      yearsToPension,
      fullWeeklyPension,
      fullAnnualPension,
      canCheckNI: birthYear >= 1975,
      qualifyingYearsForFull: STATE_PENSION.qualifyingYearsForFull,
      taxYear: "2026-27",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/state-pension-age — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "state-pension-age", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
