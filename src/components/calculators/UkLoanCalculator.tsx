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

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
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
            formatValue={(v) => `${v} years`}
          />
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Monthly Payment"
            value={formatGBP2(monthlyPayment)}
            sublabel={`${formatGBP(Math.round(totalInterest))} total interest`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Loan Summary</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Loan amount</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(loanAmount)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total interest</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(totalInterest))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total cost</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(totalCost))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Interest as % of loan</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {((totalInterest / loanAmount) * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">Amortization (first 12 months)</p>
            <div className="flex flex-col gap-1.5">
              {schedule.map((s) => (
                <div key={s.month} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-secondary w-6">M{s.month}</span>
                  <div className="flex-1 flex gap-1">
                    <div className="bg-primary/30 h-1.5 rounded-full flex-1" style={{ width: `${(s.principal / monthlyPayment) * 100}%` }} title="Principal" />
                    <div className="bg-amber-400 h-1.5 rounded-full flex-1" style={{ width: `${(s.interest / monthlyPayment) * 100}%` }} title="Interest" />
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
        </div>
      </div>
    </div>
  );
}
