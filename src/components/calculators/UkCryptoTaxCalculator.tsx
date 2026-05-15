"use client";

import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { TaxBreakdownChart, TaxBreakdownData } from "@/components/ui/TaxBreakdownChart";
import { CalculatorActions } from "@/components/CalculatorActions";

interface TimelineEvent {
  month: string;
  proceeds: number;
  costBasis: number;
  gain: number;
  taxable: number;
  cgt: number;
}

export function UkCryptoTaxCalculator({ calculatorSlug }: { calculatorSlug?: string }) {
  const [disposalProceeds, setDisposalProceeds] = useState(10000);
  const [costBasis, setCostBasis] = useState(4000);
  const [annualGainUsed, setAnnualGainUsed] = useState(0);
  const [incomeTaxBand, setIncomeTaxBand] = useState<string>("higher");
  const [showTimeline, setShowTimeline] = useState(false);
  const [disposalsPerYear, setDisposalsPerYear] = useState(4);

  // API result state
  const [apiResult, setApiResult] = useState<{
    grossGain: number; remainingExemption: number; taxableGain: number;
    cgt: number; netAfterTax: number; cgtRate: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const annualExemption = CGT_RATES.annualExemption;
  const cgtRates: Record<string, number> = {
    basic: CGT_RATES.basicRate,
    higher: CGT_RATES.higherRate,
  };
  const rate = cgtRates[incomeTaxBand] ?? CGT_RATES.higherRate;

  const handleProceedsChange = useCallback((v: string) => {
    const raw = v.replace(/[^0-9]/g, "");
    setDisposalProceeds(validateCurrency(Number(raw) || 0));
  }, []);

  const handleCostBasisChange = useCallback((v: string) => {
    const raw = v.replace(/[^0-9]/g, "");
    setCostBasis(validateCurrency(Number(raw) || 0));
  }, []);

  const handleOtherGainsChange = useCallback((v: string) => {
    const raw = v.replace(/[^0-9]/g, "");
    setAnnualGainUsed(Math.min(annualExemption, validateCurrency(Number(raw) || 0)));
  }, [annualExemption]);

  // API call for server-side computation and rate limiting
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/crypto-cgt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ disposalProceeds, costBasis, annualGainUsed, incomeTaxBand }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (!controller.signal.aborted) setApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [disposalProceeds, costBasis, annualGainUsed, incomeTaxBand]);

  const grossGain = Math.max(0, disposalProceeds - costBasis);
  const remainingExemption = Math.max(0, annualExemption - annualGainUsed);
  const taxableGain = Math.max(0, grossGain - remainingExemption);
  const cgt = taxableGain * rate;
  const netAfterTax = disposalProceeds - costBasis - cgt;

  // Use API result when available, fall back to client computation
  const displayGrossGain = apiResult?.grossGain ?? grossGain;
  const displayTaxableGain = apiResult?.taxableGain ?? taxableGain;
  const displayCgt = apiResult?.cgt ?? cgt;
  const displayNetAfterTax = apiResult?.netAfterTax ?? netAfterTax;
  const displayCgtRate = apiResult?.cgtRate ?? rate;

  const cryptoChartData: TaxBreakdownData = {
    incomeTax: displayCgt,
    nationalInsurance: 0,
    studentLoan: 0,
    pension: 0,
    netAnnual: displayNetAfterTax,
  };

  const generateTimeline = (): TimelineEvent[] => {
    const months = ['Jan', 'Apr', 'Jul', 'Oct'];
    const events: TimelineEvent[] = [];
    let runningGainUsed = annualGainUsed;

    for (let i = 0; i < disposalsPerYear; i++) {
      const month = months[i % 4];
      const proportion = 1 / disposalsPerYear;
      const proceeds = disposalProceeds * proportion;
      const cb = costBasis * proportion;
      const gain = Math.max(0, proceeds - cb);
      const remaining = Math.max(0, annualExemption - runningGainUsed);
      const taxable = Math.max(0, gain - remaining);
      const cgtAmount = taxable * rate;

      events.push({ month, proceeds, costBasis: cb, gain, taxable, cgt: cgtAmount });
      runningGainUsed += Math.min(gain, remaining);
    }

    return events;
  };

  const timeline = generateTimeline();
  const totalCGT = timeline.reduce((sum, e) => sum + e.cgt, 0);
  const totalGain = timeline.reduce((sum, e) => sum + e.gain, 0);
  const totalTaxable = timeline.reduce((sum, e) => sum + e.taxable, 0);

  const resultsSummary = `Proceeds: ${formatGBP(disposalProceeds)} | Cost basis: ${formatGBP(costBasis)} | Gross gain: ${formatGBP(displayGrossGain)} | CGT: ${formatGBP(Math.round(displayCgt))}`;

  return (
    <>
      <CalculatorActions calculatorName="Crypto Tax" resultsSummary={resultsSummary} />
      <CalculatorShell
        calculatorSlug={calculatorSlug}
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
                <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
                <path d="M12 17h.01" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-secondary mb-1">Crypto Assets</p>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl text-primary">Crypto Tax Calculator</h2>
                {isLoading && (
                  <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                    syncing
                  </span>
                )}
              </div>
              <p className="text-sm text-secondary leading-relaxed">Estimate your UK capital gains tax on cryptocurrency</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Total disposal proceeds"
            prefix="£"
            value={disposalProceeds > 0 ? disposalProceeds.toString() : ""}
            onChange={handleProceedsChange}
            helper="What you received when you sold/exchanged crypto"
          />

          <InputField
            label="Cost basis (what you paid)"
            prefix="£"
            value={costBasis > 0 ? costBasis.toString() : ""}
            onChange={handleCostBasisChange}
            helper="Use FIFO or average cost basis method"
          />

          <SelectField
            label="Income tax band (sets CGT rate)"
            value={incomeTaxBand}
            onChange={(e) => setIncomeTaxBand(e.target.value)}
            options={[
              { value: "basic", label: "Basic rate (20% CGT)" },
              { value: "higher", label: "Higher rate (24% CGT)" },
            ]}
          />

          <InputField
            label="Other CGT gains already this year"
            prefix="£"
            value={annualGainUsed > 0 ? annualGainUsed.toString() : ""}
            onChange={handleOtherGainsChange}
            helper={`Annual exemption: £${annualExemption.toLocaleString()}. ${remainingExemption > 0 ? `${formatGBP(remainingExemption)} remaining.` : "Fully used."}`}
          />

          <div className="bg-amber-50 border border-amber-300 rounded-card p-4 hover:bg-amber-100/50 transition-colors">
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              <p className="text-xs text-amber-900 leading-relaxed">
                <strong>Cost basis note:</strong> Using FIFO (First In, First Out) vs Average Cost can significantly affect your gain. Consider speaking to a crypto-specialist accountant.
              </p>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 hover:bg-primary/5 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Capital Gains Timeline</p>
              </div>
              <button
                onClick={() => setShowTimeline(!showTimeline)}
                className={`text-xs px-3 py-1 rounded-full border transition-all ${showTimeline ? 'bg-primary/10 text-primary border-primary/30' : 'bg-surface text-primary border-primary/20 hover:border-primary hover:bg-primary/5'}`}
              >
                {showTimeline ? 'Hide' : 'Show'}
              </button>
            </div>

            {showTimeline && (
              <>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-secondary">Disposals per year:</span>
                  <div className="flex gap-1">
                    {[1, 2, 4].map(n => (
                      <button
                        key={n}
                        onClick={() => setDisposalsPerYear(n)}
                        className={`px-3 py-1 text-xs rounded-full border transition-all ${disposalsPerYear === n ? 'bg-primary text-white border-primary' : 'bg-surface text-primary border-primary/20 hover:border-primary hover:bg-primary/5'}`}
                      >
                        {n}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary via-primary/50 to-primary/20"></div>
                  <div className="space-y-3 pl-6">
                    {timeline.map((event, i) => (
                      <div key={i} className="relative group">
                        <div className={`absolute left-[-22px] top-1.5 w-3.5 h-3.5 rounded-full border-2 ${event.gain > 0 ? 'bg-success border-success' : 'bg-gray-200 border-gray-300'} group-hover:scale-125 transition-transform`}></div>
                        <div className="bg-gradient-to-r from-primary/5 to-transparent rounded-lg p-3 text-xs border border-primary/10 group-hover:border-primary/20 transition-colors">
                          <div className="flex justify-between items-center">
                            <span className="font-semibold text-primary">{event.month}</span>
                            <span className={`px-2 py-0.5 rounded-full text-xs ${event.gain > 0 ? 'bg-success/10 text-success' : 'bg-gray-100 text-gray-500'}`}>
                              {event.gain > 0 ? `+${formatGBP(Math.round(event.gain))}` : `-${formatGBP(Math.round(Math.abs(event.gain)))}`}
                            </span>
                          </div>
                          <div className="flex justify-between text-secondary mt-1.5">
                            <span>Proceeds: <span className="text-primary font-medium">{formatGBP(Math.round(event.proceeds))}</span></span>
                            <span>CGT: <span className="text-error font-medium">{formatGBP(Math.round(event.cgt))}</span></span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-primary/10 pt-3 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-secondary">Total gains:</span>
                    <span className="font-medium text-green-600">{formatGBP(Math.round(totalGain))}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-secondary">Total taxable:</span>
                    <span className="font-medium">{formatGBP(Math.round(totalTaxable))}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-secondary">Total CGT:</span>
                    <span className="font-medium text-red-600">{formatGBP(Math.round(totalCGT))}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Estimated CGT"
              value={formatGBP(Math.round(displayCgt))}
              sublabel={displayGrossGain < 0 ? "Loss - no CGT payable" : `${(displayCgtRate * 100).toFixed(0)}% rate on ${formatGBP(Math.round(displayTaxableGain))} taxable`}
              variant={displayGrossGain < 0 ? "accent" : "primary"}
            />
          </div>

          {displayGrossGain > 0 && displayCgt > 0 && (
            <TaxBreakdownChart data={cryptoChartData} grossAnnual={disposalProceeds} />
          )}

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:bg-primary/5 transition-colors">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Gain Calculation</p>
            </div>
            {[
              { label: "Disposal proceeds", value: formatGBP(disposalProceeds) },
              { label: "Cost basis", value: `-${formatGBP(costBasis)}`, color: "text-primary" },
              { label: grossGain < 0 ? "Loss" : "Gross gain", value: grossGain < 0 ? `-${formatGBP(Math.abs(grossGain))}` : formatGBP(grossGain), color: grossGain < 0 ? "text-red-600" : "text-primary" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${color || ""}`}>{value}</span>
              </div>
            ))}
            {grossGain >= 0 && (
              <>
                {[
                  { label: "Annual exemption used", value: `-${formatGBP(Math.min(displayGrossGain, apiResult?.remainingExemption ?? remainingExemption))}`, color: "text-green-700" },
                  { label: "Taxable gain", value: formatGBP(Math.round(displayTaxableGain)), bold: true },
                  { label: `CGT at ${(displayCgtRate * 100).toFixed(0)}%`, value: formatGBP(Math.round(displayCgt)), color: "text-red-600", bold: true },
                ].map(({ label, value, color, bold }) => (
                  <div key={label} className={`flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors ${bold ? "border-t border-primary/10 pt-3" : ""}`}>
                    <span className="text-sm text-secondary">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${color || ""} ${bold ? "font-bold" : ""}`}>{value}</span>
                  </div>
                ))}
              </>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net after tax</span>
              <span className={`text-sm font-bold tabular-nums ${displayGrossGain < 0 ? 'text-red-600' : 'text-green-700'}`}>
                {displayGrossGain < 0 ? `-${formatGBP(Math.abs(disposalProceeds - costBasis))}` : formatGBP(Math.round(displayNetAfterTax))}
              </span>
            </div>
          </div>
        </>
      }
    />
    </>
  );
}
