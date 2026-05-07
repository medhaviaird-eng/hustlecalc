"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";

export function UkCryptoTaxCalculator() {
  const [disposalProceeds, setDisposalProceeds] = useState(10000);
  const [costBasis, setCostBasis] = useState(4000);
  const [annualGainUsed, setAnnualGainUsed] = useState(0);
  const [incomeTaxBand, setIncomeTaxBand] = useState<string>("higher");

  const ANNUAL_EXEMPTION = 3000;
  const CGT_RATES: Record<string, number> = { basic: 0.18, higher: 0.24 };
  const rate = CGT_RATES[incomeTaxBand] ?? 0.24;

  const grossGain = Math.max(0, disposalProceeds - costBasis);
  const remainingExemption = Math.max(0, ANNUAL_EXEMPTION - annualGainUsed);
  const taxableGain = Math.max(0, grossGain - remainingExemption);
  const cgt = taxableGain * rate;
  const netAfterTax = disposalProceeds - costBasis - cgt;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Total disposal proceeds"
            prefix="£"
            value={disposalProceeds.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setDisposalProceeds(Number(raw) || 0);
            }}
            helper="What you received when you sold/exchanged crypto"
          />
          <InputField
            label="Cost basis (what you paid)"
            prefix="£"
            value={costBasis.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setCostBasis(Number(raw) || 0);
            }}
            helper="Use FIFO or average cost basis method"
          />
          <SelectField
            label="Income tax band (sets CGT rate)"
            value={incomeTaxBand}
            onChange={(e) => setIncomeTaxBand(e.target.value)}
            options={[
              { value: "basic", label: "Basic rate (18% CGT)" },
              { value: "higher", label: "Higher rate (24% CGT)" },
            ]}
          />
          <InputField
            label="Other CGT gains already this year"
            prefix="£"
            value={annualGainUsed > 0 ? annualGainUsed.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAnnualGainUsed(Number(raw) || 0);
            }}
            helper={`Annual exemption: £${ANNUAL_EXEMPTION.toLocaleString()}. ${remainingExemption > 0 ? `${formatGBP(remainingExemption)} remaining.` : "Fully used."}`}
          />

          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Cost basis note:</strong> Using FIFO (First In, First Out) vs Average Cost can significantly affect your gain. If prices rose then fell, FIFO often produces lower gains. If prices rose then fell, FIFO often produces lower gains. Consider speaking to a crypto-specialist accountant.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Estimated CGT"
            value={formatGBP(Math.round(cgt))}
            sublabel={`${(rate * 100).toFixed(0)}% rate on ${formatGBP(Math.round(taxableGain))} taxable`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Gain Calculation</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Disposal proceeds</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(disposalProceeds)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Cost basis</span>
              <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(costBasis)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross gain</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(grossGain)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Annual exemption used</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">-{formatGBP(Math.min(grossGain, remainingExemption))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Taxable gain</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(taxableGain))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">CGT at {(rate * 100).toFixed(0)}%</span>
              <span className="text-sm font-bold text-red-600 tabular-nums">{formatGBP(Math.round(cgt))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net after tax</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(netAfterTax))}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}