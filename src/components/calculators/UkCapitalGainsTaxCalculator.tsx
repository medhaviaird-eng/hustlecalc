"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { CGT_RATES, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

const ASSET_TYPE_OPTIONS = [
  { value: "property", label: "Residential property" },
  { value: "shares", label: "Shares / securities" },
  { value: "crypto", label: "Cryptocurrency" },
  { value: "business", label: "Business assets (BADR)" },
  { value: "other", label: "Other assets" },
];

const INCOME_TAX_BAND_OPTIONS = [
  { value: "basic", label: `Basic rate (${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}%)` },
  { value: "higher", label: `Higher rate (${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}%)` },
  { value: "additional", label: `Additional rate (${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}%)` },
];

const RESIDENCE_RELIEF_OPTIONS = [
  { value: "none", label: "No private residence relief" },
  { value: "full", label: "Full relief (main residence throughout)" },
  { value: "partial", label: "Partial relief (let or multiple homes)" },
];

export function UkCapitalGainsTaxCalculator() {
  const [proceeds, setProceeds] = useState(300000);
  const [cost, setCost] = useState(200000);
  const [assetType, setAssetType] = useState("property");
  const [incomeTaxBand, setIncomeTaxBand] = useState("higher");
  const [residenceRelief, setResidenceRelief] = useState("none");
  const [residenceReliefAmount, setResidenceReliefAmount] = useState(0);
  const [hasLetPropertyElection, setHasLetPropertyElection] = useState(false);
  const [isRightToBuy, setIsRightToBuy] = useState(false);
  const [rightToBuyDiscount, setRightToBuyDiscount] = useState(0);
  const [claimsBADR, setClaimsBADR] = useState(false);
  const [badgerQualifyingPeriod, setBadgerQualifyingPeriod] = useState(false);
  const [annualGainUsed, setAnnualGainUsed] = useState(0);
  const [allowableLosses, setAllowableLosses] = useState(0);
  const [previousYearLosses, setPreviousYearLosses] = useState(0);

  const annualExemption = CGT_RATES.annualExemption;

  // API result state
  const [apiResult, setApiResult] = useState<{
    grossGain: number; prrAmount: number; lettingRelief: number; adjustedGain: number;
    totalGain: number; currentYearLosses: number; afterLosses: number;
    previousYearLossUsed: number; afterPrevLosses: number; exemptionUsed: number;
    taxableGain: number; cgtRate: number; cgt: number; netProceeds: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Calculate the gain
  const grossGain = Math.max(0, proceeds - cost);
  const prrAmount = residenceRelief === "full" ? grossGain : residenceRelief === "partial" ? Math.min(residenceReliefAmount, grossGain) : 0;
  const lettingRelief = hasLetPropertyElection ? Math.min(CGT_RATES.lettingReliefMax, grossGain - prrAmount) : 0;
  const adjustedGain = grossGain - prrAmount - lettingRelief;

  // Right-to-buy reduces the cost basis
  const costAfterRTB = isRightToBuy ? Math.max(0, cost - rightToBuyDiscount) : cost;
  const gainAfterRTB = Math.max(0, proceeds - costAfterRTB);
  const totalGain = isRightToBuy ? Math.min(adjustedGain, gainAfterRTB) : adjustedGain;

  // Losses and exemption
  const currentYearLosses = Math.min(allowableLosses, totalGain);
  const afterLosses = Math.max(0, totalGain - currentYearLosses);
  const previousYearLossUsed = Math.min(previousYearLosses, Math.min(CGT_RATES.previousYearLossCap, afterLosses));
  const afterPrevLosses = Math.max(0, afterLosses - previousYearLossUsed);
  const exemptionUsed = Math.min(annualGainUsed, Math.min(annualExemption, afterPrevLosses));
  const taxableGain = Math.max(0, afterPrevLosses - exemptionUsed);

  // CGT rate — uses CGT_RATES from uk-tax-data.ts (2026-27: basic 18%, higher 24%, property +8% surcharge)
  const cgtRate = assetType === "business" && claimsBADR ? CGT_RATES.badrRate  // BADR rate: 14% from April 2025 (confirmed 2026-27)
    : assetType === "property" ? (incomeTaxBand === "basic" ? CGT_RATES.basicRate + CGT_RATES.propertyAdditional : CGT_RATES.higherRate + CGT_RATES.propertyAdditional)
    : incomeTaxBand === "basic" ? CGT_RATES.basicRate
    : incomeTaxBand === "higher" ? CGT_RATES.higherRate
    : CGT_RATES.higherRate;

  const cgt = taxableGain * cgtRate;
  const netProceeds = proceeds - cgt;

  const remainingExemption = Math.max(0, annualExemption - annualGainUsed);

  // Use API result when available, fall back to client computation
  const displayCgt = apiResult?.cgt ?? cgt;
  const displayTaxableGain = apiResult?.taxableGain ?? taxableGain;
  const displayCgtRate = apiResult?.cgtRate ?? cgtRate;
  const displayNetProceeds = apiResult?.netProceeds ?? netProceeds;
  const displayGrossGain = apiResult?.grossGain ?? grossGain;
  const displayPrrAmount = apiResult?.prrAmount ?? prrAmount;
  const displayLettingRelief = apiResult?.lettingRelief ?? lettingRelief;
  const displayExemptionUsed = apiResult?.exemptionUsed ?? exemptionUsed;
  const displayCurrentYearLosses = apiResult?.currentYearLosses ?? currentYearLosses;
  const displayPreviousYearLossUsed = apiResult?.previousYearLossUsed ?? previousYearLossUsed;

  const resultsSummary = `Proceeds: ${formatGBP(proceeds)} | Cost: ${formatGBP(cost)} | Gain: ${formatGBP(Math.round(displayGrossGain))} | CGT: ${formatGBP(Math.round(displayCgt))}`;

  // API call for server-side computation and rate limiting
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/capital-gains", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        proceeds, cost, assetType, incomeTaxBand, residenceRelief,
        residenceReliefAmount, hasLetPropertyElection, isRightToBuy,
        rightToBuyDiscount, claimsBADR, annualGainUsed, allowableLosses,
        previousYearLosses,
      }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (!controller.signal.aborted) setApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [proceeds, cost, assetType, incomeTaxBand, residenceRelief, residenceReliefAmount, hasLetPropertyElection, isRightToBuy, rightToBuyDiscount, claimsBADR, annualGainUsed, allowableLosses, previousYearLosses]);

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
                <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">UK Capital Gains Tax</p>
                <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl text-[var(--color-text-primary)]">Capital Gains Tax Calculator</h2>
                {isLoading && (
                  <span className="text-[10px] text-[var(--color-warning)] bg-[var(--color-warning)]/10 px-1.5 py-0.5 rounded border border-[var(--color-warning)]/20 font-medium">
                    syncing
                  </span>
                )}
              </div>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate CGT on asset disposals with reliefs and exemptions</p>
              </div>
            </div>
          </div>
        }
        left={
          <>
            <InputField
              label="Sale proceeds (what you sold for)"
              prefix="£"
              value={proceeds > 0 ? proceeds.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setProceeds(validateCurrency(Number(raw) || 0));
              }}
            />

            <InputField
              label="Original cost (what you paid)"
              prefix="£"
              value={cost > 0 ? cost.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setCost(validateCurrency(Number(raw) || 0));
              }}
            />

            <SelectField
              label="Asset type"
              value={assetType}
              onChange={(e) => setAssetType(e.target.value)}
              options={ASSET_TYPE_OPTIONS}
            />

            <SelectField
              label="Your income tax band"
              value={incomeTaxBand}
              onChange={(e) => setIncomeTaxBand(e.target.value)}
              options={INCOME_TAX_BAND_OPTIONS}
            />

            {assetType === "property" && (
              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-4">Property-Specific Options</p>
                <div className="flex flex-col gap-4">
                  <SelectField
                    label="Private Residence Relief"
                    value={residenceRelief}
                    onChange={(e) => setResidenceRelief(e.target.value)}
                    options={RESIDENCE_RELIEF_OPTIONS}
                  />

                  {residenceRelief === "partial" && (
                    <InputField
                      label="PRR amount (relief claimed)"
                      prefix="£"
                      value={residenceReliefAmount > 0 ? residenceReliefAmount.toString() : ""}
                      onChange={(v) => {
                        const raw = v.replace(/[^0-9]/g, "");
                        setResidenceReliefAmount(validateCurrency(Number(raw) || 0));
                      }}
                      helper="The portion of gain covered by PRR"
                    />
                  )}

                  <fieldset className="border-0 p-0 m-0">
                    <legend className="sr-only">Property elections and options</legend>
                    <div className="flex items-center gap-3 p-3 bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-lg hover:shadow-md hover:border-[var(--color-warning)] transition-all duration-200">
                      <input
                        type="checkbox"
                        id="hasLetPropertyElection"
                        checked={hasLetPropertyElection}
                        onChange={(e) => setHasLetPropertyElection(e.target.checked)}
                        className="w-4 h-4 rounded border-[var(--color-warning)]/40 text-[var(--color-text-primary)] focus-visible:ring-[var(--color-primary)]"
                      />
                      <label htmlFor="hasLetPropertyElection" className="text-sm text-[var(--color-warning)] cursor-pointer">
                        <strong>Let Property Election:</strong> Elected to treat property as main residence while letting
                      </label>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-[var(--color-blue-50)] border border-[var(--color-blue)]/30 rounded-lg hover:shadow-md hover:border-[var(--color-info)] transition-all duration-200">
                      <input
                        type="checkbox"
                        id="isRightToBuy"
                        checked={isRightToBuy}
                        onChange={(e) => setIsRightToBuy(e.target.checked)}
                        className="w-4 h-4 rounded border-[var(--color-blue)]/40 text-[var(--color-text-primary)] focus-visible:ring-[var(--color-primary)]"
                      />
                      <label htmlFor="isRightToBuy" className="text-sm text-[var(--color-blue)] cursor-pointer">
                        <strong>Right-to-Buy:</strong> Property purchased under right-to-buy scheme
                      </label>
                    </div>

                    {isRightToBuy && (
                      <InputField
                        label="Right-to-buy discount received"
                        prefix="£"
                        value={rightToBuyDiscount > 0 ? rightToBuyDiscount.toString() : ""}
                        onChange={(v) => {
                          const raw = v.replace(/[^0-9]/g, "");
                          setRightToBuyDiscount(validateCurrency(Number(raw) || 0));
                        }}
                        helper="The discount you received when buying (reduces the gain)"
                      />
                    )}
                  </fieldset>
                </div>
              </div>
            )}

            {assetType === "business" && (
              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-4">Business Asset Disposal Relief (BADR)</p>
                <fieldset className="border-0 p-0 m-0">
                  <legend className="sr-only">BADR options</legend>
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3 p-3 bg-[var(--color-emerald-50)] border border-[var(--color-emerald)]/30 rounded-lg hover:shadow-md hover:border-[var(--color-emerald)] transition-all duration-200">
                      <input
                        type="checkbox"
                        id="claimsBADR"
                        checked={claimsBADR}
                        onChange={(e) => setClaimsBADR(e.target.checked)}
                        className="w-4 h-4 rounded border-[var(--color-emerald)]/40 text-[var(--color-text-primary)] focus-visible:ring-[var(--color-primary)]"
                      />
                      <label htmlFor="claimsBADR" className="text-sm text-[var(--color-emerald)] cursor-pointer">
                        <strong>Claim BADR (formerly Entrepreneurs' Relief):</strong> {Math.round(CGT_RATES.badrRate * 100)}% CGT rate on qualifying business disposals
                      </label>
                    </div>

                    {claimsBADR && (
                      <div className="flex items-center gap-3 p-3 bg-[var(--color-emerald-50)] border border-[var(--color-emerald)]/30 rounded-lg hover:shadow-md hover:border-[var(--color-emerald)] transition-all duration-200">
                        <input
                          type="checkbox"
                          id="badgerQualifyingPeriod"
                          checked={badgerQualifyingPeriod}
                          onChange={(e) => setBadgerQualifyingPeriod(e.target.checked)}
                          className="w-4 h-4 rounded border-[var(--color-emerald)]/40 text-[var(--color-text-primary)] focus-visible:ring-[var(--color-primary)]"
                        />
                        <label htmlFor="badgerQualifyingPeriod" className="text-sm text-[var(--color-emerald)] cursor-pointer">
                          Held qualifying business for 2+ years
                        </label>
                      </div>
                    )}

                    {!badgerQualifyingPeriod && claimsBADR && (
                      <p className="text-xs text-[var(--color-warning)] p-2 bg-[var(--color-warning)]/10 rounded border border-[var(--color-warning)]/30">
                        BADR requires 2 years of qualifying ownership. You may not get the reduced rate.
                      </p>
                    )}
                  </div>
                </fieldset>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed mt-4">
                  BADR reduces CGT to {Math.round(CGT_RATES.badrRate * 100)}% on qualifying business asset disposals, up to a lifetime limit of {formatGBP(CGT_RATES.badrLifetimeLimit)}.
                </p>
              </div>
            )}

            <InputField
              label="CGT exemption already used this year"
              prefix="£"
              value={annualGainUsed > 0 ? annualGainUsed.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                const validated = validateCurrency(Number(raw));
                setAnnualGainUsed(Math.min(annualExemption, validated));
              }}
              helper={`Annual exemption: £${annualExemption.toLocaleString()}. ${remainingExemption > 0 ? `${formatGBP(remainingExemption)} remaining.` : "Fully used."}`}
            />

            <InputField
              label="Allowable losses this year"
              prefix="£"
              value={allowableLosses > 0 ? allowableLosses.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setAllowableLosses(validateCurrency(Number(raw) || 0));
              }}
              helper="Losses from other disposals in the same tax year"
            />

            <InputField
              label="Brought-forward losses from previous year"
              prefix="£"
              value={previousYearLosses > 0 ? previousYearLosses.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setPreviousYearLosses(validateCurrency(Number(raw) || 0));
              }}
              helper="Up to £5,000 of brought-forward losses can be used"
            />

            {(displayPrrAmount > 0 || displayLettingRelief > 0) && (
              <div className="bg-[var(--color-success)]/10 border border-[var(--color-success)]/30 rounded-card p-4">
                <div className="flex items-start gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-success)] mt-0.5 flex-shrink-0">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                  <div className="text-xs text-[var(--color-success)] leading-relaxed">
                    {displayPrrAmount > 0 && <p><strong>Private Residence Relief:</strong> {formatGBP(displayPrrAmount)} of your gain is sheltered from CGT.</p>}
                    {displayLettingRelief > 0 && <p className="mt-1"><strong>Letting Relief:</strong> Additional {formatGBP(displayLettingRelief)} relief applied.</p>}
                  </div>
                </div>
              </div>
            )}

            {isRightToBuy && rightToBuyDiscount > 0 && (
              <div className="bg-[var(--color-info)]/10 border border-[var(--color-info)]/30 rounded-card p-4">
                <div className="flex items-start gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-info)] mt-0.5 flex-shrink-0">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                  </svg>
                  <p className="text-xs text-[var(--color-info)] leading-relaxed">
                    <strong>Right-to-Buy:</strong> The {formatGBP(rightToBuyDiscount)} discount reduces your chargeable gain. The full gain calculation is still shown for transparency.
                  </p>
                </div>
              </div>
            )}
          </>
        }
        right={
          <>
            <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
              <ResultCard
                label="Estimated CGT"
                value={formatGBP(Math.round(displayCgt))}
                sublabel={displayTaxableGain > 0 ? `${(displayCgtRate * 100).toFixed(0)}% rate on ${formatGBP(Math.round(displayTaxableGain))}` : "No CGT liability"}
                variant={displayCgt > 0 ? "primary" : "accent"}
              />
            </div>

            {displayCgt > 0 && (
              <ResultCard
                label="Net After Tax"
                value={formatGBP(Math.round(displayNetProceeds))}
                sublabel="Sale proceeds minus CGT"
                variant="neutral"
              />
            )}

            <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:scale-[1.01] hover:shadow-md transition-all duration-200">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Gain Calculation</p>
              </div>
              {[
                { label: "Sale proceeds", value: formatGBP(proceeds) },
                { label: "Original cost", value: `-${formatGBP(cost)}`, color: "text-[var(--color-error)]" },
                ...(isRightToBuy && rightToBuyDiscount > 0 ? [{ label: "Right-to-buy discount", value: `-${formatGBP(rightToBuyDiscount)}`, color: "text-[var(--color-info)]" }] : []),
                { label: "Gross gain", value: formatGBP(Math.round(displayGrossGain)), bold: true },
                ...(displayPrrAmount > 0 ? [{ label: "Private Residence Relief", value: `-${formatGBP(displayPrrAmount)}`, color: "text-[var(--color-success)]" }] : []),
                ...(displayLettingRelief > 0 ? [{ label: "Letting Relief", value: `-${formatGBP(displayLettingRelief)}`, color: "text-[var(--color-success)]" }] : []),
                { label: "Annual exemption used", value: `-${formatGBP(displayExemptionUsed)}`, color: "text-[var(--color-success)]" },
                ...(displayCurrentYearLosses > 0 ? [{ label: "Current year losses", value: `-${formatGBP(displayCurrentYearLosses)}`, color: "text-[var(--color-error)]" }] : []),
                ...(displayPreviousYearLossUsed > 0 ? [{ label: "Brought-forward losses", value: `-${formatGBP(displayPreviousYearLossUsed)}`, color: "text-[var(--color-error)]" }] : []),
                { label: "Taxable gain", value: formatGBP(Math.round(displayTaxableGain)), bold: true },
              ].map(({ label, value, color, bold }) => (
                <div key={label} className={`flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded transition-colors duration-200 ${bold ? 'border-t border-[var(--color-primary)]/10 pt-2 mt-1' : ''}`}>
                  <span className={`text-sm ${bold ? 'font-semibold text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'}`}>{label}</span>
                  <span className={`text-sm ${bold ? 'font-bold text-[var(--color-text-primary)]' : color ? `font-semibold ${color}` : 'font-semibold text-[var(--color-text-primary)]'} tabular-nums`}>{value}</span>
                </div>
              ))}
            </div>

            <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:scale-[1.01] hover:shadow-md transition-all duration-200">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <line x1="3" y1="9" x2="21" y2="9"/>
                  <line x1="9" y1="21" x2="9" y2="9"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">CGT Rate Applied</p>
              </div>
              {[
                { label: "Asset type", value: assetType === "business" && claimsBADR ? "Business (BADR)" : assetType === "property" ? "Residential property" : assetType === "shares" ? "Shares" : assetType === "crypto" ? "Crypto" : "Other" },
                { label: "Income tax band", value: incomeTaxBand === "basic" ? "Basic" : incomeTaxBand === "higher" ? "Higher" : "Additional" },
                { label: "Effective CGT rate", value: `${(displayCgtRate * 100).toFixed(0)}%`, bold: true },
              ].map(({ label, value, bold }) => (
                <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className={`text-sm ${bold ? 'font-bold text-[var(--color-text-primary)]' : 'font-semibold text-[var(--color-text-primary)]'} tabular-nums`}>{value}</span>
                </div>
              ))}
            </div>

            <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:scale-[1.01] hover:shadow-md transition-all duration-200">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 8v4M12 16h.01"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Key Thresholds 2026-27</p>
              </div>
              {[
                { label: "Annual exempt amount", value: formatGBP(annualExemption) },
                { label: "Shares CGT (basic rate)", value: `${Math.round(CGT_RATES.basicRate * 100)}%` },
                { label: "Property CGT (basic rate)", value: `${Math.round((CGT_RATES.basicRate + CGT_RATES.propertyAdditional) * 100)}%` },
                { label: "BADR lifetime limit", value: formatGBP(CGT_RATES.badrLifetimeLimit), color: "text-[var(--color-success)]" },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                  <span className="text-xs text-[var(--color-text-secondary)]">{label}</span>
                  <span className={`text-xs ${color || 'font-semibold text-[var(--color-text-primary)]'} tabular-nums`}>{value}</span>
                </div>
              ))}
            </div>

            {assetType === "property" && (
              <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4">
                <div className="flex items-start gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)] mt-0.5 flex-shrink-0">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 8v4M12 16h.01"/>
                  </svg>
                  <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                    <strong>Note:</strong> CGT on residential property is due within 60 days of completion. Use HMRC's CGT real-time service (CRTS) to report and pay.
                  </p>
                </div>
              </div>
            )}
          </>
        }
      />

      <div className="border-t border-[var(--color-primary)]/10 pt-8">
        <h3 className="font-serif text-xl text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--color-text-primary)] flex-shrink-0">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 8v4M12 16h.01"/>
          </svg>
          Understanding CGT Reliefs
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { title: "Private Residence Relief", body: "If the property was your main home throughout ownership, you may get full CGT relief. Partial relief applies if you let part of the property or had multiple homes." },
            { title: "Letting Relief", body: `If you let a property that was once your main home, you can claim letting relief up to ${formatGBP(CGT_RATES.lettingReliefMax)}. Requires a valid residence election with HMRC.` },
            { title: "Right-to-Buy", body: "If you bought under right-to-buy, the discount received is deducted from your gain. The original purchase price already reflects this benefit." },
            { title: "Business Asset Disposal Relief", body: `BADR (formerly Entrepreneurs' Relief) gives a ${Math.round(CGT_RATES.badrRate * 100)}% CGT rate on qualifying business asset disposals. ${formatGBP(CGT_RATES.badrLifetimeLimit)} lifetime limit applies.` },
          ].map(({ title, body }) => (
            <div key={title} className="bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-5 hover:bg-[var(--color-primary)]/10 hover:scale-[1.02] hover:shadow-md transition-all duration-200">
              <h4 className="font-semibold text-sm text-[var(--color-text-primary)] mb-2">{title}</h4>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
