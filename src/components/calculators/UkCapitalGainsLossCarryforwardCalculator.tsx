"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

interface YearEntry {
  year: string;
  gains: number;
  losses: number;
}

const DEFAULT_YEARS: YearEntry[] = [
  { year: "2022-23", gains: 0, losses: 0 },
  { year: "2023-24", gains: 0, losses: 0 },
  { year: "2024-25", gains: 0, losses: 0 },
  { year: "2025-26", gains: 0, losses: 0 },
  { year: "2026-27", gains: 0, losses: 0 },
];

const ANNUAL_EXEMPTION = CGT_RATES.annualExemption;

export function UkCapitalGainsLossCarryforwardCalculator() {
  const [years, setYears] = useState<YearEntry[]>(DEFAULT_YEARS);
  const [projectedGain, setProjectedGain] = useState(10000);
  const [cgtRate, setCgtRate] = useState(CGT_RATES.higherRate);

  // API result state
  const [apiResult, setApiResult] = useState<{
    lossesUsedNow: number; remainingLossesAfterUse: number; gainAfterLosses: number;
    taxableGain: number; cgtDue: number; netAfterTax: number; lossSavings: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // API call for server-side computation and rate limiting
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/cgt-loss-carryforward", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ years, projectedGain, cgtRate }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (!controller.signal.aborted) setApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [JSON.stringify(years), projectedGain, cgtRate]);

  const totalAccumulatedLosses = years.reduce((sum, y) => sum + y.losses, 0);
  const totalGains = years.reduce((sum, y) => sum + y.gains, 0);

  const lossesUsedNow = Math.min(totalAccumulatedLosses, projectedGain);
  const remainingLossesAfterUse = totalAccumulatedLosses - lossesUsedNow;
  const gainAfterLosses = Math.max(0, projectedGain - lossesUsedNow);

  const taxableGain = Math.max(0, gainAfterLosses - ANNUAL_EXEMPTION);
  const cgtDue = taxableGain * cgtRate;
  const netAfterTax = projectedGain - lossesUsedNow - cgtDue;

  const handleYearChange = (index: number, field: "gains" | "losses", value: number) => {
    setYears(prev => prev.map((y, i) => i === index ? { ...y, [field]: value } : y));
  };

  const cgtWithoutLosses = Math.max(0, Math.max(0, projectedGain - ANNUAL_EXEMPTION) * cgtRate);
  const lossSavings = cgtWithoutLosses - cgtDue;

  // Use API result when available, fall back to client computation
  const displayLossesUsedNow = apiResult?.lossesUsedNow ?? lossesUsedNow;
  const displayGainAfterLosses = apiResult?.gainAfterLosses ?? gainAfterLosses;
  const displayTaxableGain = apiResult?.taxableGain ?? taxableGain;
  const displayCgtDue = apiResult?.cgtDue ?? cgtDue;
  const displayNetAfterTax = apiResult?.netAfterTax ?? netAfterTax;
  const displayLossSavings = apiResult?.lossSavings ?? lossSavings;

  const resultsSummary = `Accumulated losses: ${formatGBP(totalAccumulatedLosses)} | Projected gain: ${formatGBP(projectedGain)} | CGT: ${formatGBP(Math.round(displayCgtDue))} | Net after tax: ${formatGBP(Math.round(displayNetAfterTax))}`;

  const projectionRows = [
    { label: "Projected gain", value: formatGBP(projectedGain) },
    ...(displayLossesUsedNow > 0 ? [
      { label: "Less: losses used", value: `-${formatGBP(displayLossesUsedNow)}`, color: "text-[var(--color-success)]" },
      { label: "Gain after losses", value: formatGBP(displayGainAfterLosses) },
    ] : []),
    { label: `Less: annual exemption (${formatGBP(ANNUAL_EXEMPTION)})`, value: `-${formatGBP(ANNUAL_EXEMPTION)}`, color: "text-[var(--color-text-secondary)]" },
    { label: "Taxable gain", value: formatGBP(displayTaxableGain), bold: true },
    { label: `CGT at ${Math.round(cgtRate * 100)}%`, value: formatGBP(Math.round(displayCgtDue)), color: "text-[var(--color-error)]", bold: true },
  ];

  return (
    <>
      <CalculatorActions calculatorName="Loss Carryforward" resultsSummary={resultsSummary} />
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
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Capital Gains</p>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl text-[var(--color-text-primary)]">Loss Carryforward Calculator</h2>
                {isLoading && (
                  <span className="text-[10px] text-[var(--color-warning)] bg-[var(--color-warning)]/10 px-1.5 py-0.5 rounded border border-[var(--color-warning)]/20 font-medium">
                    syncing
                  </span>
                )}
              </div>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Track losses across years to offset future capital gains</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          {/* Historical years */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Prior Year Gains & Losses</p>
            </div>
            <div className="space-y-3">
              {years.map((entry, i) => (
                <div key={entry.year} className="flex items-center gap-3 p-3 rounded-card border border-[var(--color-primary)]/10 bg-[var(--color-surface)]/50 hover:border-[var(--color-primary)]/30 transition-colors">
                  <span className="text-sm font-medium text-[var(--color-text-secondary)] w-20 flex-shrink-0">{entry.year}</span>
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

          <SliderInput
            label="Projected capital gain this year"
            value={projectedGain}
            onChange={(v) => setProjectedGain(Math.max(0, v))}
            min={0}
            max={200000}
            step={500}
            formatValue={(v) => formatGBP(v)}
          />

          <div>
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
              {[
                { rate: CGT_RATES.basicRate, label: `Shares (${Math.round(CGT_RATES.basicRate * 100)}%)` },
                { rate: CGT_RATES.higherRate, label: `Shares higher (${Math.round(CGT_RATES.higherRate * 100)}%)` },
                { rate: CGT_RATES.basicRate + CGT_RATES.propertyAdditional, label: `Property (${Math.round((CGT_RATES.basicRate + CGT_RATES.propertyAdditional) * 100)}%)` },
                { rate: CGT_RATES.higherRate + CGT_RATES.propertyAdditional, label: `Property higher (${Math.round((CGT_RATES.higherRate + CGT_RATES.propertyAdditional) * 100)}%)` },
              ].map(({ rate, label }) => (
                <button type="button"
                  key={label}
                  onClick={() => setCgtRate(rate)}
                  className={`text-xs px-2.5 py-1 rounded transition-colors ${cgtRate === rate ? "bg-[var(--color-primary)] text-white" : "bg-[var(--color-primary)]/10 text-[var(--color-text-primary)] hover:bg-[var(--color-primary)]/20"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4 hover:bg-[var(--color-warning)]/20 hover:border-[var(--color-warning)]/40 hover:shadow-md transition-all duration-300">
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)] mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                <strong>2026-27 CGT:</strong> Annual exemption of {formatGBP(ANNUAL_EXEMPTION)} per year. Losses can be carried forward indefinitely to offset future gains. Property gains (outside PPR) attract higher rates: basic {Math.round((CGT_RATES.basicRate + CGT_RATES.propertyAdditional) * 100)}%, higher {Math.round((CGT_RATES.higherRate + CGT_RATES.propertyAdditional) * 100)}%.
              </p>
            </div>
          </div>
        </>
      }
      right={
        <>
          <ResultCard
            label="Accumulated Losses Brought Forward"
            value={formatGBP(totalAccumulatedLosses)}
            sublabel={`From ${years.filter(y => y.losses > 0).length} prior year${years.filter(y => y.losses > 0).length !== 1 ? "s" : ""}`}
            variant={totalAccumulatedLosses > 0 ? "primary" : "neutral"}
          />

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Projection</p>
            </div>

            {projectionRows.map(({ label, value, color, bold }) => (
              <div key={label} className={`flex items-start justify-between gap-3 ${bold ? "border-t border-[var(--color-primary)]/10 pt-3" : ""}`}>
                <span className={`text-sm ${bold ? "font-semibold text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]"}`}>{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${color || (bold ? "text-[var(--color-text-primary)]" : "text-[var(--color-text-primary)]")} ${bold ? "font-bold" : ""}`}>{value}</span>
              </div>
            ))}

            <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Net after tax</span>
              <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">{formatGBP(Math.round(netAfterTax))}</span>
            </div>
          </div>

          {remainingLossesAfterUse > 0 && (
            <div className="rounded-card border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 p-5">
              <div className="flex items-center gap-2 mb-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-success)]">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-success)] font-medium">Unused Losses</p>
              </div>
              <p className="text-2xl font-bold text-[var(--color-success)]">{formatGBP(remainingLossesAfterUse)}</p>
              <p className="text-xs text-[var(--color-success)] mt-1">Carried forward to future years</p>
            </div>
          )}

          {lossesUsedNow > 0 && (
            <div className="rounded-card border border-[var(--color-primary)]/10 bg-[var(--color-surface)] p-4">
              <p className="text-xs text-[var(--color-text-secondary)] mb-1">Without loss carryforward, CGT would be:</p>
              <p className="text-lg font-bold text-[var(--color-error)] tabular-nums">{formatGBP(cgtWithoutLosses)}</p>
              <p className="text-xs text-[var(--color-success)] mt-1">Loss carryforward saves: {formatGBP(displayLossSavings)}</p>
            </div>
          )}
        </>
      }
    />
    </>
  );
}
