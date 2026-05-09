"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function UkLoanCalculator() {
  const [loanAmount, setLoanAmount] = useState(150000);
  const [annualRate, setAnnualRate] = useState(5.5);
  const [termYears, setTermYears] = useState(25);
  const [extraMonthly, setExtraMonthly] = useState(0);

  const monthlyRate = annualRate / 100 / 12;
  const numPayments = termYears * 12;

  const monthlyPayment =
    monthlyRate > 0
      ? (loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, numPayments))) /
        (Math.pow(1 + monthlyRate, numPayments) - 1)
      : loanAmount / numPayments;

  const totalCost = monthlyPayment * numPayments;
  const totalInterest = totalCost - loanAmount;

  // First 12 months of amortization
  const schedule: { month: number; payment: number; principal: number; interest: number; balance: number }[] = [];
  let balance = loanAmount;
  for (let m = 1; m <= numPayments && m <= 12; m++) {
    const interestPayment = balance * monthlyRate;
    const principalPayment = monthlyPayment - interestPayment;
    balance = Math.max(0, balance - principalPayment);
    schedule.push({
      month: m,
      payment: monthlyPayment,
      principal: principalPayment,
      interest: interestPayment,
      balance,
    });
  }

  // Early repayment scenario
  function computeEarlyRepayment(extraPayment: number) {
    if (extraPayment <= 0 || monthlyRate === 0) {
      return null;
    }
    let bal = loanAmount;
    let months = 0;
    let totalInterestPaid = 0;
    while (bal > 0 && months < numPayments * 2) {
      months++;
      const interestPortion = bal * monthlyRate;
      const actualPrincipal = Math.min(monthlyPayment + extraPayment - interestPortion, bal);
      if (actualPrincipal <= 0) break;
      bal = Math.max(0, bal - actualPrincipal);
      totalInterestPaid += interestPortion;
    }
    const originalTotalInterest = totalInterest;
    const monthsSaved = numPayments - months;
    const interestSaved = originalTotalInterest - totalInterestPaid;
    const payoffDate = new Date();
    payoffDate.setMonth(payoffDate.getMonth() + months);
    return {
      months,
      monthsSaved,
      totalInterestPaid,
      interestSaved,
      payoffDate: payoffDate.toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
    };
  }

  const early = computeEarlyRepayment(extraMonthly);

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-amber-500/10 border border-primary/15 p-6 animate-fade-in-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute -top-8 -right-8 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 bg-amber-500/5 rounded-full blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center shadow-lg shadow-primary/20">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-secondary mb-1">Borrowing</p>
            <h2 className="font-serif text-2xl text-primary mb-1">Loan Calculator</h2>
            <p className="text-sm text-secondary">Calculate monthly payments and early repayment savings</p>
          </div>
        </div>
      </div>

      {/* Visual divider */}
      <div className="flex items-center gap-4 animate-fade-in-up" style={{ animationDelay: '50ms' }}>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        <span className="text-xs text-secondary/60 uppercase tracking-widest font-medium">Configure</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300" style={{ animationDelay: '50ms' }}>
            <InputField
              label="Loan amount"
              prefix="£"
              value={loanAmount.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setLoanAmount(Number(raw) || 0);
              }}
            />
          </div>

          <div className="animate-slide-up rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300" style={{ animationDelay: '100ms' }}>
            <SliderInput
              label="Annual interest rate"
              value={annualRate}
              onChange={setAnnualRate}
              min={0.1}
              max={20}
              step={0.1}
              formatValue={(v) => `${v}%`}
            />
          </div>

          <div className="animate-slide-up rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <SliderInput
              label="Loan term"
              value={termYears}
              onChange={setTermYears}
              min={1}
              max={40}
              step={1}
              formatValue={(v) => `${v} years`}
            />
          </div>

          <div className="animate-slide-up rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <InputField
              label="Extra monthly payment"
              prefix="£"
              value={extraMonthly.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setExtraMonthly(Number(raw) || 0);
              }}
              helper="Additional amount paid each month to repay early"
            />
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-fade-in-up rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label="Monthly Payment"
              value={formatGBP2(monthlyPayment)}
              sublabel={`${formatGBP(Math.round(totalInterest))} total interest`}
              variant="primary"
            />
          </div>

          <div className="animate-slide-up rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <rect x="2" y="4" width="20" height="16" rx="2"/>
                  <path d="M7 15h0M2 9.5h20"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Loan Summary</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Loan amount</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(loanAmount)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Total interest</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(totalInterest))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Total cost</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(totalCost))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Interest as % of loan</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {((totalInterest / loanAmount) * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="animate-slide-up rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 hover:border-primary/30 hover:shadow-lg transition-all duration-300" style={{ animationDelay: '200ms' }}>
            {/* Loan vs Interest visual breakdown */}
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 6v6l4 2"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Cost Breakdown</p>
              </div>
              <div className="w-full bg-primary/10 rounded-full h-3 overflow-hidden flex">
                <div
                  className="bg-primary h-3 transition-all duration-500 ease-out"
                  style={{ width: `${(loanAmount / totalCost) * 100}%` }}
                  title="Principal"
                />
                <div
                  className="bg-amber-400 h-3 transition-all duration-500 ease-out"
                  style={{ width: `${(totalInterest / totalCost) * 100}%` }}
                  title="Interest"
                />
              </div>
              <div className="flex justify-between mt-1.5">
                <span className="text-xs text-secondary">Principal: {formatGBP(loanAmount)}</span>
                <span className="text-xs text-secondary">Interest: {formatGBP(Math.round(totalInterest))}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M3 3v18h18"/>
                <path d="M18 9l-5 5-4-4-3 3"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Amortization (first 12 months)</p>
            </div>
            <div className="flex flex-col gap-1.5">
              {schedule.map((s) => (
                <div key={s.month} className="flex items-center justify-between gap-2 text-xs group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                  <span className="text-secondary w-6">M{s.month}</span>
                  <div className="flex-1 flex gap-1">
                    <div className="bg-primary/30 h-1.5 rounded-full flex-1 transition-all duration-300" style={{ width: `${(s.principal / monthlyPayment) * 100}%` }} title="Principal" />
                    <div className="bg-amber-400 h-1.5 rounded-full flex-1 transition-all duration-300" style={{ width: `${(s.interest / monthlyPayment) * 100}%` }} title="Interest" />
                  </div>
                  <span className="text-primary tabular-nums w-16 text-right">{formatGBP2(s.balance)}</span>
                </div>
              ))}
              <p className="text-xs text-secondary mt-2">
                <span className="inline-block w-3 h-1.5 bg-primary/30 rounded-sm mr-1"></span>Principal
                <span className="inline-block w-3 h-1.5 bg-amber-400 rounded-sm mr-1 ml-3"></span>Interest
              </p>
            </div>
          </div>

          {extraMonthly > 0 && early && (
            <div className="animate-slide-up rounded-2xl border border-green-300 bg-gradient-to-br from-green-50 to-green-50/50 p-5 flex flex-col gap-3 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '300ms' }}>
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  <path d="M9 12l2 2 4-4"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-green-800 font-medium">Early Repayment Impact</p>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-green-800">New payoff date</span>
                <span className="text-sm font-bold text-green-800 tabular-nums">{early.payoffDate}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-green-800">Months saved</span>
                <span className="text-sm font-bold text-green-800 tabular-nums">{early.monthsSaved} months</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-green-800">Interest saved</span>
                <span className="text-sm font-bold text-green-800 tabular-nums">{formatGBP(Math.round(early.interestSaved))}</span>
              </div>
              <div className="border-t border-green-200 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm text-green-800">Total interest (with extra payments)</span>
                <span className="text-sm font-semibold text-green-800 tabular-nums">{formatGBP(Math.round(early.totalInterestPaid))}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
