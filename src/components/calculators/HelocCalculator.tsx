"use client";

import { useState, useCallback, useMemo } from "react";
import { Card } from "@/components/ui/Card";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatCurrency } from "@/lib/numberFormat";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

/** Standard PMT: (pv * r * (1+r)^n) / ((1+r)^n - 1) */
function pmt(rate: number, nper: number, pv: number): number {
  if (rate === 0) return pv / nper;
  const r = Math.pow(1 + rate, nper);
  return (pv * rate * r) / (r - 1);
}

export function HelocCalculator() {
  const [homeValue, setHomeValue] = useState(450000);
  const [currentMortgage, setCurrentMortgage] = useState(280000);
  const [helocAmount, setHelocAmount] = useState(50000);
  const [helocRate, setHelocRate] = useState(8.5);
  const [drawYears, setDrawYears] = useState(10);
  const [repaymentYears, setRepaymentYears] = useState(20);

  const results = useMemo(() => {
    const MAX_CLTV = 0.85;
    const maxBorrowing = homeValue * MAX_CLTV - currentMortgage;
    const availableCredit = Math.max(0, maxBorrowing);

    const exceedsMax = helocAmount > maxBorrowing;

    // Monthly payment during draw: interest-only
    const monthlyDrawPayment = (helocAmount * (helocRate / 100)) / 12;

    // Monthly payment during repayment: amortized over repayment period
    const repaymentMonths = repaymentYears * 12;
    const monthlyRepayment = pmt(helocRate / 100 / 12, repaymentMonths, helocAmount);

    // Total interest paid over life of HELOC
    const drawInterest = monthlyDrawPayment * drawYears * 12;
    const repaymentPrincipal = monthlyRepayment * repaymentMonths - helocAmount;
    const totalInterest = drawInterest + Math.max(0, repaymentPrincipal);

    // Cash-out refinance comparison (estimate: new combined rate ~0.5% higher than current HELOC rate as a proxy)
    const cashOutRate = helocRate - 0.5; // rough estimate
    const cashOutAmount = Math.max(0, maxBorrowing);
    const cashOutMonthly =
      cashOutRate > 0
        ? pmt(cashOutRate / 100 / 12, repaymentYears * 12, cashOutAmount)
        : 0;

    return {
      maxBorrowing,
      availableCredit,
      exceedsMax,
      monthlyDrawPayment,
      monthlyRepayment,
      totalInterest,
      cashOutAmount,
      cashOutRate,
      cashOutMonthly,
    };
  }, [homeValue, currentMortgage, helocAmount, helocRate, drawYears, repaymentYears]);

  const shareUrl = buildShareUrl("/tools/heloc-calculator", {
    homeValue,
    currentMortgage,
    helocAmount,
    helocRate,
    drawYears,
    repaymentYears,
  });

  const handleCopyShare = useCallback(async () => {
    const text = `HELOC: ${formatCurrency(helocAmount)} at ${helocRate}% | Qualify up to ${formatCurrency(results.availableCredit)} | Draw: ${formatCurrency(results.monthlyDrawPayment)}/mo (via GrindStack)`;
    await copyToClipboard(text);
  }, [results, helocAmount, helocRate]);

  const {
    maxBorrowing,
    availableCredit,
    exceedsMax,
    monthlyDrawPayment,
    monthlyRepayment,
    totalInterest,
    cashOutAmount,
    cashOutRate,
    cashOutMonthly,
  } = results;

  // ── Render ──────────────────────────────────────────────────────────────────
  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-info)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-info)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-info)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Credit</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">HELOC Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate your home equity line of credit payments</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <Card className="space-y-6">
      <div className="flex flex-col gap-4">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium">
          Property &amp; Existing Debt
        </p>

        <InputField
          label="Home value"
          prefix="$"
          value={homeValue.toString()}
          onChange={(v) => {
            const raw = v.replace(/[^0-9.]/g, "");
            setHomeValue(Number(raw) || 0);
          }}
          helper="Current estimated value of your home"
        />

        <InputField
          label="Current mortgage balance"
          prefix="$"
          value={currentMortgage.toString()}
          onChange={(v) => {
            const raw = v.replace(/[^0-9.]/g, "");
            setCurrentMortgage(Number(raw) || 0);
          }}
          helper="Remaining balance on your current mortgage"
        />
      </div>

      <div className="border-t border-[var(--color-primary)]/10" />

      <div className="flex flex-col gap-4">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium">
          HELOC Details
        </p>

        <InputField
          label="HELOC amount requested"
          prefix="$"
          value={helocAmount.toString()}
          onChange={(v) => {
            const raw = v.replace(/[^0-9.]/g, "");
            setHelocAmount(Number(raw) || 0);
          }}
          helper="How much credit you're looking to access"
        />

        <SliderInput
          label="HELOC interest rate"
          value={helocRate}
          onChange={setHelocRate}
          min={0}
          max={15}
          step={0.25}
          formatValue={(v) => `${v.toFixed(2).replace(/\.?0+$/, "")}%`}
        />

        <SliderInput
          label="Draw period"
          value={drawYears}
          onChange={setDrawYears}
          min={1}
          max={20}
          step={1}
          formatValue={(v) => `${v} yr${v !== 1 ? "s" : ""}`}
          helper="Years you're able to draw (interest-only payments)"
        />

        <SliderInput
          label="Repayment period"
          value={repaymentYears}
          onChange={setRepaymentYears}
          min={1}
          max={30}
          step={1}
          formatValue={(v) => `${v} yrs`}
          helper="Years to repay (amortized payments)"
        />
      </div>
    </Card>
  );

  const right = (
    <>
      {/* Capacity warning */}
      {exceedsMax && (
        <div className="rounded-card border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/5 p-5">
          <p className="text-xs uppercase tracking-wider text-[var(--color-warning)] font-medium mb-2">
            Lender May Limit Approval
          </p>
          <p className="font-serif text-xl text-[var(--color-text-primary)] leading-tight mb-1">
            Requested {formatCurrency(helocAmount)}
          </p>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Max borrowing at 85% CLTV:{" "}
            <span className="font-semibold text-[var(--color-text-primary)]">
              {formatCurrency(maxBorrowing)}
            </span>
            . A lender may only approve up to this amount.
          </p>
        </div>
      )}

      {/* Available credit */}
      <ResultCard
        label="Max Borrowing Capacity"
        value={formatCurrency(maxBorrowing)}
        sublabel="Based on 85% CLTV (most lender maximum)"
        variant="primary"
      />

      {/* Draw period payment */}
      <ResultCard
        label="Draw Period Payment"
        value={formatCurrency(monthlyDrawPayment) + "/month"}
        sublabel={`Interest-only during ${drawYears}-year draw period`}
        variant="primary"
      />

      {/* Repayment period payment */}
      <ResultCard
        label="Repayment Period Payment"
        value={formatCurrency(monthlyRepayment) + "/month"}
        sublabel={`Amortized over ${repaymentYears} years`}
        variant="accent"
      />

      {/* Total interest */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] mb-2">
          Total Interest Cost
        </p>
        <p className="font-serif text-3xl text-[var(--color-error)] leading-tight mb-2 animate-count-up">
          {formatCurrency(totalInterest)}
        </p>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Total interest paid over the full life of the HELOC
        </p>
      </div>

      {/* vs Cash-out refinance */}
      {cashOutAmount > 0 && (
        <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-5">
          <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium mb-3">
            vs Cash-Out Refinance
          </p>
          <div className="flex flex-col gap-2">
            {[
              {
                label: "Cash-out refinance could give you",
                value: formatCurrency(cashOutAmount),
                note: `at ~${cashOutRate.toFixed(1)}% estimated rate`,
              },
              {
                label: "Cash-out monthly payment",
                value: formatCurrency(cashOutMonthly) + "/month",
                note: "amortized over repayment period",
              },
              {
                label: "HELOC draw payment",
                value: formatCurrency(monthlyDrawPayment) + "/month",
                note: "interest-only during draw period",
              },
            ].map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-sm text-[var(--color-text-secondary)]">{row.label}</span>
                  <span className="text-xs text-[var(--color-text-secondary)]/70">{row.note}</span>
                </div>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums ml-auto">
                  {row.value}
                </span>
              </div>
            ))}
            <div className="border-t border-[var(--color-accent)]/20 pt-2 mt-1">
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                Cash-out refinance locks in a fixed rate for the full repayment period, while a HELOC
                offers flexibility with a variable rate that may change over time.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );

  const resultsSummary = `HELOC: ${formatCurrency(helocAmount)} at ${helocRate}% | Max Borrowing: ${formatCurrency(maxBorrowing)} | Draw: ${formatCurrency(monthlyDrawPayment)}/mo, Repayment: ${formatCurrency(monthlyRepayment)}/mo | Total Interest: ${formatCurrency(totalInterest)}`;

  return (
    <>
      <CalculatorActions calculatorName="HELOC Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
