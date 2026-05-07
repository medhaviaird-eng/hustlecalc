"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";

function calcMonthlyPayment(principal: number, annualRate: number, years: number): number {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  return r > 0
    ? (principal * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1)
    : principal / n;
}

export function UkAffordabilityCalculator() {
  const [annualIncome, setAnnualIncome] = useState(40000);
  const [monthlyOutgoings, setMonthlyOutgoings] = useState(800);
  const [rate, setRate] = useState(5.5);
  const [term, setTerm] = useState(25);

  const multipliers = [
    { label: "3× income", mult: 3, note: "Conservative / high outgoings" },
    { label: "4× income", mult: 4, note: "Standard UK mortgage" },
    { label: "4.5× income", mult: 4.5, note: "Higher end / joint income" },
    { label: "5× income", mult: 5, note: "Maximum stretch" },
  ];

  const netMonthlyIncome = annualIncome / 12;
  const netMonthly = netMonthlyIncome - monthlyOutgoings;
  const maxSafeRent = netMonthlyIncome * 0.35;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Annual gross income"
            prefix="£"
            value={annualIncome.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAnnualIncome(Number(raw) || 0);
            }}
          />
          <InputField
            label="Monthly outgoings (debts, bills, etc.)"
            prefix="£"
            value={monthlyOutgoings.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setMonthlyOutgoings(Number(raw) || 0);
            }}
            helper="Existing monthly debt repayments, bills, etc."
          />
          <InputField
            label="Expected interest rate"
            suffix="%"
            value={rate.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9.]/g, "");
              setRate(Number(raw) || 0);
            }}
          />
          <InputField
            label="Loan term (years)"
            value={term.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setTerm(Number(raw) || 0);
            }}
          />
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Safe Monthly Payment"
            value={formatGBP2(netMonthly * 0.35)}
            sublabel={`≤ 35% of net monthly income (${formatGBP2(netMonthly)}/mo net)`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">
              How Much You Can Borrow
            </p>
            <div className="flex flex-col gap-3">
              {multipliers.map(({ label, mult, note }) => {
                const amount = annualIncome * mult;
                const monthly = calcMonthlyPayment(amount, rate, term);
                const affordable = monthly <= netMonthly * 0.35;
                return (
                  <div key={label} className={`flex items-center justify-between gap-3 p-3 rounded-card ${affordable ? "bg-green-50 border border-green-300" : "bg-amber-50 border border-amber-300"}`}>
                    <div>
                      <p className={`text-sm font-semibold ${affordable ? "text-green-800" : "text-amber-800"}`}>{label}</p>
                      <p className="text-xs text-secondary">{note}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-semibold ${affordable ? "text-green-800" : "text-amber-800"} tabular-nums`}>{formatGBP(Math.round(amount))}</p>
                      <p className="text-xs text-secondary">{formatGBP2(monthly)}/mo</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Your Numbers</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly income</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(netMonthlyIncome)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Safe rent/loan payment</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(maxSafeRent)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
