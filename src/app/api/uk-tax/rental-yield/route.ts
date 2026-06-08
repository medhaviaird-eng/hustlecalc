import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getRateLimitKey } from "@/lib/rateLimit";
import { validateBody } from "@/lib/api-validation";
import { RentalYieldSchema } from "@/lib/api-schemas";
import { corsHeaders, handleCors, securityHeaders } from "@/lib/cors";
import { UK_INCOME_TAX_BANDS, MISC_RATES } from "@/lib/uk-tax-data";

const CONFIG = { windowMs: 60_000, maxRequests: 100 };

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

  const validated = await validateBody(req, RentalYieldSchema);
  if ("error" in validated) return validated.error;

  const {
    propertyValue, monthlyRent, mortgageType, depositPercent, interestRate,
    mortgageTermYears, voidWeeks, annualMaintenance, annualInsurance,
    annualManagementFee, otherAnnualCosts, incomeTaxBand,
  } = validated.data;

  const deposit = propertyValue * (depositPercent / 100);
  const loanAmount = propertyValue - deposit;

  const monthlyMortgagePayment = (() => {
    if (mortgageType === "none" || loanAmount === 0) return 0;
    const monthlyRate = interestRate / 100 / 12;
    const numPayments = mortgageTermYears * 12;
    if (mortgageType === "interest_only") return loanAmount * monthlyRate;
    const factor = Math.pow(1 + monthlyRate, numPayments);
    // Guard: if rate ≈ 0 (or factor ≈ 1 due to floating point), use straight-line repayment
    if (factor <= 1) return loanAmount / numPayments;
    return loanAmount * (monthlyRate * factor) / (factor - 1);
  })();

  const annualMortgage = monthlyMortgagePayment * 12;
  const grossAnnualRent = monthlyRent * 12;
  const voidLoss = (monthlyRent * voidWeeks) / 52 * 12;  // = monthlyRent * (voidWeeks / 4.33)
  const effectiveGrossRent = grossAnnualRent - voidLoss;
  const managementFeeAmount = effectiveGrossRent * (annualManagementFee / 100);
  const totalAnnualExpenses = annualMaintenance + annualInsurance + managementFeeAmount + otherAnnualCosts;
  const netOperatingIncome = effectiveGrossRent - totalAnnualExpenses;
  const annualCashFlow = netOperatingIncome - annualMortgage;

  const taxDeductions = (() => {
    if (mortgageType === "none") return totalAnnualExpenses;
    // For interest-only mortgages, the full annual mortgage payment is deductible as it represents the cost of the loan.
    // For repayment mortgages, only the interest portion qualifies for tax relief (Finance Act 2015).
    // We compute the monthly interest rate and derive the annual interest from the loan amount.
    const monthlyRate = interestRate / 100 / 12;
    const annualInterestDeduction = mortgageType === "repayment"
      ? loanAmount * monthlyRate * 12
      : annualMortgage;
    return annualMaintenance + annualInsurance + managementFeeAmount + otherAnnualCosts + annualInterestDeduction;
  })();

  const taxableProfit = Math.max(0, effectiveGrossRent - taxDeductions);
  const taxRates: Record<string, number> = {
    basic: UK_INCOME_TAX_BANDS.basicRate.rate,
    higher: UK_INCOME_TAX_BANDS.higherRate.rate,
    additional: UK_INCOME_TAX_BANDS.additionalRate.rate,
  };
  const marginalRate = taxRates[incomeTaxBand] ?? UK_INCOME_TAX_BANDS.basicRate.rate;
  const incomeTax = taxableProfit * marginalRate;
  const netCashFlow = annualCashFlow - incomeTax;

  const grossYield = (grossAnnualRent / propertyValue) * 100;
  const netGrossYield = (effectiveGrossRent / propertyValue) * 100;
  const netYieldNoMortgage = propertyValue > 0 ? (netOperatingIncome / propertyValue) * 100 : 0;
  const totalCashInvested = deposit + propertyValue * MISC_RATES.purchaseCostsRate;
  const cashOnCashReturn = totalCashInvested > 0 ? (netCashFlow / totalCashInvested) * 100 : 0;

  return NextResponse.json(
    {
      propertyValue, monthlyRent, deposit, loanAmount, totalCashInvested,
      monthlyMortgagePayment, annualMortgage,
      grossAnnualRent, voidLoss, effectiveGrossRent, totalAnnualExpenses,
      netOperatingIncome, annualCashFlow, taxableProfit, incomeTax, netCashFlow,
      grossYield, netGrossYield, netYieldNoMortgage, cashOnCashReturn,
      taxYear: "2026-27",
    },
    { headers: { "X-RateLimit-Remaining": String(rl.remaining), ...corsHeaders(req), ...securityHeaders() } }
  );
}

// OPTIONS /api/uk-tax/rental-yield — CORS preflight
export async function OPTIONS(req: NextRequest) {
  const preflight = handleCors(req);
  if (preflight) return preflight;
  return new NextResponse(null, { status: 204, headers: { ...corsHeaders(req), ...securityHeaders() } });
}

// GET /api/uk-tax/rental-yield — health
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
    { status: "ok", endpoint: "rental-yield", method: "POST required", taxYear: "2026-27" },
    { headers: { "Cache-Control": "public, max-age=3600", ...corsHeaders(req), ...securityHeaders() } }
  );
}
