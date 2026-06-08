"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { clampNumber, validateCurrency } from "@/lib/validation";
import { MISC_RATES } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function monthlyPaymentHP(principal: number, apr: number, months: number): number {
  const r = apr / 100 / 12;
  if (r === 0) return Math.round(principal / months * 100) / 100;
  return Math.round((principal * (r * Math.pow(1 + r, months))) / (Math.pow(1 + r, months) - 1) * 100) / 100;
}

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
  const [gfvPercent, setGfvPercent] = useState(40);
  const [aprPCP, setAprPCP] = useState(6.9);
  const [leaseMonthly, setLeaseMonthly] = useState(299);
  const [showEarlySettlement, setShowEarlySettlement] = useState(false);
  const [monthsIntoContract, setMonthsIntoContract] = useState(12);

  const hpLoan = price - deposit;
  const hpMonthly = monthlyPaymentHP(hpLoan, aprHP, termMonths);
  const hpTotal = deposit + hpMonthly * termMonths;
  const hpTotalInterest = hpTotal - price;

  const pcpGfv = price * (gfvPercent / 100);
  const pcpMonthly = monthlyPaymentHP(price * 0.1, aprPCP, termMonths);
  const pcpTotalPayments = pcpMonthly * termMonths;
  const pcpTotalHandback = deposit + pcpTotalPayments;
  const pcpTotalWithBalloon = deposit + pcpTotalPayments + pcpGfv;

  const leaseTotal = deposit + leaseMonthly * termMonths;

  const hpRemainingBalance = remainingBalanceHP(hpLoan, aprHP, termMonths, monthsIntoContract);
  const hpSettlementFee = hpRemainingBalance * MISC_RATES.carHpSettlementFeeRate;
  const hpEarlySettlementCost = hpRemainingBalance + hpSettlementFee;
  const hpSavedBySettling = Math.max(0, hpTotal - (deposit + hpMonthly * monthsIntoContract + hpEarlySettlementCost));

  const resultsSummary = `Price: ${formatGBP(price)} | Deposit: ${formatGBP(deposit)} | Cheapest: ${formatGBP2(Math.min(hpTotal, pcpTotalHandback, leaseTotal))}`;

  return (
    <>
      <CalculatorActions calculatorName="UK Car Finance Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/15 rounded-full blur-2xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-[var(--color-warning)]/5 rounded-full blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20 ring-1 ring-white/10">
              <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8c-.2.4-.2.8-.2 1.3v3.7c0 .6.4 1 1 1h2"/>
                <circle cx="7" cy="17" r="2"/>
                <circle cx="17" cy="17" r="2"/>
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Vehicle Financing</p>
              <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Car Finance Calculator</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Compare HP, PCP and leasing costs side by side to find the best option for your budget</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Vehicle price"
            prefix="£"
            value={price.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setPrice(clampNumber(Number(raw) || 0, 0, 10_000_000));
            }}
          />
          <SliderInput
            label="Deposit"
            value={deposit}
            onChange={setDeposit}
            min={0}
            max={price * 0.5}
            step={100}
            formatValue={(v) => `£${v.toLocaleString()} (${price > 0 ? ((v / price) * 100).toFixed(0) : 0}%)`}
          />

          <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card flex flex-col gap-3 hover:border-[var(--color-primary)]/30 transition-colors">
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">Hire Purchase (HP)</p>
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

          <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card flex flex-col gap-3 hover:border-[var(--color-primary)]/30 transition-colors">
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">PCP (Personal Contract Plan)</p>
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

          <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card flex flex-col gap-3 hover:border-[var(--color-primary)]/30 transition-colors">
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">Leasing</p>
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

          <div className="relative rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-4 hover:border-[var(--color-primary)]/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300 overflow-hidden">
            <div className="absolute -top-4 -right-4 w-20 h-20 bg-[var(--color-warning)]/10 rounded-full blur-2xl" />
            <div className="relative flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">Early Settlement (HP)</p>
              <button type="button"
                onClick={() => setShowEarlySettlement(!showEarlySettlement)}
                className="text-xs text-[var(--color-text-primary)] hover:text-[var(--color-text-primary)]/80 underline"
              >
                {showEarlySettlement ? 'Hide' : 'Show'}
              </button>
            </div>

            {showEarlySettlement && (
              <>
                <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded p-3 text-xs text-[var(--color-warning)]">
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
                {[
                  { label: "Remaining balance", value: formatGBP(Math.round(hpRemainingBalance)) },
                  { label: "Settlement fee (1%)", value: formatGBP(Math.round(hpSettlementFee)), color: "text-[var(--color-warning)]" },
                  { label: "Total settlement cost", value: formatGBP(Math.round(hpEarlySettlementCost)), bold: true },
                  { label: "Saved vs completing contract", value: formatGBP(Math.round(hpSavedBySettling)), color: "text-[var(--color-success)]" },
                ].map(({ label, value, color, bold }) => (
                  <div key={label} className={`flex justify-between text-sm ${bold ? 'font-semibold border-t border-[var(--color-primary)]/10 pt-3' : ''}`}>
                    <span className="text-[var(--color-text-secondary)]">{label}</span>
                    <span className={`font-medium ${color || ''}`}>{value}</span>
                  </div>
                ))}
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Note: Actual settlement amounts may vary. Check your credit agreement for exact terms.
                </p>
              </>
            )}
          </div>
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-success)] via-success/95 to-[var(--color-success)]/90 p-6 shadow-xl shadow-[var(--color-success)]/20 hover:shadow-2xl hover:shadow-[var(--color-success)]/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Cheapest Option"
              value={formatGBP2(Math.min(hpTotal, pcpTotalHandback, leaseTotal))}
              sublabel="Total cost over term"
              variant="primary"
            />
          </div>

          <div className="rounded-2xl border-l-4 border-[var(--color-success)]/30 bg-gradient-to-br from-[var(--color-success)]/10 via-[var(--color-surface)] to-[var(--color-success)]/10 p-5 flex flex-col gap-3 hover:border-[var(--color-success)]/50 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[var(--color-success)] to-[var(--color-success)]/80 flex items-center justify-center shadow-sm">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  <path d="M9 12l2 2 4-4"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-[var(--color-success)] font-semibold">Hire Purchase</p>
            </div>
            {[
              { label: "Monthly payment", value: formatGBP2(hpMonthly) },
              { label: "Total cost", value: formatGBP(Math.round(hpTotal)) },
              { label: "Total interest", value: formatGBP(Math.round(hpTotalInterest)) },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
              </div>
            ))}
            <p className="text-xs text-[var(--color-success)] mt-1 flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-success)]">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              You own the car at end
            </p>
          </div>

          <div className="rounded-2xl border-l-4 border-[var(--color-warning)]/30 bg-gradient-to-br from-[var(--color-warning)]/80 via-[var(--color-surface)] to-[var(--color-warning)]/40 p-5 flex flex-col gap-3 hover:border-[var(--color-warning)]/50 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-sm">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 8v4M12 16h.01"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-[var(--color-warning)] font-semibold">PCP</p>
            </div>
            {[
              { label: "Monthly payment", value: formatGBP2(pcpMonthly) },
              { label: "GFV / balloon", value: formatGBP(Math.round(pcpGfv)) },
              { label: "Total (hand back)", value: formatGBP(Math.round(pcpTotalHandback)) },
              { label: "Total (pay GFV)", value: formatGBP(Math.round(pcpTotalWithBalloon)) },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
              </div>
            ))}
            <p className="text-xs text-[var(--color-warning)] mt-1 flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)]">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Return = no ownership. Pay GFV = you own it.
            </p>
          </div>

          <div className="rounded-2xl border-l-4 border-[var(--color-info)]/30 bg-gradient-to-br from-[var(--color-info)]/80 via-[var(--color-surface)] to-[var(--color-info)]/40 p-5 flex flex-col gap-3 hover:border-[var(--color-info)]/50 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[var(--color-teal)] to-[var(--color-teal)] flex items-center justify-center shadow-sm">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8c-.2.4-.2.8-.2 1.3v3.7c0 .6.4 1 1 1h2"/>
                  <circle cx="7" cy="17" r="2"/>
                  <circle cx="17" cy="17" r="2"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-[var(--color-info)] font-semibold">Leasing</p>
            </div>
            {[
              { label: "Monthly payment", value: formatGBP2(leaseMonthly) },
              { label: "Total cost (with deposit)", value: formatGBP(Math.round(leaseTotal)) },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
              </div>
            ))}
            <p className="text-xs text-[var(--color-info)] mt-1 flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-info)]">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Return car at end. No ownership. Mileage limits apply.
            </p>
          </div>
        </>
      }
    />
    </>
  );
}
