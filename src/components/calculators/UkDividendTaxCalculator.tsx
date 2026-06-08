"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { DIVIDEND_RATES, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { TaxBreakdownChart, TaxBreakdownData } from "@/components/ui/TaxBreakdownChart";
import { CalculatorActions } from "@/components/CalculatorActions";

type TaxBand = "basic" | "higher" | "additional";

export function UkDividendTaxCalculator() {
  const [dividendAmount, setDividendAmount] = useState(20000);
  const [incomeTaxBand, setIncomeTaxBand] = useState<TaxBand>("basic");
  const [showPrintView, setShowPrintView] = useState(false);

  const allowance = DIVIDEND_RATES.allowance;
  const rates: Record<TaxBand, number> = {
    basic: DIVIDEND_RATES.basicRate,
    higher: DIVIDEND_RATES.higherRate,
    additional: DIVIDEND_RATES.additionalRate,
  };
  const rateLabels: Record<TaxBand, string> = {
    basic: `Basic ${(DIVIDEND_RATES.basicRate * 100).toFixed(2)}%`,
    higher: `Higher ${(DIVIDEND_RATES.higherRate * 100).toFixed(2)}%`,
    additional: `Additional ${(DIVIDEND_RATES.additionalRate * 100).toFixed(2)}%`,
  };

  const afterAllowance = Math.max(0, dividendAmount - allowance);
  const basicRateBand = UK_INCOME_TAX_BANDS.basicRate.threshold;
  const higherRateBand = UK_INCOME_TAX_BANDS.higherRate.threshold;
  const basicRatePortion = Math.min(afterAllowance, basicRateBand);
  const higherRatePortion = Math.max(0, Math.min(afterAllowance - basicRateBand, higherRateBand - basicRateBand));
  const additionalRatePortion = Math.max(0, afterAllowance - higherRateBand);
  // Dividend tax: each portion taxed at respective dividend rate
  const clientTax = basicRatePortion * rates.basic + higherRatePortion * rates.higher + additionalRatePortion * rates.additional;
  const clientNet = dividendAmount - clientTax;
  const clientEffectiveRate = dividendAmount > 0 && Number.isFinite(clientTax / dividendAmount) ? clientTax / dividendAmount : 0;

  // Client-side computed values
  const tax = clientTax;
  const net = clientNet;
  const effectiveRate = clientEffectiveRate;
  const afterAllowanceVal = afterAllowance;
  const basicRatePortionVal = basicRatePortion;
  const higherRatePortionVal = higherRatePortion;
  const additionalRatePortionVal = additionalRatePortion;

  const allowanceUsed = Math.min(dividendAmount, allowance);
  const taxablePortion = Math.max(0, dividendAmount - allowance);

  const chartData: TaxBreakdownData = {
    incomeTax: tax,
    nationalInsurance: 0,
    studentLoan: 0,
    pension: 0,
    netAnnual: net,
  };

  const resultsSummary = `Dividend income: ${formatGBP(dividendAmount)}, Tax band: ${incomeTaxBand}, Tax: ${formatGBP(Math.round(tax))}, Net dividend: ${formatGBP(Math.round(net))}, Effective rate: ${(effectiveRate * 100).toFixed(2)}%`;

  const handlePrint = () => {
    setShowPrintView(true);
    setTimeout(() => window.print(), 100);
    setTimeout(() => setShowPrintView(false), 500);
  };

  if (showPrintView) {
    return (
      <div className="print-view p-8">
        <h1 className="text-xl font-bold mb-4">Dividend Tax Calculator Results</h1>
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">Date: {new Date().toLocaleDateString('en-GB')}</p>
        <div className="border-t border-b border-[var(--color-border)] py-4 mb-4">
          <p><strong>Gross Dividend:</strong> {formatGBP(dividendAmount)}</p>
          <p><strong>Income Tax Band:</strong> {incomeTaxBand}</p>
          <p><strong>Dividend Allowance:</strong> {formatGBP(allowance)}</p>
          <p><strong>Taxable Amount:</strong> {formatGBP(Math.round(afterAllowance))}</p>
          <p><strong>Tax Rate:</strong> {rateLabels[incomeTaxBand]}</p>
          <p><strong>Tax Owed:</strong> {formatGBP(Math.round(tax))}</p>
          <p><strong>Net Dividend:</strong> {formatGBP(Math.round(net))}</p>
          <p><strong>Effective Rate:</strong> {(effectiveRate * 100).toFixed(2)}%</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <CalculatorActions calculatorName="Dividend Tax" resultsSummary={resultsSummary} />
    <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
          <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <circle cx="12" cy="12" r="10" />
                <path d="M16 8h-6a2 2 0 100 4h4a2 2 0 110 4H8" />
                <path d="M12 6v2m0 8v2" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Investment Income</p>
              <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Dividend Tax Calculator</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate tax on dividend income above the £{DIVIDEND_RATES.allowance.toLocaleString()} allowance</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Total dividend income (gross)"
            prefix="£"
            value={dividendAmount.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setDividendAmount(validateCurrency(Number(raw) || 0));
            }}
          />
          <SelectField
            label="Your income tax band"
            value={incomeTaxBand}
            onChange={(e) => setIncomeTaxBand(e.target.value as TaxBand)}
            options={[
              { value: "basic", label: `Basic rate — dividend at ${(DIVIDEND_RATES.basicRate * 100).toFixed(2)}%` },
              { value: "higher", label: `Higher rate — dividend at ${(DIVIDEND_RATES.higherRate * 100).toFixed(2)}%` },
              { value: "additional", label: `Additional rate — dividend at ${(DIVIDEND_RATES.additionalRate * 100).toFixed(2)}%` },
            ]}
          />
          <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4 hover:bg-[var(--color-warning)]/20 hover:border-[var(--color-warning)]/40 hover:shadow-md transition-all duration-300">
            <div className="flex items-start gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)] mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
              <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                <strong>2026-27 rates:</strong> £{DIVIDEND_RATES.allowance.toLocaleString()} dividend allowance. Basic rate: {(DIVIDEND_RATES.basicRate * 100).toFixed(2)}%. Higher rate: {(DIVIDEND_RATES.higherRate * 100).toFixed(2)}%. Additional rate: {(DIVIDEND_RATES.additionalRate * 100).toFixed(2)}%. These are the dividend ordinary rates (the 1.25% Health and Social Care Levy was abolished from January 2024).
              </p>
            </div>
          </div>
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-4 hover:shadow-lg hover:border-[var(--color-primary)]/40 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Dividend Tax Band Breakdown</p>
              </div>
              <button type="button"
                onClick={handlePrint}
                className="text-xs text-[var(--color-text-primary)]/60 hover:text-[var(--color-text-primary)] transition-all duration-200"
              >
                Print
              </button>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-xs text-[var(--color-text-secondary)] w-36">Tax Free Allowance</span>
                <div className="flex-1 bg-[var(--color-border)] rounded-full h-7 overflow-hidden shadow-inner">
                  <div
                    className="bg-gradient-to-r from-[var(--color-success)] to-[var(--color-success)] h-full flex items-center justify-end pr-2.5 rounded-full transition-all duration-500 ease-out shadow-sm"
                    style={{ width: `${Math.min(100, (allowanceUsed / dividendAmount) * 100)}%` }}
                  >
                    {allowanceUsed > 0 && (
                      <span className="text-xs text-white font-semibold text-right drop-shadow-sm">
                        {formatGBP(Math.round(allowanceUsed))}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[var(--color-text-secondary)] w-36">Taxable Dividend</span>
                <div className="flex-1 bg-[var(--color-border)] rounded-full h-7 overflow-hidden shadow-inner">
                  <div
                    className={`h-full flex items-center justify-end pr-2.5 rounded-full transition-all duration-500 ease-out shadow-sm ${incomeTaxBand === "basic" ? "bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary)]" : incomeTaxBand === "higher" ? "bg-gradient-to-r from-[var(--color-purple)] to-[var(--color-purple)]" : "bg-gradient-to-r from-[var(--color-error)] to-[var(--color-error)]"}`}
                    style={{ width: `${Math.min(100, (taxablePortion / dividendAmount) * 100)}%` }}
                  >
                    {taxablePortion > 0 && (
                      <span className="text-xs text-white font-semibold text-right drop-shadow-sm">
                        {formatGBP(Math.round(taxablePortion))}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex gap-5 pt-2 border-t border-[var(--color-primary)]/10">
              <div className="flex items-center gap-2 group cursor-default">
                <div className="w-3 h-3 rounded-full bg-gradient-to-br from-[var(--color-success)] to-[var(--color-success)] shadow-sm group-hover:scale-125 group-hover:shadow-md transition-all duration-200"></div>
                <span className="text-xs text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] transition-colors duration-200">Tax Free ({formatGBP(allowance)})</span>
              </div>
              <div className="flex items-center gap-2 group cursor-default">
                <div className={`w-3 h-3 rounded-full shadow-sm group-hover:scale-125 group-hover:shadow-md transition-all duration-200 ${incomeTaxBand === "basic" ? "bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]" : incomeTaxBand === "higher" ? "bg-gradient-to-br from-[var(--color-purple)] to-[var(--color-purple)]" : "bg-gradient-to-br from-[var(--color-error)] to-[var(--color-error)]"}`}></div>
                <span className="text-xs text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] transition-colors duration-200">Taxed at {rateLabels[incomeTaxBand]}</span>
              </div>
            </div>
          </div>
        </>
      }
      right={
        <>
          <ResultCard
            label="Net Dividend"
            value={tax > 0 ? formatGBP2(net) : formatGBP2(dividendAmount)}
            sublabel={tax > 0 ? `Tax: ${formatGBP2(tax)} at ${rateLabels[incomeTaxBand]}` : `No tax on first £${DIVIDEND_RATES.allowance.toLocaleString()}`}
            variant={tax > 0 ? "primary" : "accent"}
          />
          {tax > 0 && (
            <TaxBreakdownChart data={chartData} grossAnnual={dividendAmount} />
          )}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/40 transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M9 7h6M9 11h6M9 15h4" />
                <rect x="3" y="3" width="18" height="18" rx="2" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Breakdown</p>
            </div>
            {[
              { label: "Gross dividend", value: formatGBP(dividendAmount), color: "text-[var(--color-text-primary)]" },
              { label: "Dividend allowance", value: `-${formatGBP(allowance)}`, color: "text-[var(--color-success)]" },
              { label: "Taxable amount", value: formatGBP(Math.round(afterAllowanceVal)), color: "text-[var(--color-text-primary)]" },
              { label: `Dividend tax (${rateLabels[incomeTaxBand]})`, value: `-${formatGBP(Math.round(tax))}`, color: "text-[var(--color-error)]" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/10 p-2 -mx-2 rounded-lg transition-all duration-200">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${color}`}>{value}</span>
              </div>
            ))}
            <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Net dividend</span>
              <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">{formatGBP(Math.round(net))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/10 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-[var(--color-text-secondary)]">Effective rate</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{(effectiveRate * 100).toFixed(2)}%</span>
            </div>
          </div>
        </>
      }
    />
    </>
  );
}
