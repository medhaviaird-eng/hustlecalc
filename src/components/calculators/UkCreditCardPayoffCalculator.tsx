"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function simulateCC(balance: number, apr: number, monthlyPayment: number): { months: number; totalInterest: number; totalPaid: number } {
  let b = balance;
  let months = 0;
  let totalInterest = 0;
  while (b > 0.01 && months < 600) {
    months++;
    const interest = b * (apr / 100 / 12);
    totalInterest += interest;
    b += interest;
    b = Math.max(0, b - monthlyPayment);
  }
  return { months, totalInterest: Math.round(totalInterest), totalPaid: Math.round(balance + totalInterest) };
}

export function UkCreditCardPayoffCalculator() {
  const [balance, setBalance] = useState(3000);
  const [apr, setApr] = useState(20);
  const [fixedPayment, setFixedPayment] = useState(100);

  const minPaymentPercent = 0.02;
  const minPaymentFloor = 25;
  const minPayment = Math.max(balance * minPaymentPercent, minPaymentFloor);

  const minimumResult = simulateCC(balance, apr, minPayment);
  const fixedResult = simulateCC(balance, apr, fixedPayment);
  const transferApr = 0;
  const transferResult = simulateCC(balance, transferApr, fixedPayment);

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Credit card balance"
            prefix="£"
            value={balance.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setBalance(Number(raw) || 0);
            }}
          />
          <SliderInput
            label="Card APR"
            value={apr}
            onChange={setApr}
            min={5}
            max={40}
            step={0.5}
            formatValue={(v) => `${v}%`}
          />
          <SliderInput
            label="Monthly payment"
            value={fixedPayment}
            onChange={setFixedPayment}
            min={minPayment}
            max={balance * 2}
            step={5}
            formatValue={(v) => `£${v}/month`}
            helper={`Minimum payment: ${formatGBP2(minPayment)} (2% or £25 whichever is higher)`}
          />
          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800">
              <strong>Balance transfer tip:</strong> A 0% balance transfer card could save you {formatGBP(Math.round(minimumResult.totalInterest - (balance * 0.03)))} in transfer fee vs {formatGBP(minimumResult.totalInterest)} interest.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Time to Clear (fixed payment)"
            value={`${fixedResult.months} months`}
            sublabel={`${(fixedResult.months / 12).toFixed(1)} years`}
            variant="primary"
          />

          {[
            { label: "Only minimums", result: minimumResult, note: `${formatGBP2(minPayment)}/mo`, recommended: false },
            { label: "Fixed payment", result: fixedResult, note: `${formatGBP2(fixedPayment)}/mo`, recommended: true },
            { label: "0% Transfer + fixed", result: transferResult, note: "No interest period", recommended: false },
          ].map(({ label, result, note, recommended }) => (
            <div key={label} className={`rounded-card border p-5 flex flex-col gap-3 ${recommended ? "border-primary bg-surface" : "border-primary/20 bg-surface"}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-primary">{label}</p>
                  <p className="text-xs text-secondary">{note}</p>
                </div>
                {recommended && <span className="text-xs bg-primary text-white px-2 py-0.5 rounded">Recommended</span>}
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Total interest</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(result.totalInterest)}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Total cost</span>
                <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(result.totalPaid)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
