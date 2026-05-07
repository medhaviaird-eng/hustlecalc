"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function monthlyPaymentHP(principal: number, apr: number, months: number): number {
  const r = apr / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * (r * Math.pow(1 + r, months))) / (Math.pow(1 + r, months) - 1);
}

export function UkCarFinanceCalculator() {
  const [price, setPrice] = useState(25000);
  const [deposit, setDeposit] = useState(2500);
  const [aprHP, setAprHP] = useState(7.9);
  const [termMonths, setTermMonths] = useState(48);
  const [gfvPercent, setGfvPercent] = useState(40); // PCP GFV as % of price
  const [aprPCP, setAprPCP] = useState(6.9);
  const [leaseMonthly, setLeaseMonthly] = useState(299);

  const hpLoan = price - deposit;
  const hpMonthly = monthlyPaymentHP(hpLoan, aprHP, termMonths);
  const hpTotal = deposit + hpMonthly * termMonths;
  const hpTotalInterest = hpTotal - price;

  const pcpGfv = price * (gfvPercent / 100);
  const pcpFinanceAmount = price - deposit - pcpGfv;
  const pcpMonthly = monthlyPaymentHP(pcpFinanceAmount, aprPCP, termMonths);
  const pcpTotalWithBalloon = deposit + pcpMonthly * termMonths + pcpGfv;
  const pcpTotalHandback = deposit + pcpMonthly * termMonths; // no GFV paid
  const pcpTotalInterestWithBalloon = pcpTotalWithBalloon - price;

  const leaseTotal = deposit + leaseMonthly * termMonths;
  const leaseTotalInterest = leaseTotal - price;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Vehicle price"
            prefix="£"
            value={price.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setPrice(Number(raw) || 0);
            }}
          />
          <SliderInput
            label="Deposit"
            value={deposit}
            onChange={setDeposit}
            min={0}
            max={price * 0.5}
            step={100}
            formatValue={(v) => `£${v.toLocaleString()} (${((v / price) * 100).toFixed(0)}%)`}
          />

          <div className="p-4 bg-surface border border-primary/20 rounded-card flex flex-col gap-3">
            <p className="text-sm font-semibold text-primary">Hire Purchase (HP)</p>
            <SliderInput
              label="HP APR"
              value={aprHP}
              onChange={setAprHP}
              min={0}
              max={20}
              step={0.1}
              formatValue={(v) => `${v}%`}
            />
            <SliderInput
              label="HP Term"
              value={termMonths}
              onChange={setTermMonths}
              min={12}
              max={60}
              step={12}
              formatValue={(v) => `${v} months`}
            />
          </div>

          <div className="p-4 bg-surface border border-primary/20 rounded-card flex flex-col gap-3">
            <p className="text-sm font-semibold text-primary">PCP (Personal Contract Plan)</p>
            <SliderInput
              label="PCP GFV (% of price)"
              value={gfvPercent}
              onChange={setGfvPercent}
              min={10}
              max={60}
              step={5}
              formatValue={(v) => `${v}% = ${formatGBP(Math.round(price * v / 100))}`}
            />
            <SliderInput
              label="PCP APR"
              value={aprPCP}
              onChange={setAprPCP}
              min={0}
              max={20}
              step={0.1}
              formatValue={(v) => `${v}%`}
            />
          </div>

          <div className="p-4 bg-surface border border-primary/20 rounded-card flex flex-col gap-3">
            <p className="text-sm font-semibold text-primary">Leasing</p>
            <SliderInput
              label="Monthly lease payment"
              value={leaseMonthly}
              onChange={setLeaseMonthly}
              min={50}
              max={1000}
              step={10}
              formatValue={(v) => `£${v}/month`}
            />
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Cheapest: HP"
            value={formatGBP2(Math.min(hpTotal, pcpTotalHandback, leaseTotal))}
            sublabel="Total cost over term"
            variant="primary"
          />

          {/* HP */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Hire Purchase</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly payment</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(hpMonthly)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total cost</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(hpTotal))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total interest</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(hpTotalInterest))}</span>
            </div>
            <p className="text-xs text-green-700 mt-1">✓ You own the car at end</p>
          </div>

          {/* PCP */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">PCP</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly payment</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(pcpMonthly)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">GFV / balloon</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(pcpGfv))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total (hand back)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(pcpTotalHandback))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total (pay GFV)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(pcpTotalWithBalloon))}</span>
            </div>
            <p className="text-xs text-amber-700 mt-1">⚠ Return = no ownership. Pay GFV = you own it.</p>
          </div>

          {/* Leasing */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Leasing</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly payment</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(leaseMonthly)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total cost (with deposit)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(leaseTotal))}</span>
            </div>
            <p className="text-xs text-secondary mt-1">↩ Return car at end. No ownership. Mileage limits apply.</p>
          </div>
        </div>
      </div>
    </div>
  );
}