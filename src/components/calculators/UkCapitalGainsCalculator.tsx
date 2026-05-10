"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

export function UkCapitalGainsCalculator() {
  const [proceeds, setProceeds] = useState(50000);
  const [cost, setCost] = useState(25000);
  const [assetType, setAssetType] = useState<string>("shares");
  const [annualGainUsed, setAnnualGainUsed] = useState(0);
  const [incomeTaxBand, setIncomeTaxBand] = useState<string>("basic");

  const annualExemption = CGT_RATES.annualExemption;
  const grossGain = Math.max(0, proceeds - cost);
  const remainingExemption = Math.max(0, annualExemption - annualGainUsed);
  const taxableGain = Math.max(0, grossGain - remainingExemption);

  const isProperty = assetType === "property";
  const basicCGT = CGT_RATES.basicRate;
  const higherCGT = isProperty ? CGT_RATES.higherRate + CGT_RATES.propertyAdditional : CGT_RATES.higherRate;
  const cgtRate = incomeTaxBand === "higher" ? higherCGT : basicCGT;

  const cgt = taxableGain * cgtRate;
  const netProceeds = proceeds - cgt;

  const resultsSummary = `Sale proceeds: ${formatGBP(proceeds)}, Cost: ${formatGBP(cost)}, Asset type: ${assetType}, CGT: ${formatGBP(Math.round(cgt))}, Net: ${formatGBP(Math.round(netProceeds))}`;

  return (
    <>
      <CalculatorActions calculatorName="Capital Gains Tax" resultsSummary={resultsSummary} />
    <CalculatorShell
      header={
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>
              <polyline points="16 7 22 7 22 13"/>
            </svg>
          </div>
          <div>
            <h2 className="font-serif text-xl text-primary">Capital Gains Tax Calculator</h2>
            <p className="text-xs text-secondary">Estimate CGT on your asset disposals</p>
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
              { value: "basic", label: "Basic rate (20%)" },
              { value: "higher", label: "Higher rate (40%)" },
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
            helper={`Annual exemption: £${annualExemption.toLocaleString()}. ${remainingExemption > 0 ? `${formatGBP(remainingExemption)} remaining.` : "Fully used."}`}
          />
          {isProperty && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Private Residence Relief:</strong> If this was your main home, you may qualify for full or partial PRR, significantly reducing or eliminating CGT. Consult a tax adviser.
              </p>
            </div>
          )}
        </>
      }
      right={
        <>
          <div className="flex items-center gap-2 mb-2">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>
              <polyline points="16 7 22 7 22 13"/>
            </svg>
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Capital Gains Tax</p>
          </div>
          <ResultCard
            label="Estimated CGT"
            value={formatGBP(Math.round(cgt))}
            sublabel={`${(cgtRate * 100).toFixed(0)}% rate on ${formatGBP(Math.round(taxableGain))} taxable gain`}
            variant="primary"
          />
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Gain Breakdown</p>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Sale proceeds</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(proceeds)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Original cost</span>
              <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(cost)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Gross gain</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(grossGain))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Annual exemption used</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">-{formatGBP(Math.min(grossGain, remainingExemption))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Taxable gain</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(taxableGain))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">CGT rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{(cgtRate * 100).toFixed(0)}%</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">CGT owed</span>
              <span className="text-sm font-bold text-red-600 tabular-nums">{formatGBP(Math.round(cgt))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net after CGT</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(netProceeds))}</span>
            </div>
          </div>
        </>
      }
    />
    </>
  );
}
