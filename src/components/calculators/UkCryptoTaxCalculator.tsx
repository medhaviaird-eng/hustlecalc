"use client";

import { useState, useMemo, useCallback } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { CGT_RATES } from "@/lib/uk-tax-data";

interface TimelineEvent {
  month: string;
  proceeds: number;
  costBasis: number;
  gain: number;
  taxable: number;
  cgt: number;
}

export function UkCryptoTaxCalculator() {
  const [disposalProceeds, setDisposalProceeds] = useState(10000);
  const [costBasis, setCostBasis] = useState(4000);
  const [annualGainUsed, setAnnualGainUsed] = useState(0);
  const [incomeTaxBand, setIncomeTaxBand] = useState<string>("higher");
  const [showTimeline, setShowTimeline] = useState(false);
  const [disposalsPerYear, setDisposalsPerYear] = useState(4);

  const annualExemption = CGT_RATES.annualExemption;
  const cgtRates: Record<string, number> = {
    basic: CGT_RATES.basicRate,
    higher: CGT_RATES.higherRate,
  };
  const rate = cgtRates[incomeTaxBand] ?? CGT_RATES.higherRate;

  // Use validation utility for consistent edge case handling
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
    // Other gains should be capped at annual exemption
    setAnnualGainUsed(Math.min(annualExemption, validateCurrency(Number(raw) || 0)));
  }, [annualExemption]);

  // Memoized main calculation
  const grossGain = Math.max(0, disposalProceeds - costBasis);
  const remainingExemption = Math.max(0, annualExemption - annualGainUsed);
  const taxableGain = Math.max(0, grossGain - remainingExemption);
  const cgt = taxableGain * rate;
  const netAfterTax = disposalProceeds - costBasis - cgt;

  // Generate timeline events for capital gains/losses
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

      events.push({
        month,
        proceeds,
        costBasis: cb,
        gain,
        taxable,
        cgt: cgtAmount,
      });

      runningGainUsed += Math.min(gain, remaining);
    }

    return events;
  };

  const timeline = generateTimeline();
  const totalCGT = timeline.reduce((sum, e) => sum + e.cgt, 0);
  const totalGain = timeline.reduce((sum, e) => sum + e.gain, 0);
  const totalTaxable = timeline.reduce((sum, e) => sum + e.taxable, 0);

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header */}
      <div className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
            <path d="M12 17h.01" />
          </svg>
        </div>
        <div>
          <h2 className="font-serif text-xl text-primary">Crypto Tax Calculator</h2>
          <p className="text-xs text-secondary">Estimate your UK capital gains tax on cryptocurrency</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
          <InputField
            label="Total disposal proceeds"
            prefix="£"
            value={disposalProceeds > 0 ? disposalProceeds.toString() : ""}
            onChange={handleProceedsChange}
            helper="What you received when you sold/exchanged crypto"
          />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <InputField
            label="Cost basis (what you paid)"
            prefix="£"
            value={costBasis > 0 ? costBasis.toString() : ""}
            onChange={handleCostBasisChange}
            helper="Use FIFO or average cost basis method"
          />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
          <SelectField
            label="Income tax band (sets CGT rate)"
            value={incomeTaxBand}
            onChange={(e) => setIncomeTaxBand(e.target.value)}
            options={[
              { value: "basic", label: "Basic rate (20% CGT)" },
              { value: "higher", label: "Higher rate (24% CGT)" },
            ]}
          />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
          <InputField
            label="Other CGT gains already this year"
            prefix="£"
            value={annualGainUsed > 0 ? annualGainUsed.toString() : ""}
            onChange={handleOtherGainsChange}
            helper={`Annual exemption: £${annualExemption.toLocaleString()}. ${remainingExemption > 0 ? `${formatGBP(remainingExemption)} remaining.` : "Fully used."}`}
          />
          </div>

          <div className="bg-amber-50 border border-amber-300 rounded-card p-4 animate-slide-up hover:bg-amber-100/50 transition-colors" style={{ animationDelay: '250ms' }}>
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Cost basis note:</strong> Using FIFO (First In, First Out) vs Average Cost can significantly affect your gain. Consider speaking to a crypto-specialist accountant.
              </p>
            </div>
          </div>

          {/* Capital Gains/Losses Timeline */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '300ms' }}>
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

                {/* Timeline visualization */}
                <div className="relative">
                  <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary via-primary/50 to-primary/20"></div>
                  <div className="space-y-3 pl-6">
                    {timeline.map((event, i) => (
                      <div key={i} className="relative group">
                        <div className={`absolute left-[-22px] top-1.5 w-3.5 h-3.5 rounded-full border-2 ${event.gain > 0 ? 'bg-green-500 border-green-500' : 'bg-gray-200 border-gray-300'} group-hover:scale-125 transition-transform`}></div>
                        <div className="bg-gradient-to-r from-primary/5 to-transparent rounded-lg p-3 text-xs border border-primary/10 group-hover:border-primary/20 transition-colors">
                          <div className="flex justify-between items-center">
                            <span className="font-semibold text-primary">{event.month}</span>
                            <span className={`px-2 py-0.5 rounded-full text-xs ${event.gain > 0 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                              {event.gain > 0 ? `+${formatGBP(Math.round(event.gain))}` : `-${formatGBP(Math.round(Math.abs(event.gain)))}`}
                            </span>
                          </div>
                          <div className="flex justify-between text-secondary mt-1.5">
                            <span>Proceeds: <span className="text-primary font-medium">{formatGBP(Math.round(event.proceeds))}</span></span>
                            <span>CGT: <span className="text-red-600 font-medium">{formatGBP(Math.round(event.cgt))}</span></span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Timeline summary */}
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
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <ResultCard
            label="Estimated CGT"
            value={formatGBP(Math.round(cgt))}
            sublabel={grossGain < 0 ? "Loss - no CGT payable" : `${(rate * 100).toFixed(0)}% rate on ${formatGBP(Math.round(taxableGain))} taxable`}
            variant={grossGain < 0 ? "accent" : "primary"}
          />
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Gain Calculation</p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Disposal proceeds</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(disposalProceeds)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Cost basis</span>
              <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(costBasis)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">{grossGain < 0 ? "Loss" : "Gross gain"}</span>
              <span className={`text-sm font-semibold tabular-nums ${grossGain < 0 ? 'text-red-600' : 'text-primary'}`}>
                {grossGain < 0 ? `-${formatGBP(Math.abs(grossGain))}` : formatGBP(grossGain)}
              </span>
            </div>
            {grossGain >= 0 && (
              <>
                <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">Annual exemption used</span>
                  <span className="text-sm font-semibold text-green-700 tabular-nums">-{formatGBP(Math.min(grossGain, remainingExemption))}</span>
                </div>
                <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-primary">Taxable gain</span>
                  <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(taxableGain))}</span>
                </div>
                <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">CGT at {(rate * 100).toFixed(0)}%</span>
                  <span className="text-sm font-bold text-red-600 tabular-nums">{formatGBP(Math.round(cgt))}</span>
                </div>
              </>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net after tax</span>
              <span className={`text-sm font-bold tabular-nums ${grossGain < 0 ? 'text-red-600' : 'text-green-700'}`}>
                {grossGain < 0 ? `-${formatGBP(Math.abs(disposalProceeds - costBasis))}` : formatGBP(Math.round(netAfterTax))}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}