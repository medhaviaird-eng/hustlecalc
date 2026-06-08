import { NextRequest, NextResponse } from "next/server";
import { ISA_LIMITS, LISA_RATES } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";
import { validateBody } from "@/lib/api-validation";
import { LifetimeISASchema } from "@/lib/api-schemas";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

const LISA_ANNUAL_LIMIT = ISA_LIMITS.lifetime;
const LISA_BONUS_RATE = LISA_RATES.bonusRate;
const LISA_WITHDRAWAL_PENALTY = LISA_RATES.withdrawalPenaltyRate;

function calcLisaBalance(annualContribution: number, growthRate: number, years: number, includeBonus: boolean): number {
  const capped = Math.min(annualContribution, LISA_ANNUAL_LIMIT);
  const bonus = includeBonus ? capped * LISA_BONUS_RATE : 0;
  const annualInflow = capped + bonus;
  const r = growthRate / 100;
  if (r <= -1) return 0; // negative rate ≥100% would cause numerical overflow
  if (r === 0) return annualInflow * years;
  return annualInflow * ((Math.pow(1 + r, years) - 1) / r);
}

function calcWithdrawalPenalty(balance: number, goal: string): { penalty: number; netProceeds: number } {
  // Penalty-free withdrawals: first home purchase OR age 60+ (retirement)
  if (goal === "first_home" || goal === "retirement") {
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

  const parsed = await validateBody(req, LifetimeISASchema);
  if ("error" in parsed) return parsed.error;

  const { annualContribution, years, growthRate, goal, alreadyContributed } = parsed.data;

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
  const key = getRateLimitKey(req);
  const rl = checkRateLimit(key, CONFIG);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetIn / 1000)), ...corsHeaders(req), ...securityHeaders() } }
    );
  }

  return NextResponse.json(
    { status: "ok", endpoint: "lifetime-isa", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
