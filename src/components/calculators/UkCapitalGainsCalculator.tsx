"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { TaxBreakdownChart, TaxBreakdownData } from "@/components/ui/TaxBreakdownChart";
import { CalculatorActions } from "@/components/CalculatorActions";

export function UkCapitalGainsCalculator() {
  const [proceeds, setProceeds] = useState(50000);
  const [cost, setCost] = useState(25000);
  const [assetType, setAssetType] = useState<string>("shares");
  const [annualGainUsed, setAnnualGainUsed] = useState(0);
  const [incomeTaxBand, setIncomeTaxBand] = useState<string>("basic");
  const [isLoading, setIsLoading] = useState(false);

  // API result state
  const [apiResult, setApiResult] = useState<{
    grossGain: number; remainingExemption: number; taxableGain: number;
    cgt: number; netProceeds: number; cgtRate: number;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // API call for server-side computation and rate limiting
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/capital-gains-calculator", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proceeds, cost, assetType, annualGainUsed, incomeTaxBand }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (!controller.signal.aborted) setApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; }).finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [proceeds, cost, assetType, annualGainUsed, incomeTaxBand]);

  const annualExemption = CGT_RATES.annualExemption;
  const clientGrossGain = Math.max(0, proceeds - cost);
  const clientRemainingExemption = Math.max(0, annualExemption - annualGainUsed);
  const clientTaxableGain = Math.max(0, clientGrossGain - clientRemainingExemption);

  const isProperty = assetType === "property";
  const basicCGT = CGT_RATES.basicRate;
  const higherCGT = isProperty ? CGT_RATES.higherRate + CGT_RATES.propertyAdditional : CGT_RATES.higherRate;
  const clientCgtRate = incomeTaxBand === "higher" ? higherCGT : basicCGT;
  const clientCgt = clientTaxableGain * clientCgtRate;
  const clientNetProceeds = proceeds - clientCgt;

  // Use API result when available, fall back to client computation
  const displayGrossGain = apiResult?.grossGain ?? clientGrossGain;
  const displayTaxableGain = apiResult?.taxableGain ?? clientTaxableGain;
  const displayCgtRate = apiResult?.cgtRate ?? clientCgtRate;
  const displayCgt = apiResult?.cgt ?? clientCgt;
  const displayNetProceeds = apiResult?.netProceeds ?? clientNetProceeds;

  const cgtChartData: TaxBreakdownData = {
    incomeTax: displayCgt,
    nationalInsurance: 0,
    studentLoan: 0,
    pension: 0,
    netAnnual: displayNetProceeds,
  };

  const resultsSummary = `Sale proceeds: ${formatGBP(proceeds)}, Cost: ${formatGBP(cost)}, Asset type: ${assetType}, CGT: ${formatGBP(Math.round(displayCgt))}, Net: ${formatGBP(Math.round(displayNetProceeds))}`;

  return (
    <>
      <CalculatorActions calculatorName="Capital Gains Tax" resultsSummary={resultsSummary} />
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
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>
                <polyline points="16 7 22 7 22 13"/>
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Investment Gains</p>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Capital Gains Tax Calculator</h2>
                {isLoading && (
                  <span className="text-[10px] text-[var(--color-warning)] bg-[var(--color-warning)]/10 px-1.5 py-0.5 rounded border border-[var(--color-warning)]/20 font-medium">
                    syncing
                  </span>
                )}
              </div>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Estimate CGT on your asset disposals</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Sale proceeds (what you sold for)"
            prefix="£"
            value={proceeds.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setProceeds(validateCurrency(Number(raw) || 0));
            }}
          />
          <InputField
            label="Original cost (what you paid)"
            prefix="£"
            value={cost.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setCost(validateCurrency(Number(raw) || 0));
            }}
          />
          <SelectField
            label="Asset type"
            value={assetType}
            onChange={(e) => setAssetType(e.target.value)}
            options={[
              { value: "shares", label: "Shares / investments" },
              { value: "property", label: "Residential property" },
              { value: "crypto", label: "Crypto assets" },
            ]}
          />
          <SelectField
            label="Your income tax band"
            value={incomeTaxBand}
            onChange={(e) => setIncomeTaxBand(e.target.value)}
            options={[
              { value: "basic", label: `Basic rate (${(CGT_RATES.basicRate * 100).toFixed(0)}%)` },
              { value: "higher", label: `Higher rate (${(CGT_RATES.higherRate * 100).toFixed(0)}%)` },
            ]}
          />
          <InputField
            label="CGT exemption already used this year"
            prefix="£"
            value={annualGainUsed > 0 ? annualGainUsed.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAnnualGainUsed(Math.min(annualExemption, validateCurrency(Number(raw) || 0)));
            }}
            helper={`Annual exemption: £${annualExemption.toLocaleString()}. ${clientRemainingExemption > 0 ? `${formatGBP(clientRemainingExemption)} remaining.` : "Fully used."}`}
          />
          {isProperty && (
            <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/40 rounded-card p-4">
              <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                <strong>Private Residence Relief:</strong> If this was your main home, you may qualify for full or partial PRR, significantly reducing or eliminating CGT. Consult a tax adviser.
              </p>
            </div>
          )}
        </>
      }
      right={
        <>
          <div className="flex items-center gap-2 mb-2">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--color-text-primary)]">
              <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>
              <polyline points="16 7 22 7 22 13"/>
            </svg>
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Capital Gains Tax</p>
          </div>
          <ResultCard
            label="Estimated CGT"
            value={formatGBP(Math.round(displayCgt))}
            sublabel={`${(displayCgtRate * 100).toFixed(0)}% rate on ${formatGBP(Math.round(displayTaxableGain))} taxable gain`}
            variant="primary"
          />
          {displayTaxableGain > 0 && (
            <TaxBreakdownChart data={cgtChartData} grossAnnual={proceeds} />
          )}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Gain Breakdown</p>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-[var(--color-text-secondary)]">Sale proceeds</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(proceeds)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-[var(--color-text-secondary)]">Original cost</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">-{formatGBP(cost)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-[var(--color-text-secondary)]">Gross gain</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(Math.round(displayGrossGain))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-[var(--color-text-secondary)]">Annual exemption used</span>
              <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">-{formatGBP(Math.min(displayGrossGain, apiResult?.remainingExemption ?? clientRemainingExemption))}</span>
            </div>
            <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Taxable gain</span>
              <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">{formatGBP(Math.round(displayTaxableGain))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-[var(--color-text-secondary)]">CGT rate</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{(displayCgtRate * 100).toFixed(0)}%</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-[var(--color-text-secondary)]">CGT owed</span>
              <span className="text-sm font-bold text-[var(--color-error)] tabular-nums">{formatGBP(Math.round(displayCgt))}</span>
            </div>
            <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Net after CGT</span>
              <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">{formatGBP(Math.round(displayNetProceeds))}</span>
            </div>
          </div>
        </>
      }
    />
    </>
  );
}
