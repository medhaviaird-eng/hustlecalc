"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeIncomeTax, getPersonalAllowance } from "@/lib/uk-tax-engine";

const TRADING_ALLOWANCE = 1000;

export function UkSelfEmployedTaxCalculator() {
  const [turnover, setTurnover] = useState(60000);
  const [expenses, setExpenses] = useState(10000);

  const tradingProfit = Math.max(0, turnover - expenses);
  const netProfit = Math.max(0, tradingProfit - TRADING_ALLOWANCE);

  // Class 2: £3.45/week if profit >= LFL
  const LOWER_PROFIT_LIMIT = 12570;
  const class2Weekly = 3.45;
  const class2Annual = netProfit >= LOWER_PROFIT_LIMIT ? class2Weekly * 52 : 0;

  // Class 4: 6% on £12,570–£50,270, 2% above
  const class4Lower = 0.06;
  const class4Upper = 0.02;
  const class4FirstBand = Math.min(Math.max(0, netProfit - LOWER_PROFIT_LIMIT), 50270 - LOWER_PROFIT_LIMIT);
  const class4SecondBand = Math.max(0, netProfit - 50270);
  const class4Total = class4FirstBand * class4Lower + class4SecondBand * class4Upper;

  // Income tax on net profit
  const incomeTax = computeIncomeTax(netProfit, "england");
  const totalTax = class2Annual + class4Total + incomeTax;
  const netAfterTax = netProfit - totalTax;
  const quarterly = totalTax / 4;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Annual turnover"
            prefix="£"
            value={turnover.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setTurnover(Number(raw) || 0);
            }}
            helper="Total income before any deductions"
          />
          <InputField
            label="Allowable expenses"
            prefix="£"
            value={expenses.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setExpenses(Number(raw) || 0);
            }}
            helper={`Equipment, travel, home office, professional costs. Or use £${TRADING_ALLOWANCE.toLocaleString()} trading allowance`}
          />
          <div className="bg-primary/5 border border-primary/20 rounded-card p-4">
            <p className="text-xs text-primary font-medium mb-1">Trading Allowance</p>
            <p className="text-xs text-secondary leading-relaxed">
              The first £{TRADING_ALLOWANCE.toLocaleString()} of expenses is tax-free. Your taxable profit is {formatGBP(Math.round(netProfit))}.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Monthly Take-Home"
            value={formatGBP2(netAfterTax / 12)}
            sublabel={`Quarterly payment: ${formatGBP2(quarterly)}`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Profit & Loss</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Turnover</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(turnover)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Expenses</span>
              <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(expenses)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Trading profit</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(tradingProfit)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Trading allowance</span>
              <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(TRADING_ALLOWANCE)}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Taxable profit</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(netProfit))}</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Tax Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Class 2 NIC (flat £3.45/wk)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(class2Annual))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Class 4 NIC (6% + 2%)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(class4Total))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Income tax</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(incomeTax))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total tax</span>
              <span className="text-sm font-bold text-red-600 tabular-nums">{formatGBP(Math.round(totalTax))}</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Quarterly Payments</p>
            {[
              { q: "Q1", due: "14 Jan 2025" },
              { q: "Q2", due: "31 Jul 2025" },
              { q: "Q3", due: "31 Oct 2025" },
              { q: "Q4", due: "31 Jan 2026" },
            ].map(({ q, due }) => (
              <div key={q} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded">{q}</span>
                  <span className="text-sm text-secondary">{due}</span>
                </div>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(quarterly)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
