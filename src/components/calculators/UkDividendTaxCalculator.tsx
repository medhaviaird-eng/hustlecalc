"use client";

import { useState, useEffect, useRef } from "react";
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
  const [isLoading, setIsLoading] = useState(false);

  // API result for dividend tax
  const [apiResult, setApiResult] = useState<{
    tax: number; net: number; effectiveRate: number;
    allowance: number; afterAllowance: number;
    basicRatePortion: number; higherRatePortion: number;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const allowance = DIVIDEND_RATES.allowance;
  const rates: Record<TaxBand, number> = {
    basic: DIVIDEND_RATES.basicRate,
    higher: DIVIDEND_RATES.higherRate,
    additional: DIVIDEND_RATES.additionalRate,
  };
  const rateLabels: Record<TaxBand, string> = {
    basic: "Basic 8%",
    higher: "Higher 33%",
    additional: "Additional 39%",
  };

  const rate = rates[incomeTaxBand] ?? DIVIDEND_RATES.basicRate;
  const afterAllowance = Math.max(0, dividendAmount - allowance);
  const basicRateBand = UK_INCOME_TAX_BANDS.basicRate.threshold;
  const basicRatePortion = Math.min(afterAllowance, basicRateBand);
  const higherRatePortion = Math.max(0, afterAllowance - basicRateBand);
  const clientTax = basicRatePortion * rates.basic + higherRatePortion * rate;
  const clientNet = dividendAmount - clientTax;
  const clientEffectiveRate = dividendAmount > 0 && Number.isFinite(clientTax / dividendAmount) ? clientTax / dividendAmount : 0;

  // Use API result when available, fall back to client computation
  const tax = apiResult?.tax ?? clientTax;
  const net = apiResult?.net ?? clientNet;
  const effectiveRate = apiResult?.effectiveRate ?? clientEffectiveRate;
  const afterAllowanceVal = apiResult?.afterAllowance ?? afterAllowance;
  const basicRatePortionVal = apiResult?.basicRatePortion ?? basicRatePortion;
  const higherRatePortionVal = apiResult?.higherRatePortion ?? higherRatePortion;

  const allowanceUsed = Math.min(dividendAmount, allowance);
  const taxablePortion = Math.max(0, dividendAmount - allowance);

  const chartData: TaxBreakdownData = {
    incomeTax: tax,
    nationalInsurance: 0,
    studentLoan: 0,
    pension: 0,
    netAnnual: net,
  };

  // API call for server-side computation and rate limiting
  useEffect(() => {
    if (dividendAmount === 0) { setApiResult(null); return; }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/dividend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dividendAmount, incomeTaxBand }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (!controller.signal.aborted) setApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; }).finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [dividendAmount, incomeTaxBand]);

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
        <p className="text-sm text-secondary mb-6">Date: {new Date().toLocaleDateString('en-GB')}</p>
        <div className="border-t border-b border-border py-4 mb-4">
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
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-amber-500/10 border border-primary/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-amber-500/30 rounded-full" />
          <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center shadow-lg shadow-primary/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <circle cx="12" cy="12" r="10" />
                <path d="M16 8h-6a2 2 0 100 4h4a2 2 0 110 4H8" />
                <path d="M12 6v2m0 8v2" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-secondary mb-1">Investment Income</p>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl text-primary mb-1">Dividend Tax Calculator</h2>
                {isLoading && (
                  <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                    syncing
                  </span>
                )}
              </div>
              <p className="text-sm text-secondary leading-relaxed">Calculate tax on dividend income above the £500 allowance</p>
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
              { value: "basic", label: "Basic rate (20%)" },
              { value: "higher", label: "Higher rate (40%)" },
              { value: "additional", label: "Additional rate (45%)" },
            ]}
          />
          <div className="bg-amber-50/80 border border-amber-200/60 rounded-card p-4 hover:bg-amber-100 hover:border-amber-400 hover:shadow-md transition-all duration-300">
            <div className="flex items-start gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
              <p className="text-xs text-amber-900 leading-relaxed">
                <strong>2024-25 rates:</strong> £500 dividend allowance. Basic rate: 8%. Higher rate: 33%. Additional rate: 39%. These are the dividend ordinary rates (the 1.25% Health and Social Care Levy was abolished from January 2024).
              </p>
            </div>
          </div>
          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-4 hover:shadow-lg hover:border-primary/40 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Dividend Tax Band Breakdown</p>
              </div>
              <button
                onClick={handlePrint}
                className="text-xs text-primary/60 hover:text-primary transition-all duration-200"
              >
                Print
              </button>
            </div>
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
        </>
      }
      right={
        <>
          <ResultCard
            label="Net Dividend"
            value={tax > 0 ? formatGBP2(net) : formatGBP2(dividendAmount)}
            sublabel={tax > 0 ? `Tax: ${formatGBP2(tax)} at ${rateLabels[incomeTaxBand]}` : "No tax on first £500"}
            variant={tax > 0 ? "primary" : "accent"}
          />
          {tax > 0 && (
            <TaxBreakdownChart data={chartData} grossAnnual={dividendAmount} />
          )}
          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/40 transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M9 7h6M9 11h6M9 15h4" />
                <rect x="3" y="3" width="18" height="18" rx="2" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Breakdown</p>
            </div>
            {[
              { label: "Gross dividend", value: formatGBP(dividendAmount), color: "text-primary" },
              { label: "Dividend allowance", value: `-${formatGBP(allowance)}`, color: "text-green-700" },
              { label: "Taxable amount", value: formatGBP(Math.round(afterAllowanceVal)), color: "text-primary" },
              { label: `Dividend tax (${rateLabels[incomeTaxBand]})`, value: `-${formatGBP(Math.round(tax))}`, color: "text-red-600" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/10 p-2 -mx-2 rounded-lg transition-all duration-200">
                <span className="text-sm text-secondary">{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${color}`}>{value}</span>
              </div>
            ))}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net dividend</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(net))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/10 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Effective rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{(effectiveRate * 100).toFixed(2)}%</span>
            </div>
          </div>
        </>
      }
    />
    </>
  );
}
