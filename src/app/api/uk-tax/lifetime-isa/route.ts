import { NextRequest, NextResponse } from "next/server";
import { ISA_LIMITS } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

const LISA_ANNUAL_LIMIT = ISA_LIMITS.lifetime;
const LISA_BONUS_RATE = 0.25;
const LISA_WITHDRAWAL_PENALTY = 0.0625;

function calcLisaBalance(annualContribution: number, growthRate: number, years: number, includeBonus: boolean): number {
  const capped = Math.min(annualContribution, LISA_ANNUAL_LIMIT);
  const bonus = includeBonus ? capped * LISA_BONUS_RATE : 0;
  const annualInflow = capped + bonus;
  const r = growthRate / 100;
  if (r === 0) return annualInflow * years;
  return annualInflow * ((Math.pow(1 + r, years) - 1) / r);
}

function calcWithdrawalPenalty(balance: number, goal: string): { penalty: number; netProceeds: number } {
  if (goal === "first_home") {
    return { penalty: 0, netProceeds: balance };
  }
  const penalty = balance * LISA_WITHDRAWAL_PENALTY;
  return { penalty, netProceeds: balance - penalty };
}

// POST /api/uk-tax/lifetime-isa — LISA decision analysis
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

  let body: { annualContribution?: unknown; years?: unknown; growthRate?: unknown; goal?: unknown; alreadyContributed?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const annualContribution = clamp(Number(body.annualContribution ?? 4000), 0, LISA_ANNUAL_LIMIT);
  const years = clamp(Math.floor(Number(body.years ?? 25)), 1, 50);
  const growthRate = clamp(Number(body.growthRate ?? 5), 0, 20);
  const goal = ["first_home", "retirement", "other"].includes(body.goal as string) ? (body.goal as string) : "first_home";
  const alreadyContributed = clamp(Number(body.alreadyContributed ?? 0), 0, LISA_ANNUAL_LIMIT * years);

  const balanceWithoutLISA = calcLisaBalance(annualContribution, growthRate, years, false);
  const balanceWithLISA = calcLisaBalance(annualContribution, growthRate, years, true);
  const totalBonusReceived = balanceWithLISA - balanceWithoutLISA;
  const { penalty, netProceeds } = calcWithdrawalPenalty(balanceWithLISA, goal);

  const cappedAnnual = Math.min(annualContribution, LISA_ANNUAL_LIMIT);
  const annualBonus = cappedAnnual * LISA_BONUS_RATE;

  return NextResponse.json(
    {
      annualContribution,
      years,
      growthRate,
      goal,
      alreadyContributed,
      balanceWithoutLISA,
      balanceWithLISA,
      totalBonusReceived,
      annualBonus,
      withdrawalPenalty: penalty,
      withdrawalNetProceeds: netProceeds,
      lisaAnnualLimit: LISA_ANNUAL_LIMIT,
      lisaBonusRate: LISA_BONUS_RATE,
      taxYear: "2026-27",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/lifetime-isa — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "lifetime-isa", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
