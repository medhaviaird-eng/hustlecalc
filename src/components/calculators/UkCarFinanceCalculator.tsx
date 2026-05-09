"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { clampNumber, validateCurrency, validatePercentage } from "@/lib/validation";

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function monthlyPaymentHP(principal: number, apr: number, months: number): number {
  const r = apr / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * (r * Math.pow(1 + r, months))) / (Math.pow(1 + r, months) - 1);
}

// Calculate remaining balance on HP loan
function remainingBalanceHP(principal: number, apr: number, termMonths: number, monthsPaid: number): number {
  if (monthsPaid >= termMonths) return 0;
  const r = apr / 100 / 12;
  if (r === 0) return principal * (1 - monthsPaid / termMonths);
  const monthly = monthlyPaymentHP(principal, apr, termMonths);
  let balance = principal;
  for (let i = 0; i < monthsPaid; i++) {
    const interest = balance * r;
    balance = balance + interest - monthly;
  }
  return Math.max(0, balance);
}

export function UkCarFinanceCalculator() {
  const [price, setPrice] = useState(25000);
  const [deposit, setDeposit] = useState(2500);
  const [aprHP, setAprHP] = useState(7.9);
  const [termMonths, setTermMonths] = useState(48);
  const [gfvPercent, setGfvPercent] = useState(40); // PCP GFV as % of price
  const [aprPCP, setAprPCP] = useState(6.9);
  const [leaseMonthly, setLeaseMonthly] = useState(299);
  const [showEarlySettlement, setShowEarlySettlement] = useState(false);
  const [monthsIntoContract, setMonthsIntoContract] = useState(12);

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

  // Early settlement calculations for HP
  const hpRemainingBalance = remainingBalanceHP(hpLoan, aprHP, termMonths, monthsIntoContract);
  const hpSettlementFee = hpRemainingBalance * 0.01; // 1% settlement fee
  const hpEarlySettlementCost = hpRemainingBalance + hpSettlementFee;
  const hpSavedBySettling = hpTotal - (deposit + hpMonthly * monthsIntoContract + hpEarlySettlementCost);

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative gradient header with blur orbs */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-amber-500/10 border border-primary/15 p-6 animate-slide-up">
        <div className="absolute -top-8 -right-8 w-32 h-32 bg-amber-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/15 rounded-full blur-2xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-amber-500/5 rounded-full blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center shadow-lg shadow-primary/20 ring-1 ring-white/10">
            <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8c-.2.4-.2.8-.2 1.3v3.7c0 .6.4 1 1 1h2"/>
              <circle cx="7" cy="17" r="2"/>
              <circle cx="17" cy="17" r="2"/>
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-secondary mb-1">Vehicle Financing</p>
            <h2 className="font-serif text-2xl text-primary mb-1">Car Finance Calculator</h2>
            <p className="text-sm text-secondary leading-relaxed">Compare HP, PCP and leasing costs side by side to find the best option for your budget</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <InputField
              label="Vehicle price"
              prefix="£"
              value={price.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setPrice(clampNumber(Number(raw) || 0, 0, 10_000_000));
              }}
            />
          </div>
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <SliderInput
              label="Deposit"
              value={deposit}
              onChange={setDeposit}
              min={0}
              max={price * 0.5}
              step={100}
              formatValue={(v) => `£${v.toLocaleString()} (${price > 0 ? ((v / price) * 100).toFixed(0) : 0}%)`}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
            <div className="p-4 bg-surface border border-primary/20 rounded-card flex flex-col gap-3 hover:border-primary/30 transition-colors">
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
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
            <div className="p-4 bg-surface border border-primary/20 rounded-card flex flex-col gap-3 hover:border-primary/30 transition-colors">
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
                onChange={(v) => setAprPCP(clampNumber(v, 0, 20))}
                min={0}
                max={20}
                step={0.1}
                formatValue={(v) => `${v}%`}
              />
            </div>
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '250ms' }}>
            <div className="p-4 bg-surface border border-primary/20 rounded-card flex flex-col gap-3 hover:border-primary/30 transition-colors">
              <p className="text-sm font-semibold text-primary">Leasing</p>
              <SliderInput
                label="Monthly lease payment"
                value={leaseMonthly}
                onChange={(v) => setLeaseMonthly(validateCurrency(v, 10000))}
                min={50}
                max={1000}
                step={10}
                formatValue={(v) => `£${v}/month`}
              />
            </div>
          </div>

          {/* Early Settlement Calculator */}
          <div className="relative rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-4 animate-slide-up hover:border-primary/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300 overflow-hidden" style={{ animationDelay: '300ms' }}>
            <div className="absolute -top-4 -right-4 w-20 h-20 bg-amber-500/10 rounded-full blur-2xl" />
            <div className="relative flex items-center justify-between">
              <p className="text-sm font-semibold text-primary">Early Settlement (HP)</p>
              <button
                onClick={() => setShowEarlySettlement(!showEarlySettlement)}
                className="text-xs text-primary hover:text-primary/80 underline"
              >
                {showEarlySettlement ? 'Hide' : 'Show'}
              </button>
            </div>

            {showEarlySettlement && (
              <>
                <div className="bg-amber-50 border border-amber-200 rounded p-3 text-xs text-amber-800">
                  Most HP agreements allow early settlement. The amount owed is the remaining balance plus a settlement fee (typically 1-2 months interest, max 18 days interest).
                </div>

                <SliderInput
                  label="Months into contract"
                  value={monthsIntoContract}
                  onChange={setMonthsIntoContract}
                  min={1}
                  max={termMonths - 1}
                  step={1}
                  formatValue={(v) => `${v} months`}
                />

                <div className="border-t border-primary/10 pt-3 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-secondary">Remaining balance:</span>
                    <span className="font-medium">{formatGBP(Math.round(hpRemainingBalance))}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-secondary">Settlement fee (1%):</span>
                    <span className="font-medium text-amber-600">{formatGBP(Math.round(hpSettlementFee))}</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold border-t border-primary/10 pt-2">
                    <span className="text-primary">Total settlement cost:</span>
                    <span className="text-primary">{formatGBP(Math.round(hpEarlySettlementCost))}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-secondary">Saved vs completing contract:</span>
                    <span className="font-medium text-green-600">{formatGBP(Math.round(hpSavedBySettling))}</span>
                  </div>
                </div>

                <p className="text-xs text-secondary">
                  Note: Actual settlement amounts may vary. Check your credit agreement for exact terms.
                </p>
              </>
            )}
          </div>
        </div>

        {/* Visual divider with gradient fade */}
        <div className="hidden lg:flex items-center gap-4 animate-slide-up" style={{ animationDelay: '280ms' }}>
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
          <span className="text-xs text-secondary/60 uppercase tracking-widest font-medium">Results</span>
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-green-600 via-green-600/95 to-green-600/90 p-6 shadow-xl shadow-green-600/20 hover:shadow-2xl hover:shadow-green-600/25 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '0ms' }}>
            <ResultCard
              label="Cheapest Option"
              value={formatGBP2(Math.min(hpTotal, pcpTotalHandback, leaseTotal))}
              sublabel="Total cost over term"
              variant="primary"
            />
          </div>

          {/* HP - Green gradient card for ownership (positive) */}
          <div className="animate-slide-up rounded-2xl border border-green-500/30 bg-gradient-to-br from-green-50/80 via-surface to-green-50/40 border-l-4 border-l-green-500 p-5 flex flex-col gap-3 hover:border-green-500/50 hover:shadow-lg hover:shadow-green-500/10 hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shadow-sm">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  <path d="M9 12l2 2 4-4"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-green-700 font-semibold">Hire Purchase</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-green-500/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Monthly payment</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(hpMonthly)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-green-500/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Total cost</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(hpTotal))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-green-500/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Total interest</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(hpTotalInterest))}</span>
            </div>
            <p className="text-xs text-green-700 mt-1 flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              You own the car at end
            </p>
          </div>

          {/* PCP - Amber gradient card (neutral/warning) */}
          <div className="animate-slide-up rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-50/80 via-surface to-amber-50/40 border-l-4 border-l-amber-500 p-5 flex flex-col gap-3 hover:border-amber-500/50 hover:shadow-lg hover:shadow-amber-500/10 hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-sm">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 8v4M12 16h.01"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-amber-700 font-semibold">PCP</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-amber-500/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Monthly payment</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(pcpMonthly)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-amber-500/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">GFV / balloon</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(pcpGfv))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-amber-500/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Total (hand back)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(pcpTotalHandback))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-amber-500/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Total (pay GFV)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(pcpTotalWithBalloon))}</span>
            </div>
            <p className="text-xs text-amber-700 mt-1 flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              Return = no ownership. Pay GFV = you own it.
            </p>
          </div>

          {/* Leasing - Blue gradient card (neutral/info) */}
          <div className="animate-slide-up rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-50/80 via-surface to-blue-50/40 border-l-4 border-l-blue-500 p-5 flex flex-col gap-3 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/10 hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '300ms' }}>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-sm">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8c-.2.4-.2.8-.2 1.3v3.7c0 .6.4 1 1 1h2"/>
                  <circle cx="7" cy="17" r="2"/>
                  <circle cx="17" cy="17" r="2"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-blue-700 font-semibold">Leasing</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-blue-500/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Monthly payment</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(leaseMonthly)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-blue-500/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Total cost (with deposit)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(leaseTotal))}</span>
            </div>
            <p className="text-xs text-blue-600 mt-1 flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-500">
                <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/>
              </svg>
              Return car at end. No ownership. Mileage limits apply.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}