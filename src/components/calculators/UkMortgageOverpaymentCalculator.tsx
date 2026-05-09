"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { Button } from "@/components/ui/Button";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { copyToClipboard } from "@/lib/sharing";
import { validateCurrency } from "@/lib/validation";

interface AmortizationEntry {
  year: number;
  openingBalance: number;
  interestPaid: number;
  capitalPaid: number;
  closingBalance: number;
  overpayment: number;
}

interface ScenarioResult {
  monthlyPayment: number;
  totalInterest: number;
  totalCost: number;
  payoffMonths: number;
  payoffYears: number;
  payoffDate: Date;
  amortization: AmortizationEntry[];
}

function calculateMortgageScenario(
  principal: number,
  annualRate: number,
  remainingYears: number,
  monthlyOverpayment: number,
  oneOffOverpayment: number,
  isInterestOnly: boolean = false
): ScenarioResult {
  // Guard against edge cases: zero/negative values, very large inputs
  const safePrincipal = Math.max(0, Math.min(principal, 10_000_000));
  const safeRate = Math.max(0, Math.min(annualRate, 25));
  const safeYears = Math.max(1, Math.min(remainingYears, 50));
  const safeOverpayment = Math.max(0, Math.min(monthlyOverpayment, safePrincipal));
  const safeOneOff = Math.max(0, Math.min(oneOffOverpayment, safePrincipal));

  const monthlyRate = safeRate / 100 / 12;
  const totalMonths = safeYears * 12;

  // Standard monthly payment formula: M = P * [r(1+r)^n] / [(1+r)^n - 1]
  let monthlyPayment: number;
  if (monthlyRate === 0) {
    monthlyPayment = safePrincipal / totalMonths;
  } else {
    const factor = Math.pow(1 + monthlyRate, totalMonths);
    monthlyPayment = safePrincipal * (monthlyRate * factor) / (factor - 1);
  }

  // For interest-only, monthly payment covers only interest (no capital repayment)
  const interestOnlyPayment = monthlyRate === 0 ? 0 : safePrincipal * monthlyRate;

  let balance = safePrincipal;
  let totalInterest = 0;
  let totalCost = 0;
  const amortization: AmortizationEntry[] = [];
  let month = 0;
  const startDate = new Date();

  // Apply one-off overpayment at start
  balance = Math.max(0, balance - safeOneOff);

  // Track the balance after one-off overpayment for opening balance reference
  const reducedPrincipal = balance;

  while (balance > 0.01 && month < totalMonths * 2) {
    month++;

    const interestPaid = balance * monthlyRate;

    if (isInterestOnly) {
      // Interest-only: regular payment covers interest only, overpayment reduces principal
      const overpaymentThisMonth = safeOverpayment;
      const capitalPaid = 0;

      if (balance - overpaymentThisMonth <= 0) {
        // Final settlement
        totalInterest += interestPaid;
        totalCost += balance + interestPaid; // remaining capital + final interest
        balance = 0;
      } else {
        totalInterest += interestPaid;
        totalCost += interestOnlyPayment + overpaymentThisMonth;
        balance = Math.max(0, balance - overpaymentThisMonth);
      }

      // Record yearly amortization
      const year = Math.ceil(month / 12);
      const existingYear = amortization.find(a => a.year === year);
      if (existingYear) {
        existingYear.interestPaid += interestPaid;
        existingYear.capitalPaid += capitalPaid;
        existingYear.overpayment += overpaymentThisMonth;
        existingYear.closingBalance = Math.max(0, balance);
      } else {
        amortization.push({
          year,
          openingBalance: month === 1 ? reducedPrincipal : (amortization[amortization.length - 1]?.closingBalance ?? reducedPrincipal),
          interestPaid,
          capitalPaid,
          closingBalance: Math.max(0, balance),
          overpayment: overpaymentThisMonth,
        });
      }
    } else {
      // Repayment mortgage
      let capitalPaid = monthlyPayment + safeOverpayment - interestPaid;
      let overpaymentThisMonth = safeOverpayment;

      // Handle final payment
      if (capitalPaid >= balance) {
        capitalPaid = balance;
        const finalPayment = capitalPaid + interestPaid;
        totalInterest += interestPaid;
        totalCost += finalPayment;
        balance = 0;
      } else {
        totalInterest += interestPaid;
        totalCost += monthlyPayment + safeOverpayment;
        balance = Math.max(0, balance - capitalPaid);
      }

      // Record yearly amortization
      const year = Math.ceil(month / 12);
      const existingYear = amortization.find(a => a.year === year);
      if (existingYear) {
        existingYear.interestPaid += interestPaid;
        existingYear.capitalPaid += capitalPaid;
        existingYear.overpayment += overpaymentThisMonth;
        existingYear.closingBalance = Math.max(0, balance);
      } else {
        amortization.push({
          year,
          openingBalance: month === 1 ? reducedPrincipal : (amortization[amortization.length - 1]?.closingBalance ?? reducedPrincipal),
          interestPaid,
          capitalPaid,
          closingBalance: Math.max(0, balance),
          overpayment: overpaymentThisMonth,
        });
      }
    }
  }

  const payoffDate = new Date(startDate);
  payoffDate.setMonth(payoffDate.getMonth() + month);

  return {
    monthlyPayment: isInterestOnly ? interestOnlyPayment : monthlyPayment,
    totalInterest,
    totalCost,
    payoffMonths: month,
    payoffYears: month / 12,
    payoffDate,
    amortization,
  };
}

