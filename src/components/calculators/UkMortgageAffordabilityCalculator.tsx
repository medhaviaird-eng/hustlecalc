"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function calcMonthlyPayment(principal: number, annualRate: number, years: number): number {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  return r > 0
    ? (principal * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1)
    : principal / n;
}

export function UkMortgageAffordabilityCalculator() {
  const [annualIncome, setAnnualIncome] = useState(45000);
  const [partnerIncome, setPartnerIncome] = useState(0);
  const [rate, setRate] = useState(4.5);
  const [termYears, setTermYears] = useState(25);
  const [deposit, setDeposit] = useState(25000);
  const [lenderType, setLenderType] = useState<string>("standard");

  const combinedIncome = annualIncome + partnerIncome;
  const multipliers = lenderType === "high_street" ? [3.5, 4, 4.5, 5] : [3, 3.5, 4, 4.5];
  const maxMortgage = combinedIncome * 4.5;
  const maxPurchasePrice = maxMortgage + deposit;
  const monthlyPayment = calcMonthlyPayment(maxMortgage, rate, termYears);
  const monthlyPayment10 = calcMonthlyPayment(combinedIncome * 3.5 + deposit, rate, termYears);
  const incomeSpentPercent = (monthlyPayment / (combinedIncome / 12)) * 100;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Your annual gross income"
            prefix="£"
            value={annualIncome.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAnnualIncome(Number(raw) || 0);
            }}
          />
          <InputField
            label="Partner's annual gross income (optional)"
            prefix="£"
            value={partnerIncome > 0 ? partnerIncome.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setPartnerIncome(Number(raw) || 0);
            }}
          />
          <InputField
            label="Available deposit"
            prefix="£"
            value={deposit.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setDeposit(Number(raw) || 0);
            }}
          />
          <SliderInput
            label="Mortgage interest rate"
            value={rate}
            onChange={setRate}
            min={1}
            max={10}
            step={0.1}
            formatValue={(v) => `${v}%`}
          />
          <SliderInput
            label="Mortgage term"
            value={termYears}
            onChange={setTermYears}
            min={5}
            max={35}
            step={5}
            formatValue={(v) => `${v} years`}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-primary">Lender type</span>
            <select
              value={lenderType}
              onChange={(e) => setLenderType(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary"
            >
              <option value="standard">Standard (4.5× max)</option>
              <option value="high_street">High street bank (5× possible)</option>
              <option value="specialist">Specialist lender (5.5× possible)</option>
            </select>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Max Mortgage"
            value={formatGBP(Math.round(maxMortgage))}
            sublabel={`at 4.5× combined income (${formatGBP(combinedIncome)}/yr)`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">What This Means</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Max purchase price</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(maxPurchasePrice))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly payment</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(monthlyPayment)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Income spent on mortgage</span>
              <span className="text-sm font-semibold tabular-nums" style={{ color: incomeSpentPercent > 30 ? "#C0392B" : "#4A7C59" }}>
                {incomeSpentPercent.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Income Multiple Comparison</p>
            {[5, 4.5, 4, 3.5, 3].map((mult) => {
              const mortgage = combinedIncome * mult;
              const monthly = calcMonthlyPayment(mortgage, rate, termYears);
              const affordable = (monthly / (combinedIncome / 12)) <= 0.30;
              return (
                <div key={mult} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">{mult}× income</span>
                  <div className="text-right">
                    <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(mortgage))}</span>
                    <span className={`text-xs ml-2 ${affordable ? "text-green-600" : "text-amber-600"}`}>
                      {formatGBP2(monthly)}/mo
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}