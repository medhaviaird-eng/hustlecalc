/**
 * POST /api/uk-tax/student-loan - Student Loan Repayment Projection
 *
 * @summary Project student loan repayment over 30 years with salary growth.
 * @description Calculates annual/monthly repayment based on income and loan plan.
 *   After 30 years, any remaining balance is forgiven. Maximum projected salary: £250,000.
 *
 * @tag UK Tax
 * @tag Student Loan
 *
 * @requestBody
 *   - grossAnnual: number (optional, default 35000, range 0-10000000)
 *   - loanAmount: number (optional, default 45000, range 0-500000)
 *   - plan: string (optional, default: plan2, one of: none, plan1, plan2, plan4, postgraduate)
 *   - salaryGrowth: number (optional, default 3%, range 0-20)
 *
 * @example POST /api/uk-tax/student-loan
 *   Body: { "grossAnnual": 35000, "loanAmount": 45000, "plan": "plan2", "salaryGrowth": 3 }
 *
 * @response 200 - Returns repayment details, yearsToRepay, totalPaid, forgiven, yearlyData
 * @response 400 - Invalid JSON body
 * @response 429 - Rate limit exceeded (Retry-After header provided)
 *
 * @student-loan-plans
 *   Plan 1: threshold £24,990, rate 9%
 *   Plan 2: threshold £27,295, rate 9%
 *   Plan 4 (Scotland): threshold £31,395, rate 9%
 *   Postgraduate: threshold £21,000, rate 9%
 */

import { NextRequest, NextResponse } from "next/server";
import { STUDENT_LOAN_THRESHOLDS, STUDENT_LOAN_REPAYMENT_RATE } from "@/lib/uk-tax-data";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

const REPAYMENT_YEARS = 30;
const MAX_SALARY_GROWTH = 0.08;
const MAX_PROJECTED_SALARY = 250000;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// POST /api/uk-tax/student-loan — student loan repayment projection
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

  let body: { grossAnnual?: unknown; loanAmount?: unknown; plan?: unknown; salaryGrowth?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const validPlans = ["none", "plan1", "plan2", "plan4", "postgraduate"] as const;
  const plan = validPlans.includes(body.plan as typeof validPlans[number])
    ? (body.plan as typeof validPlans[number])
    : "plan2";

  const grossAnnual = clamp(Number(body.grossAnnual ?? 35000), 0, 10_000_000);
  const loanAmount = clamp(Number(body.loanAmount ?? 45000), 0, 500_000);
  const salaryGrowth = clamp(Number(body.salaryGrowth ?? 3), 0, 20);

  if (plan === "none" || loanAmount === 0) {
    return NextResponse.json(
      {
        grossAnnual, loanAmount, plan, salaryGrowth,
        threshold: 0, annualRepayment: 0, monthlyRepayment: 0,
        yearsToRepay: 0, totalPaid: 0, forgiven: false, finalBalance: 0,
        yearlyData: [], taxYear: "2024-25",
      },
      { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
    );
  }

  const validGross = Number.isFinite(grossAnnual) ? Math.max(0, grossAnnual) : 0;
  const validLoan = Number.isFinite(loanAmount) ? Math.max(0, loanAmount) : 0;
  const validGrowth = Number.isFinite(salaryGrowth) ? Math.max(0, Math.min(salaryGrowth, MAX_SALARY_GROWTH * 100)) : 0;

  const threshold = STUDENT_LOAN_THRESHOLDS[plan as keyof typeof STUDENT_LOAN_THRESHOLDS] ?? 25000;
  const annualRepayment = Math.max(0, validGross - threshold) * STUDENT_LOAN_REPAYMENT_RATE;
  const monthlyRepayment = annualRepayment / 12;

  let balance = validLoan;
  let totalPaid = 0;
  const yearlyData: { year: number; balance: number }[] = [];

  for (let year = 1; year <= REPAYMENT_YEARS; year++) {
    const compoundedSalary = validGross * Math.pow(1 + validGrowth / 100, year - 1);
    const projectedGross = Math.min(compoundedSalary, MAX_PROJECTED_SALARY);
    const repayment = Math.max(0, projectedGross - threshold) * STUDENT_LOAN_REPAYMENT_RATE;
    const actualRepayment = Math.min(repayment, balance);
    balance = Math.max(0, balance - actualRepayment);
    totalPaid += actualRepayment;
    yearlyData.push({ year, balance });
    if (balance <= 0) break;
  }

  return NextResponse.json(
    {
      grossAnnual: validGross, loanAmount: validLoan, plan, salaryGrowth: validGrowth,
      threshold, annualRepayment, monthlyRepayment,
      yearsToRepay: yearlyData.length, totalPaid,
      forgiven: balance > 0, finalBalance: balance, yearlyData,
      taxYear: "2024-25",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/student-loan — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "student-loan", method: "POST required", taxYear: "2024-25" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
