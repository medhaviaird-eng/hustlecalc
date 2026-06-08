"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { CalculatorActions } from "@/components/CalculatorActions";

export function UkLoanCalculator() {
  const [loanAmount, setLoanAmount] = useState(150000);
  const [annualRate, setAnnualRate] = useState(5.5);
  const [termYears, setTermYears] = useState(25);
  const [extraMonthly, setExtraMonthly] = useState(0);

  const monthlyRate = annualRate / 100 / 12;
  const numPayments = termYears * 12;

  const rawMonthlyPayment =
    monthlyRate > 0
      ? (loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, numPayments))) /
        (Math.pow(1 + monthlyRate, numPayments) - 1)
      : loanAmount / numPayments;
  const monthlyPayment = Math.round(rawMonthlyPayment * 100) / 100;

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

  const resultsSummary = `Loan: ${formatGBP(loanAmount)}, Rate: ${annualRate}%, Term: ${termYears} years, Monthly payment: ${formatGBP2(monthlyPayment)}, Total interest: ${formatGBP(Math.round(totalInterest))}`;

  return (
    <>
      <CalculatorActions calculatorName="Loan Calculator" resultsSummary={resultsSummary} />
    <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-primary)]/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-warning)]/10 rounded-full blur-2xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 bg-[var(--color-warning)]/5 rounded-full blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Borrowing</p>
              <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Loan Calculator</h2>
              <p className="text-sm text-[var(--color-text-secondary)]">Calculate monthly payments and early repayment savings</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Loan amount"
            prefix="£"
            value={loanAmount.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setLoanAmount(Number(raw) || 0);
            }}
          />
          <SliderInput
            label="Annual interest rate"
            value={annualRate}
            onChange={setAnnualRate}
            min={0.1}
            max={20}
            step={0.1}
            formatValue={(v) => `${v}%`}
          />
          <SliderInput
            label="Loan term"
            value={termYears}
            onChange={setTermYears}
            min={1}
            max={40}
            step={1}
            formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
          />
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
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Monthly Payment"
              value={formatGBP2(monthlyPayment)}
              sublabel={`${formatGBP(Math.round(totalInterest))} total interest`}
              variant="primary"
            />
          </div>

          <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
              <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)]/10 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <rect x="2" y="4" width="20" height="16" rx="2"/>
                  <path d="M7 15h0M2 9.5h20"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Loan Summary</p>
            </div>
            {[
              { label: "Loan amount", value: formatGBP(loanAmount) },
              { label: "Total interest", value: formatGBP(Math.round(totalInterest)) },
              { label: "Total cost", value: formatGBP(Math.round(totalCost)) },
              { label: "Interest as % of loan", value: `${loanAmount > 0 ? ((totalInterest / loanAmount) * 100).toFixed(1) : "0.0"}%` },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 hover:border-[var(--color-primary)]/30 hover:shadow-lg transition-all duration-300">
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 6v6l4 2"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Cost Breakdown</p>
              </div>
              <div className="w-full bg-[var(--color-primary)]/10 rounded-full h-3 overflow-hidden flex">
                <div
                  className="bg-[var(--color-primary)] h-3 transition-all duration-500 ease-out"
                  style={{ width: `${totalCost > 0 ? (loanAmount / totalCost) * 100 : 0}%` }}
                />
                <div
                  className="bg-[var(--color-warning)] h-3 transition-all duration-500 ease-out"
                  style={{ width: `${totalCost > 0 ? (totalInterest / totalCost) * 100 : 0}%` }}
                />
              </div>
              <div className="flex justify-between mt-1.5">
                <span className="text-xs text-[var(--color-text-secondary)]">Principal: {formatGBP(loanAmount)}</span>
                <span className="text-xs text-[var(--color-text-secondary)]">Interest: {formatGBP(Math.round(totalInterest))}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M3 3v18h18"/>
                <path d="M18 9l-5 5-4-4-3 3"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Amortization (first 12 months)</p>
            </div>
            <div className="flex flex-col gap-1.5">
              {schedule.map((s) => (
                <div key={s.month} className="flex items-center justify-between gap-2 text-xs group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                  <span className="text-[var(--color-text-secondary)] w-6">M{s.month}</span>
                  <div className="flex-1 flex gap-1">
                    <div className="bg-[var(--color-primary)]/30 h-1.5 rounded-full flex-1" style={{ width: `${monthlyPayment > 0 ? (s.principal / monthlyPayment) * 100 : 0}%` }} title="Principal" />
                    <div className="bg-[var(--color-warning)] h-1.5 rounded-full flex-1" style={{ width: `${monthlyPayment > 0 ? (s.interest / monthlyPayment) * 100 : 0}%` }} title="Interest" />
                  </div>
                  <span className="text-[var(--color-text-primary)] tabular-nums w-16 text-right">{formatGBP2(s.balance)}</span>
                </div>
              ))}
              <p className="text-xs text-[var(--color-text-secondary)] mt-2">
                <span className="inline-block w-3 h-1.5 bg-[var(--color-primary)]/30 rounded-sm mr-1"></span>Principal
                <span className="inline-block w-3 h-1.5 bg-[var(--color-warning)] rounded-sm mr-1 ml-3"></span>Interest
              </p>
            </div>
          </div>

          {extraMonthly > 0 && early && (
            <div className="rounded-2xl border border-[var(--color-success)]/30 bg-gradient-to-br from-[var(--color-success)]/10 to-[var(--color-success)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-success)]">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  <path d="M9 12l2 2 4-4"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-success)] font-medium">Early Repayment Impact</p>
              </div>
              {[
                { label: "New payoff date", value: early.payoffDate },
                { label: "Months saved", value: `${early.monthsSaved} months` },
                { label: "Interest saved", value: formatGBP(Math.round(early.interestSaved)) },
                { label: "Total interest (with extra payments)", value: formatGBP(Math.round(early.totalInterestPaid)) },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-[var(--color-success)]">{label}</span>
                  <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">{value}</span>
                </div>
              ))}
            </div>
          )}
        </>
      }
    />
    </>
  );
}
