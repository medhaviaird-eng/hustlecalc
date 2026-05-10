import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// POST /api/uk-tax/rental-yield — rental property yield and tax analysis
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

  let body: {
    propertyValue?: unknown; monthlyRent?: unknown; mortgageType?: unknown;
    depositPercent?: unknown; interestRate?: unknown; mortgageTermYears?: unknown;
    voidWeeks?: unknown; annualMaintenance?: unknown; annualInsurance?: unknown;
    annualManagementFee?: unknown; otherAnnualCosts?: unknown; incomeTaxBand?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const propertyValue = clamp(Number(body.propertyValue ?? 250000), 0, 100_000_000);
  const monthlyRent = clamp(Number(body.monthlyRent ?? 1200), 0, 1_000_000);
  const mortgageType = ["none", "repayment", "interest_only"].includes(body.mortgageType as string)
    ? (body.mortgageType as string) : "repayment";
  const depositPercent = clamp(Number(body.depositPercent ?? 25), 0, 100);
  const interestRate = clamp(Number(body.interestRate ?? 5.5), 0, 30);
  const mortgageTermYears = clamp(Math.floor(Number(body.mortgageTermYears ?? 25)), 1, 40);
  const voidWeeks = clamp(Math.floor(Number(body.voidWeeks ?? 2)), 0, 52);
  const annualMaintenance = clamp(Number(body.annualMaintenance ?? 1500), 0, 1_000_000);
  const annualInsurance = clamp(Number(body.annualInsurance ?? 300), 0, 1_000_000);
  const annualManagementFee = clamp(Number(body.annualManagementFee ?? 10), 0, 100);
  const otherAnnualCosts = clamp(Number(body.otherAnnualCosts ?? 0), 0, 1_000_000);
  const incomeTaxBand = ["basic", "higher", "additional"].includes(body.incomeTaxBand as string)
    ? (body.incomeTaxBand as string) : "basic";

  const deposit = propertyValue * (depositPercent / 100);
  const loanAmount = propertyValue - deposit;

  const monthlyMortgagePayment = (() => {
    if (mortgageType === "none" || loanAmount === 0) return 0;
    const monthlyRate = interestRate / 100 / 12;
    const numPayments = mortgageTermYears * 12;
    if (mortgageType === "interest_only") return loanAmount * monthlyRate;
    const factor = Math.pow(1 + monthlyRate, numPayments);
    return loanAmount * (monthlyRate * factor) / (factor - 1);
  })();

  const annualMortgage = monthlyMortgagePayment * 12;
  const grossAnnualRent = monthlyRent * 12;
  const voidLoss = (monthlyRent * voidWeeks) / 52 * 12;
  const effectiveGrossRent = grossAnnualRent - voidLoss;
  const managementFeeAmount = effectiveGrossRent * (annualManagementFee / 100);
  const totalAnnualExpenses = annualMaintenance + annualInsurance + managementFeeAmount + otherAnnualCosts;
  const netOperatingIncome = effectiveGrossRent - totalAnnualExpenses;
  const annualCashFlow = netOperatingIncome - annualMortgage;

  const taxDeductions = (() => {
    if (mortgageType === "none") return totalAnnualExpenses;
    const mortgageInterestDeductible = annualMortgage * 0.20;
    return annualMaintenance + annualInsurance + managementFeeAmount + otherAnnualCosts + mortgageInterestDeductible;
  })();

  const taxableProfit = Math.max(0, effectiveGrossRent - taxDeductions);
  const taxRates: Record<string, number> = { basic: 0.20, higher: 0.40, additional: 0.45 };
  const incomeTax = taxableProfit * (taxRates[incomeTaxBand] ?? 0.20);
  const netCashFlow = annualCashFlow - incomeTax;

  const grossYield = (grossAnnualRent / propertyValue) * 100;
  const netGrossYield = (effectiveGrossRent / propertyValue) * 100;
  const netYieldNoMortgage = propertyValue > 0 ? (netOperatingIncome / propertyValue) * 100 : 0;
  const totalCashInvested = deposit + propertyValue * 0.03;
  const cashOnCashReturn = totalCashInvested > 0 ? (netCashFlow / totalCashInvested) * 100 : 0;

  return NextResponse.json(
    {
      propertyValue, monthlyRent, deposit, loanAmount, totalCashInvested,
      monthlyMortgagePayment, annualMortgage,
      grossAnnualRent, voidLoss, effectiveGrossRent, totalAnnualExpenses,
      netOperatingIncome, annualCashFlow, taxableProfit, incomeTax, netCashFlow,
      grossYield, netGrossYield, netYieldNoMortgage, cashOnCashReturn,
      taxYear: "2024-25",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// GET /api/uk-tax/rental-yield — health
export async function GET(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  return NextResponse.json(
    { status: "ok", endpoint: "rental-yield", method: "POST required", taxYear: "2024-25" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
