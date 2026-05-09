"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { CGT_RATES } from "@/lib/uk-tax-data";

interface YearEntry {
  year: string;
  gains: number;
  losses: number;
}

const DEFAULT_YEARS: YearEntry[] = [
  { year: "2021-22", gains: 0, losses: 0 },
  { year: "2022-23", gains: 0, losses: 0 },
  { year: "2023-24", gains: 0, losses: 0 },
  { year: "2024-25", gains: 0, losses: 0 },
];

const ANNUAL_EXEMPTION = CGT_RATES.annualExemption;

export function UkCapitalGainsLossCarryforwardCalculator() {
  const [years, setYears] = useState<YearEntry[]>(DEFAULT_YEARS);
  const [projectedGain, setProjectedGain] = useState(10000);
  const [cgtRate, setCgtRate] = useState(CGT_RATES.higherRate);

  const totalAccumulatedLosses = years.reduce((sum, y) => sum + y.losses, 0);
  const totalGains = years.reduce((sum, y) => sum + y.gains, 0);
  const netHistorical = totalGains - totalAccumulatedLosses;

  // Apply losses to projected gain
  const lossesUsedNow = Math.min(totalAccumulatedLosses, projectedGain);
  const remainingLossesAfterUse = totalAccumulatedLosses - lossesUsedNow;
  const gainAfterLosses = Math.max(0, projectedGain - lossesUsedNow);

  // Apply annual exemption
  const taxableGain = Math.max(0, gainAfterLosses - ANNUAL_EXEMPTION);
  const cgtDue = taxableGain * cgtRate;
  const netAfterTax = projectedGain - lossesUsedNow - cgtDue;

  const effectiveRate = projectedGain > 0 ? cgtDue / projectedGain : 0;

  const handleYearChange = (index: number, field: "gains" | "losses", value: number) => {
    setYears(prev => prev.map((y, i) => i === index ? { ...y, [field]: value } : y));
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-accent/10 p-6 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-28 h-28 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shadow-sm border border-primary/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-0.5">Capital Gains</p>
            <h2 className="font-serif text-2xl text-primary">Loss Carryforward Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Track losses across years to offset future capital gains</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          {/* Historical years */}
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Prior Year Gains & Losses</p>
            </div>
            <div className="space-y-3">
              {years.map((entry, i) => (
                <div key={entry.year} className="flex items-center gap-3 p-3 rounded-card border border-primary/10 bg-surface/50 hover:border-primary/30 transition-colors">
                  <span className="text-sm font-medium text-secondary w-20 flex-shrink-0">{entry.year}</span>
                  <div className="flex-1">
                    <InputField
                      label="Gains"
                      prefix="£"
                      value={entry.gains > 0 ? entry.gains.toString() : ""}
                      onChange={(v) => {
                        const raw = v.replace(/[^0-9]/g, "");
                        handleYearChange(i, "gains", Number(raw) || 0);
                      }}
                    />
                  </div>
                  <div className="flex-1">
                    <InputField
                      label="Losses"
                      prefix="£"
                      value={entry.losses > 0 ? entry.losses.toString() : ""}
                      onChange={(v) => {
                        const raw = v.replace(/[^0-9]/g, "");
                        handleYearChange(i, "losses", Number(raw) || 0);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Projected gain */}
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <SliderInput
              label="Projected capital gain this year"
              value={projectedGain}
              onChange={(v) => setProjectedGain(Math.max(0, v))}
              min={0}
              max={200000}
              step={500}
              formatValue={(v) => formatGBP(v)}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '120ms' }}>
            <SliderInput
              label="CGT rate"
              value={cgtRate * 100}
              onChange={(v) => setCgtRate(v / 100)}
              min={10}
              max={40}
              step={1}
              formatValue={(v) => `${v}%`}
            />
            <div className="flex gap-3 mt-1.5">
              <button
                onClick={() => setCgtRate(CGT_RATES.basicRate)}
                className={`text-xs px-2.5 py-1 rounded transition-colors ${cgtRate === CGT_RATES.basicRate ? "bg-primary text-white" : "bg-primary/10 text-primary hover:bg-primary/20"}`}
              >
                Basic ({Math.round(CGT_RATES.basicRate * 100)}%)
              </button>
              <button
                onClick={() => setCgtRate(CGT_RATES.higherRate)}
                className={`text-xs px-2.5 py-1 rounded transition-colors ${cgtRate === CGT_RATES.higherRate ? "bg-primary text-white" : "bg-primary/10 text-primary hover:bg-primary/20"}`}
              >
                Higher ({Math.round(CGT_RATES.higherRate * 100)}%)
              </button>
            </div>
          </div>

          {/* Info box */}
          <div className="bg-amber-50/80 border border-amber-200/60 rounded-card p-4 animate-slide-up hover:bg-amber-100 hover:border-amber-400 hover:shadow-md transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>2024-25 CGT:</strong> Annual exemption of {formatGBP(ANNUAL_EXEMPTION)} per year. Losses can be carried forward indefinitely to offset future gains. Property gains (outside PPR) attract higher rates: basic {Math.round((CGT_RATES.basicRate + CGT_RATES.propertyAdditional) * 100)}%, higher {Math.round((CGT_RATES.higherRate + CGT_RATES.propertyAdditional) * 100)}%.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {/* Accumulated losses summary */}
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label="Accumulated Losses Brought Forward"
              value={formatGBP(totalAccumulatedLosses)}
              sublabel={`From ${years.filter(y => y.losses > 0).length} prior year${years.filter(y => y.losses > 0).length !== 1 ? "s" : ""}`}
              variant={totalAccumulatedLosses > 0 ? "primary" : "neutral"}
            />
          </div>

          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Projection</p>
            </div>

            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Projected gain</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(projectedGain)}</span>
            </div>

            {lossesUsedNow > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Less: losses used</span>
                <span className="text-sm font-semibold text-green-600 tabular-nums">-{formatGBP(lossesUsedNow)}</span>
              </div>
            )}

            {lossesUsedNow > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Gain after losses</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(gainAfterLosses)}</span>
              </div>
            )}

            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Less: annual exemption</span>
              <span className="text-sm font-semibold text-secondary tabular-nums">-{formatGBP(ANNUAL_EXEMPTION)}</span>
            </div>

            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Taxable gain</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(taxableGain)}</span>
            </div>

            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">CGT at {Math.round(cgtRate * 100)}%</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">{formatGBP(Math.round(cgtDue))}</span>
            </div>

            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net after tax</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(netAfterTax))}</span>
            </div>
          </div>

          {/* Losses remaining */}
          {remainingLossesAfterUse > 0 && (
            <div className="rounded-card border border-green-200/60 bg-gradient-to-br from-green-50/70 to-green-100/30 p-5 animate-slide-up" style={{ animationDelay: '150ms' }}>
              <div className="flex items-center gap-2 mb-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-green-700 font-medium">Unused Losses</p>
              </div>
              <p className="text-2xl font-bold text-green-800">{formatGBP(remainingLossesAfterUse)}</p>
              <p className="text-xs text-green-700 mt-1">Carried forward to future years</p>
            </div>
          )}

          {/* Without-losss comparison */}
          {lossesUsedNow > 0 && (
            <div className="rounded-card border border-primary/10 bg-surface p-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
              <p className="text-xs text-secondary mb-1">Without loss carryforward, CGT would be:</p>
              <p className="text-lg font-bold text-red-600 tabular-nums">
                {formatGBP(Math.max(0, Math.max(0, projectedGain - ANNUAL_EXEMPTION) * cgtRate))}
              </p>
              <p className="text-xs text-green-700 mt-1">
                Loss carryforward saves: {formatGBP(Math.max(0, Math.max(0, projectedGain - ANNUAL_EXEMPTION) * cgtRate) - cgtDue)}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