export function UkMortgageOverpaymentCalculator() {
  const [mortgageAmount, setMortgageAmount] = useState(250000);
  const [interestRate, setInterestRate] = useState(4.5);
  const [remainingYears, setRemainingYears] = useState(25);
  const [monthlyOverpayment, setMonthlyOverpayment] = useState(200);
  const [oneOffOverpayment, setOneOffOverpayment] = useState(5000);
  const [mortgageType, setMortgageType] = useState<"repayment" | "interest-only">("repayment");
  const [showYearByYear, setShowYearByYear] = useState(false);

  const [copied, setCopied] = useState(false);

  // 10% annual overpayment limit for most UK residential mortgages
  const ANNUAL_OVERPAYMENT_LIMIT_PCT = 0.10;
  const annualLimit = mortgageAmount * ANNUAL_OVERPAYMENT_LIMIT_PCT;

  const noOverpayment = useMemo(() =>
    calculateMortgageScenario(mortgageAmount, interestRate, remainingYears, 0, 0, mortgageType === "interest-only"),
    [mortgageAmount, interestRate, remainingYears, mortgageType]
  );

  const withOverpayment = useMemo(() =>
    calculateMortgageScenario(mortgageAmount, interestRate, remainingYears, monthlyOverpayment, oneOffOverpayment, mortgageType === "interest-only"),
    [mortgageAmount, interestRate, remainingYears, monthlyOverpayment, oneOffOverpayment, mortgageType]
  );

  const interestSaved = noOverpayment.totalInterest - withOverpayment.totalInterest;
  const monthsSaved = noOverpayment.payoffMonths - withOverpayment.payoffMonths;
  const yearsSaved = monthsSaved / 12;
  const costDifference = noOverpayment.totalCost - withOverpayment.totalCost;

  // Monthly payment calculation for display
  const monthlyRate = interestRate / 100 / 12;
  let standardMonthlyPayment: number;
  const isInterestOnlyType = mortgageType === "interest-only";
  if (monthlyRate === 0) {
    standardMonthlyPayment = isInterestOnlyType ? 0 : mortgageAmount / (remainingYears * 12);
  } else {
    if (isInterestOnlyType) {
      standardMonthlyPayment = mortgageAmount * monthlyRate;
    } else {
      const factor = Math.pow(1 + monthlyRate, remainingYears * 12);
      standardMonthlyPayment = mortgageAmount * (monthlyRate * factor) / (factor - 1);
    }
  }

  // Check if monthly overpayment exceeds 10% limit
  const monthlyLimit = annualLimit / 12;
  const exceedsLimit = monthlyOverpayment > monthlyLimit;

  async function handleCopyResults() {
    const results = `
UK Mortgage Overpayment Calculator Results
===========================================
Mortgage Amount: ${formatGBP(mortgageAmount)}
Interest Rate: ${interestRate}%
Remaining Term: ${remainingYears} years

WITHOUT OVERPAYMENTS:
Monthly Payment: ${formatGBP(standardMonthlyPayment)}
Total Interest: ${formatGBP(Math.round(noOverpayment.totalInterest))}
Total Cost: ${formatGBP(Math.round(noOverpayment.totalCost))}
Payoff Date: ${noOverpayment.payoffDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}

WITH OVERPAYMENTS:
Monthly Overpayment: ${formatGBP(monthlyOverpayment)}
One-off Overpayment: ${formatGBP(oneOffOverpayment)}
Total Interest: ${formatGBP(Math.round(withOverpayment.totalInterest))}
Total Cost: ${formatGBP(Math.round(withOverpayment.totalCost))}
Payoff Date: ${withOverpayment.payoffDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}

SAVINGS:
Interest Saved: ${formatGBP(Math.round(interestSaved))}
Months Saved: ${monthsSaved}
Total Cost Saved: ${formatGBP(Math.round(costDifference))}

— via GrindStack
    `.trim();
    await copyToClipboard(results);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const formatPayoffDate = (date: Date) =>
    date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  const overpaymentYears = Math.floor(monthlyOverpayment > 0 ? monthsSaved / 12 : 0);
  const overpaymentMonths = monthlyOverpayment > 0 ? monthsSaved % 12 : 0;

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        </div>
        <div>
          <h2 className="font-serif text-xl text-primary">Mortgage Overpayment Calculator</h2>
          <p className="text-xs text-secondary">See how much you can save by overpaying your UK mortgage</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* Left: Inputs */}
        <div className="flex flex-col gap-5">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <InputField
              label="Outstanding mortgage balance"
              prefix="£"
              value={mortgageAmount.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setMortgageAmount(validateCurrency(Number(raw) || 0, 10_000_000));
              }}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '80ms' }}>
            <SliderInput
              label="Interest rate (APR)"
              value={interestRate}
              onChange={setInterestRate}
              min={0.1}
              max={15}
              step={0.1}
              formatValue={(v) => `${v.toFixed(1)}%`}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '110ms' }}>
            <SliderInput
              label="Remaining mortgage term"
              value={remainingYears}
              onChange={setRemainingYears}
              min={1}
              max={40}
              step={1}
              formatValue={(v) => `${v} years`}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '125ms' }}>
            <SelectField
              label="Mortgage type"
              value={mortgageType}
              onChange={(e) => setMortgageType(e.target.value as "repayment" | "interest-only")}
              options={[
                { value: "repayment", label: "Repayment (capital + interest)" },
                { value: "interest-only", label: "Interest-only" },
              ]}
            />
            {mortgageType === "interest-only" && (
              <p className="text-xs text-amber-700 mt-1.5">
                With interest-only, your monthly payment is lower but you must repay the full capital at the end. Overpayments are the only way to reduce the balance.
              </p>
            )}
          </div>

          {/* Overpayment section */}
          <div className="p-4 bg-surface border border-primary/20 rounded-card flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '140ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
              <p className="text-sm font-semibold text-primary">Overpayment Details</p>
            </div>

            <SliderInput
              label="Monthly overpayment"
              value={monthlyOverpayment}
              onChange={setMonthlyOverpayment}
              min={0}
              max={Math.min(2000, mortgageAmount * 0.02)}
              step={25}
              formatValue={(v) => `£${v}`}
            />

            {exceedsLimit && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                <p className="text-xs text-amber-800">
                  Monthly overpayment exceeds 10% annual limit ({formatGBP(monthlyLimit)}/month). Some lenders may charge early repayment fees on amounts above this threshold.
                </p>
              </div>
            )}

            <div className="animate-slide-up" style={{ animationDelay: '170ms' }}>
              <InputField
                label="One-off lump sum overpayment"
                prefix="£"
                value={oneOffOverpayment.toString()}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  setOneOffOverpayment(validateCurrency(Number(raw) || 0, 10_000_000));
                }}
              />
            </div>
          </div>

          {/* Year-by-year toggle */}
          <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
            <Button
              onClick={() => setShowYearByYear(!showYearByYear)}
              variant={showYearByYear ? "primary" : "secondary"}
              size="sm"
            >
              {showYearByYear ? "Hide" : "Show"} Year-by-Year Breakdown
            </Button>
          </div>

          {/* Year-by-year amortization comparison */}
          {showYearByYear && (
            <div className="overflow-x-auto rounded-card border border-primary/20 animate-slide-up">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-primary/20 bg-surface">
                    <th className="text-left py-2.5 px-3 text-xs font-medium text-secondary">Year</th>
                    <th className="text-right py-2.5 px-3 text-xs font-medium text-secondary">Normal Bal.</th>
                    <th className="text-right py-2.5 px-3 text-xs font-medium text-secondary">Normal Int.</th>
                    <th className="text-right py-2.5 px-3 text-xs font-medium text-secondary">Overpay Bal.</th>
                    <th className="text-right py-2.5 px-3 text-xs font-medium text-secondary">Overpay Int.</th>
                    <th className="text-right py-2.5 px-3 text-xs font-medium text-secondary">Int. Saved</th>
                  </tr>
                </thead>
                <tbody>
                  {withOverpayment.amortization.slice(0, 30).map((row, i) => {
                    const normalRow = noOverpayment.amortization[i];
                    if (!normalRow) return null;
                    const intSaved = normalRow.interestPaid - row.interestPaid;
                    return (
                      <tr key={row.year} className="border-b border-primary/10">
                        <td className="py-2 px-3 text-primary font-medium">{row.year}</td>
                        <td className="text-right py-2 px-3 text-secondary tabular-nums">{formatGBP2(normalRow.closingBalance)}</td>
                        <td className="text-right py-2 px-3 text-secondary tabular-nums">{formatGBP2(normalRow.interestPaid)}</td>
                        <td className="text-right py-2 px-3 text-primary font-semibold tabular-nums">{formatGBP2(row.closingBalance)}</td>
                        <td className="text-right py-2 px-3 text-primary tabular-nums">{formatGBP2(row.interestPaid)}</td>
                        <td className={`text-right py-2 px-3 tabular-nums font-semibold ${intSaved > 0 ? 'text-green-600' : 'text-secondary'}`}>
                          {intSaved > 0 ? formatGBP2(intSaved) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {/* Main savings card */}
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <ResultCard
              label="Interest Saved"
              value={formatGBP(Math.round(interestSaved))}
              sublabel={`by overpaying ${formatGBP(monthlyOverpayment)}/month + ${formatGBP(oneOffOverpayment)} lump sum`}
              variant="primary"
            />
          </div>

          {/* Payoff comparison */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Payoff Timeline</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-primary/5 rounded-lg p-3">
                <p className="text-xs text-secondary mb-1">Without Overpayment</p>
                <p className="text-base font-semibold text-primary">{formatPayoffDate(noOverpayment.payoffDate)}</p>
                <p className="text-xs text-secondary">{noOverpayment.payoffYears.toFixed(1)} years remaining</p>
              </div>
              <div className="bg-green-50 rounded-lg p-3">
                <p className="text-xs text-secondary mb-1">With Overpayment</p>
                <p className="text-base font-semibold text-green-700">{formatPayoffDate(withOverpayment.payoffDate)}</p>
                <p className="text-xs text-secondary">{withOverpayment.payoffYears.toFixed(1)} years remaining</p>
              </div>
            </div>

            {monthsSaved > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2 text-center">
                <p className="text-sm font-semibold text-green-700">
                  {overpaymentYears > 0 && `${overpaymentYears}y `}{overpaymentMonths > 0 && `${overpaymentMonths}m`} earlier payoff
                </p>
              </div>
            )}
          </div>

          {/* Monthly payment and cost breakdown */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Cost Comparison</p>
            </div>

            {[
              { label: "Standard Monthly Payment", normal: formatGBP2(standardMonthlyPayment), overpay: formatGBP2(standardMonthlyPayment), highlight: false },
              { label: "Total Interest Paid", normal: formatGBP(Math.round(noOverpayment.totalInterest)), overpay: formatGBP(Math.round(withOverpayment.totalInterest)), highlight: true, saved: interestSaved },
              { label: "Total Mortgage Cost", normal: formatGBP(Math.round(noOverpayment.totalCost)), overpay: formatGBP(Math.round(withOverpayment.totalCost)), highlight: true, saved: costDifference },
            ].map(({ label, normal, overpay, highlight, saved }) => (
              <div key={label} className="flex items-center justify-between gap-3 py-2 border-b border-primary/10 last:border-0">
                <span className="text-sm text-secondary">{label}</span>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-secondary line-through tabular-nums">{normal}</span>
                  {highlight && saved !== undefined && saved > 0 && (
                    <>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                      <span className="text-sm font-semibold text-green-600 tabular-nums">{overpay}</span>
                    </>
                  )}
                  {!highlight && <span className="text-sm font-semibold text-primary tabular-nums">{overpay}</span>}
                </div>
              </div>
            ))}
          </div>

          {/* Quick insights */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-2 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Key Facts</p>
            </div>
            <p className="text-xs text-secondary">
              {isInterestOnlyType ? (
                <>The interest-only payment is <strong className="text-primary">{formatGBP2(standardMonthlyPayment)}</strong>/month — this covers interest only. The full capital of <strong className="text-primary">{formatGBP(mortgageAmount)}</strong> remains outstanding until the end.</>
              ) : (
                <>The standard monthly payment of <strong className="text-primary">{formatGBP2(standardMonthlyPayment)}</strong> includes both interest and capital repayment.</>
              )}
            </p>
            <p className="text-xs text-secondary">
              Most UK residential mortgages allow 10% overpayment per year without early repayment charges. Amounts above this may incur fees — check your mortgage terms.
            </p>
            {interestSaved > 10000 && (
              <p className="text-xs text-green-700 font-medium mt-1">
                At this rate, your overpayments could save you enough to repay your mortgage years earlier.
              </p>
            )}
          </div>

          {/* Copy Results Button */}
          <Button
            onClick={handleCopyResults}
            variant={copied ? "accent" : "secondary"}
            size="sm"
            className="w-full"
          >
            {copied ? (
              <>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Copied!
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <rect x="4" y="4" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.25" />
                  <path d="M4 4V2.5A1.5 1.5 0 012.5 1H10.5A1.5 1.5 0 0112 2.5V10.5A1.5 1.5 0 0110.5 12H9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
                </svg>
                Copy Results
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
