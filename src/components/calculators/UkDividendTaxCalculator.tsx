"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { DIVIDEND_RATES, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";

export function UkDividendTaxCalculator() {
  const [dividendAmount, setDividendAmount] = useState(20000);
  const [incomeTaxBand, setIncomeTaxBand] = useState<string>("basic");
  const [showPrintView, setShowPrintView] = useState(false);

  const allowance = DIVIDEND_RATES.allowance;
  const rates: Record<string, number> = {
    basic: DIVIDEND_RATES.basicRate,
    higher: DIVIDEND_RATES.higherRate,
    additional: DIVIDEND_RATES.additionalRate,
  };
  const rateLabels: Record<string, string> = {
    basic: "Basic 8%",
    higher: "Higher 33%",
    additional: "Additional 39%",
  };
  const taxBandColors: Record<string, string> = { basic: "bg-blue-500", higher: "bg-purple-500", additional: "bg-red-500" };

  const rate = rates[incomeTaxBand] ?? DIVIDEND_RATES.basicRate;
  // Dividend allowance of £500 is applied to the TOTAL dividend, then the remainder
  // is taxed at the rate matching the user's income tax band.
  // The basic/higher rate band thresholds match the income tax basic/higher threshold.
  const afterAllowance = Math.max(0, dividendAmount - allowance);
  const basicRateBand = UK_INCOME_TAX_BANDS.basicRate.threshold;
  const basicRatePortion = Math.min(afterAllowance, basicRateBand);
  const higherRatePortion = Math.max(0, afterAllowance - basicRateBand);
  const tax = basicRatePortion * rates.basic + higherRatePortion * rate;
  const net = dividendAmount - tax;
  const effectiveRate = dividendAmount > 0 && Number.isFinite(tax / dividendAmount) ? tax / dividendAmount : 0;

  // Visual band breakdown
  const allowanceUsed = Math.min(dividendAmount, allowance);
  const taxablePortion = Math.max(0, dividendAmount - allowance);
  const taxFreeTotal = allowanceUsed;
  const taxedTotal = taxablePortion;

  const handlePrint = () => {
    setShowPrintView(true);
    setTimeout(() => window.print(), 100);
    setTimeout(() => setShowPrintView(false), 500);
  };

  if (showPrintView) {
    return (
      <div className="print-view p-8">
        <h1 className="text-xl font-bold mb-4">Dividend Tax Calculator Results</h1>
        <p className="text-sm text-gray-600 mb-6">Date: {new Date().toLocaleDateString('en-GB')}</p>
        <div className="border-t border-b border-gray-300 py-4 mb-4">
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
    <div className="flex flex-col gap-10">
      {/* Enhanced header with gradient accent and decorative elements */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-primary/10 p-6 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-primary/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="absolute top-4 right-4 w-2 h-2 bg-primary/30 rounded-full" />
        <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shadow-sm border border-primary/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <circle cx="12" cy="12" r="10" />
              <path d="M16 8h-6a2 2 0 100 4h4a2 2 0 110 4H8" />
              <path d="M12 6v2m0 8v2" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-0.5">Investment Income</p>
            <h2 className="font-serif text-2xl text-primary">Dividend Tax Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Calculate tax on dividend income above the £500 allowance</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
          <InputField
            label="Total dividend income (gross)"
            prefix="£"
            value={dividendAmount.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setDividendAmount(validateCurrency(Number(raw) || 0));
            }}
          />
          </div>
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <SelectField
            label="Your income tax band"
            value={incomeTaxBand}
            onChange={(e) => setIncomeTaxBand(e.target.value)}
            options={[
              { value: "basic", label: "Basic rate (20%)" },
              { value: "higher", label: "Higher rate (40%)" },
              { value: "additional", label: "Additional rate (45%)" },
            ]}
          />
          </div>
          <div className="bg-amber-50/80 border border-amber-200/60 rounded-card p-4 animate-slide-up hover:bg-amber-100 hover:border-amber-400 hover:shadow-md transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-start gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>2024-25 rates:</strong> £500 dividend allowance. Basic rate: 8%. Higher rate: 33%. Additional rate: 39%. These are the dividend ordinary rates (the 1.25% Health and Social Care Levy was abolished from January 2024).
            </p>
            </div>
          </div>

          {/* Visual Dividend Tax Band Breakdown */}
          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-4 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300 group" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Dividend Tax Band Breakdown</p>
              </div>
              <button
                onClick={handlePrint}
                className="text-xs text-primary/60 hover:text-primary transition-all duration-200 opacity-0 group-hover:opacity-100 hover:scale-105"
              >
                Print
              </button>
            </div>

            {/* Visual bar representation */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-xs text-secondary w-36">Tax Free Allowance</span>
                <div className="flex-1 bg-gray-100 rounded-full h-7 overflow-hidden shadow-inner">
                  <div
                    className="bg-gradient-to-r from-green-400 to-green-500 h-full flex items-center justify-end pr-2.5 rounded-full transition-all duration-500 ease-out shadow-sm"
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
                <span className="text-xs text-secondary w-36">Taxable Dividend</span>
                <div className="flex-1 bg-gray-100 rounded-full h-7 overflow-hidden shadow-inner">
                  <div
                    className={`h-full flex items-center justify-end pr-2.5 rounded-full transition-all duration-500 ease-out shadow-sm ${incomeTaxBand === "basic" ? "bg-gradient-to-r from-blue-400 to-blue-500" : incomeTaxBand === "higher" ? "bg-gradient-to-r from-purple-400 to-purple-500" : "bg-gradient-to-r from-red-400 to-red-500"}`}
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

            {/* Legend */}
            <div className="flex gap-5 pt-2 border-t border-primary/10">
              <div className="flex items-center gap-2 group cursor-default">
                <div className="w-3 h-3 rounded-full bg-gradient-to-br from-green-400 to-green-500 shadow-sm group-hover:scale-125 group-hover:shadow-md transition-all duration-200"></div>
                <span className="text-xs text-secondary group-hover:text-primary transition-colors duration-200">Tax Free ({formatGBP(allowance)})</span>
              </div>
              <div className="flex items-center gap-2 group cursor-default">
                <div className={`w-3 h-3 rounded-full shadow-sm group-hover:scale-125 group-hover:shadow-md transition-all duration-200 ${incomeTaxBand === "basic" ? "bg-gradient-to-br from-blue-400 to-blue-500" : incomeTaxBand === "higher" ? "bg-gradient-to-br from-purple-400 to-purple-500" : "bg-gradient-to-br from-red-400 to-red-500"}`}></div>
                <span className="text-xs text-secondary group-hover:text-primary transition-colors duration-200">Taxed at {rateLabels[incomeTaxBand]}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <ResultCard
            label="Net Dividend"
            value={tax > 0 ? formatGBP2(net) : formatGBP2(dividendAmount)}
            sublabel={tax > 0 ? `Tax: ${formatGBP2(tax)} at ${rateLabels[incomeTaxBand]}` : "No tax on first £500"}
            variant={tax > 0 ? "primary" : "accent"}
          />
          </div>

          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M9 7h6M9 11h6M9 15h4" />
                <rect x="3" y="3" width="18" height="18" rx="2" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Breakdown</p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/10 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Gross dividend</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(dividendAmount)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/10 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Dividend allowance</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">-{formatGBP(allowance)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/10 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Taxable amount</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(afterAllowance))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/10 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Dividend tax ({rateLabels[incomeTaxBand]})</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP(Math.round(tax))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net dividend</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(net))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/10 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Effective rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{(effectiveRate * 100).toFixed(2)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
