"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { CGT_RATES } from "@/lib/uk-tax-data";

const ASSET_TYPE_OPTIONS = [
  { value: "shares", label: "Shares / quoted securities" },
  { value: "property", label: "Residential property" },
  { value: "crypto", label: "Crypto assets" },
  { value: "business", label: "Business assets (BADR)" },
  { value: "other", label: "Other assets" },
];

const RESIDENCE_RELIEF_OPTIONS = [
  { value: "none", label: "No private residence relief" },
  { value: "full", label: "Full relief (main home)" },
  { value: "partial", label: "Partial relief (multi-home)" },
];

const INCOME_TAX_BAND_OPTIONS = [
  { value: "basic", label: "Basic rate (20%)" },
  { value: "higher", label: "Higher rate (40%)" },
  { value: "additional", label: "Additional rate (45%)" },
];

export function UkCapitalGainsTaxCalculator() {
  // Core inputs
  const [proceeds, setProceeds] = useState(250000);
  const [cost, setCost] = useState(150000);
  const [assetType, setAssetType] = useState<string>("property");
  const [incomeTaxBand, setIncomeTaxBand] = useState<string>("higher");

  // Exemptions and reliefs
  const [annualGainUsed, setAnnualGainUsed] = useState(0);
  const [residenceRelief, setResidenceRelief] = useState<string>("none");
  const [residenceReliefAmount, setResidenceReliefAmount] = useState(0);
  const [hasLetPropertyElection, setHasLetPropertyElection] = useState(false);
  const [isRightToBuy, setIsRightToBuy] = useState(false);
  const [rightToBuyDiscount, setRightToBuyDiscount] = useState(0);
  const [claimsBADR, setClaimsBADR] = useState(false);
  const [badgerQualifyingPeriod, setBadgerQualifyingPeriod] = useState(true);

  // Additional inputs
  const [allowableLosses, setAllowableLosses] = useState(0);
  const [previousYearLosses, setPreviousYearLosses] = useState(0);

  // Constants
  const annualExemption = CGT_RATES.annualExemption;

  // Calculate CGT rates based on asset type and income band
  const getCGTRates = () => {
    const isProperty = assetType === "property";
    const isBusiness = assetType === "business" && claimsBADR;

    // Business Asset Disposal Relief (BADR) - 10%
    if (isBusiness && badgerQualifyingPeriod) {
      return { basic: 0.10, higher: 0.10 };
    }

    // Property rates (higher than shares)
    if (isProperty) {
      switch (incomeTaxBand) {
        case "basic": return { basic: 0.18, higher: 0.18 };
        case "higher": return { basic: 0.24, higher: 0.24 };
        case "additional": return { basic: 0.28, higher: 0.28 };
      }
    }

    // Shares / other assets rates (lower)
    switch (incomeTaxBand) {
      case "basic": return { basic: 0.10, higher: 0.10 };
      case "higher": return { basic: 0.20, higher: 0.20 };
      case "additional": return { basic: 0.20, higher: 0.20 };
    }

    return { basic: 0.18, higher: 0.24 };
  };

  // Gross gain calculation
  let grossGain = Math.max(0, proceeds - cost);

  // Right-to-buy adjustment: if sold at discount, the discount is not a gain
  if (isRightToBuy && rightToBuyDiscount > 0) {
    // The discount received reduces the gain
    grossGain = Math.max(0, grossGain - rightToBuyDiscount);
  }

  // Private Residence Relief
  let prrAmount = 0;
  if (residenceRelief === "full") {
    prrAmount = grossGain; // Full relief = no CGT
    grossGain = 0;
  } else if (residenceRelief === "partial") {
    prrAmount = Math.min(residenceReliefAmount, grossGain);
    grossGain = Math.max(0, grossGain - prrAmount);
  }

  // Letting Relief (if property was let and main residence at some point)
  let lettingRelief = 0;
  if (hasLetPropertyElection && residenceRelief === "partial") {
    // Letting relief is the lower of: £40,000, the PRR amount, or the gain attributable to letting
    lettingRelief = Math.min(40000, prrAmount, grossGain);
    grossGain = Math.max(0, grossGain - lettingRelief);
  }

  // Annual exemption
  const remainingExemption = Math.max(0, annualExemption - annualGainUsed);
  const exemptionUsed = Math.min(grossGain, remainingExemption);
  const gainAfterExemption = Math.max(0, grossGain - exemptionUsed);

  // Allowable losses
  const currentYearLosses = Math.min(allowableLosses, gainAfterExemption);
  const gainAfterLosses = Math.max(0, gainAfterExemption - currentYearLosses);

  // Previous year losses: only offset gains ABOVE the annual exemption (not gains already sheltered by it).
  // When gains exceed the exemption: use min(previousYearLosses, excess over exemption).
  // When gains are at or below the exemption: no previous year losses can create or increase a loss.
  const previousYearLossUsed = gainAfterLosses > annualExemption
    ? Math.min(previousYearLosses, Math.max(0, gainAfterLosses - annualExemption))
    : 0;
  const gainAfterAllLosses = Math.max(0, gainAfterLosses - previousYearLossUsed);

  // Final taxable gain and CGT
  const { basic: cgtRate } = getCGTRates();
  const taxableGain = gainAfterAllLosses;
  const cgt = taxableGain * cgtRate;
  // Net proceeds = original cost returned + any gain after tax (proceeds - cost - CGT)
  const netProceeds = proceeds - cost - cgt;

  return (
    <div className="flex flex-col gap-10">
      {/* Enhanced header */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-6 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-16 h-16 bg-primary/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center shadow-sm border border-primary/10">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>
              <polyline points="16 7 22 7 22 13"/>
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-0.5">UK Capital Gains Tax</p>
            <h2 className="font-serif text-2xl text-primary">Capital Gains Tax Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Calculate CGT on asset disposals with reliefs and exemptions</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          {/* Sale Details */}
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <InputField
              label="Sale proceeds (what you sold for)"
              prefix="£"
              value={proceeds > 0 ? proceeds.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setProceeds(validateCurrency(Number(raw) || 0));
              }}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <InputField
              label="Original cost (what you paid)"
              prefix="£"
              value={cost > 0 ? cost.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setCost(validateCurrency(Number(raw) || 0));
              }}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
            <SelectField
              label="Asset type"
              value={assetType}
              onChange={(e) => setAssetType(e.target.value)}
              options={ASSET_TYPE_OPTIONS}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
            <SelectField
              label="Your income tax band"
              value={incomeTaxBand}
              onChange={(e) => setIncomeTaxBand(e.target.value)}
              options={INCOME_TAX_BAND_OPTIONS}
            />
          </div>

          {/* Property-specific options */}
          {assetType === "property" && (
            <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-5" style={{ animationDelay: '250ms' }}>
              <p className="text-xs uppercase tracking-wider text-primary font-medium mb-4">Property-Specific Options</p>

              <div className="flex flex-col gap-4">
                <SelectField
                  label="Private Residence Relief"
                  value={residenceRelief}
                  onChange={(e) => setResidenceRelief(e.target.value)}
                  options={RESIDENCE_RELIEF_OPTIONS}
                />

                {residenceRelief === "partial" && (
                  <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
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
                  </div>
                )}

                <div className="flex items-center gap-3 p-3 bg-amber-50/50 border border-amber-200 rounded-lg">
                  <input
                    type="checkbox"
                    id="hasLetPropertyElection"
                    checked={hasLetPropertyElection}
                    onChange={(e) => setHasLetPropertyElection(e.target.checked)}
                    className="w-4 h-4 rounded border-amber-400 text-primary focus:ring-primary"
                  />
                  <label htmlFor="hasLetPropertyElection" className="text-sm text-amber-900 cursor-pointer">
                    <strong>Let Property Election:</strong> Elected to treat property as main residence while letting
                  </label>
                </div>

                <div className="flex items-center gap-3 p-3 bg-blue-50/50 border border-blue-200 rounded-lg">
                  <input
                    type="checkbox"
                    id="isRightToBuy"
                    checked={isRightToBuy}
                    onChange={(e) => setIsRightToBuy(e.target.checked)}
                    className="w-4 h-4 rounded border-blue-400 text-primary focus:ring-primary"
                  />
                  <label htmlFor="isRightToBuy" className="text-sm text-blue-900 cursor-pointer">
                    <strong>Right-to-Buy:</strong> Property purchased under right-to-buy scheme
                  </label>
                </div>

                {isRightToBuy && (
                  <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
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
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Business Asset Disposal Relief */}
          {assetType === "business" && (
            <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-5" style={{ animationDelay: '250ms' }}>
              <p className="text-xs uppercase tracking-wider text-primary font-medium mb-4">Business Asset Disposal Relief (BADR)</p>

              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3 p-3 bg-emerald-50/50 border border-emerald-200 rounded-lg">
                  <input
                    type="checkbox"
                    id="claimsBADR"
                    checked={claimsBADR}
                    onChange={(e) => setClaimsBADR(e.target.checked)}
                    className="w-4 h-4 rounded border-emerald-400 text-primary focus:ring-primary"
                  />
                  <label htmlFor="claimsBADR" className="text-sm text-emerald-900 cursor-pointer">
                    <strong>Claim BADR (formerly Entrepreneurs' Relief):</strong> 10% CGT rate on qualifying business disposals
                  </label>
                </div>

                {claimsBADR && (
                  <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
                    <div className="flex items-center gap-3 p-3 bg-emerald-50/50 border border-emerald-200 rounded-lg">
                      <input
                        type="checkbox"
                        id="badgerQualifyingPeriod"
                        checked={badgerQualifyingPeriod}
                        onChange={(e) => setBadgerQualifyingPeriod(e.target.checked)}
                        className="w-4 h-4 rounded border-emerald-400 text-primary focus:ring-primary"
                      />
                      <label htmlFor="badgerQualifyingPeriod" className="text-sm text-emerald-900 cursor-pointer">
                        Held qualifying business for 2+ years
                      </label>
                    </div>

                    {!badgerQualifyingPeriod && (
                      <p className="text-xs text-amber-800 mt-2 p-2 bg-amber-50 rounded border border-amber-200">
                        BADR requires 2 years of qualifying ownership. You may not get the reduced rate.
                      </p>
                    )}
                  </div>
                )}

                <p className="text-xs text-secondary leading-relaxed">
                  BADR reduces CGT to 10% on qualifying business asset disposals, up to a lifetime limit of £1 million.
                </p>
              </div>
            </div>
          )}

          {/* Annual Exemption */}
          <div className="animate-slide-up" style={{ animationDelay: '300ms' }}>
            <InputField
              label="CGT exemption already used this year"
              prefix="£"
              value={annualGainUsed > 0 ? annualGainUsed.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                // Validate currency first (handles NaN/non-finite), then clamp to exemption limit
                const validated = validateCurrency(Number(raw));
                setAnnualGainUsed(Math.min(annualExemption, validated));
              }}
              helper={`Annual exemption: £${annualExemption.toLocaleString()}. ${remainingExemption > 0 ? `${formatGBP(remainingExemption)} remaining.` : "Fully used."}`}
            />
          </div>

          {/* Allowable Losses */}
          <div className="animate-slide-up" style={{ animationDelay: '350ms' }}>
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
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '400ms' }}>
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
          </div>

          {/* Info boxes */}
          {(prrAmount > 0 || lettingRelief > 0) && (
            <div className="animate-slide-up bg-green-50 border border-green-300 rounded-card p-4" style={{ animationDelay: '450ms' }}>
              <div className="flex items-start gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600 mt-0.5 flex-shrink-0">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <div className="text-xs text-green-800 leading-relaxed">
                  {prrAmount > 0 && (
                    <p><strong>Private Residence Relief:</strong> {formatGBP(prrAmount)} of your gain is sheltered from CGT.</p>
                  )}
                  {lettingRelief > 0 && (
                    <p className="mt-1"><strong>Letting Relief:</strong> Additional {formatGBP(lettingRelief)} relief applied.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {isRightToBuy && rightToBuyDiscount > 0 && (
            <div className="animate-slide-up bg-blue-50 border border-blue-300 rounded-card p-4" style={{ animationDelay: '450ms' }}>
              <div className="flex items-start gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-600 mt-0.5 flex-shrink-0">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="8" x2="12" y2="12"/>
                  <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <p className="text-xs text-blue-800 leading-relaxed">
                  <strong>Right-to-Buy:</strong> The {formatGBP(rightToBuyDiscount)} discount reduces your chargeable gain. The full gain calculation is still shown for transparency.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up hover:scale-[1.02] transition-transform duration-200" style={{ animationDelay: '0ms' }}>
            <ResultCard
              label="Estimated CGT"
              value={formatGBP(Math.round(cgt))}
              sublabel={taxableGain > 0 ? `${(cgtRate * 100).toFixed(0)}% rate on ${formatGBP(Math.round(taxableGain))}` : "No CGT liability"}
              variant={cgt > 0 ? "primary" : "accent"}
            />
          </div>

          {cgt > 0 && (
            <div className="animate-slide-up hover:scale-[1.02] transition-transform duration-200" style={{ animationDelay: '50ms' }}>
              <ResultCard
                label="Net After Tax"
                value={formatGBP(Math.round(netProceeds))}
                sublabel={`Sale proceeds minus CGT`}
                variant="neutral"
              />
            </div>
          )}

          <div className="animate-slide-up rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:scale-[1.01] hover:shadow-md transition-all duration-200" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Gain Calculation</p>
            </div>

            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-sm text-secondary">Sale proceeds</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(proceeds)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-sm text-secondary">Original cost</span>
              <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(cost)}</span>
            </div>

            {isRightToBuy && rightToBuyDiscount > 0 && (
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                <span className="text-sm text-blue-600">Right-to-buy discount</span>
                <span className="text-sm font-semibold text-blue-600 tabular-nums">-{formatGBP(rightToBuyDiscount)}</span>
              </div>
            )}

            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-sm text-secondary">Gross gain</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(grossGain))}</span>
            </div>

            {prrAmount > 0 && (
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                <span className="text-sm text-green-600">Private Residence Relief</span>
                <span className="text-sm font-semibold text-green-600 tabular-nums">-{formatGBP(prrAmount)}</span>
              </div>
            )}

            {lettingRelief > 0 && (
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                <span className="text-sm text-green-600">Letting Relief</span>
                <span className="text-sm font-semibold text-green-600 tabular-nums">-{formatGBP(lettingRelief)}</span>
              </div>
            )}

            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-sm text-secondary">Annual exemption used</span>
              <span className="text-sm font-semibold text-green-600 tabular-nums">-{formatGBP(exemptionUsed)}</span>
            </div>

            {currentYearLosses > 0 && (
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                <span className="text-sm text-red-600">Current year losses</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP(currentYearLosses)}</span>
              </div>
            )}

            {previousYearLossUsed > 0 && (
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                <span className="text-sm text-red-600">Brought-forward losses</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP(previousYearLossUsed)}</span>
              </div>
            )}

            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Taxable gain</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(taxableGain))}</span>
            </div>
          </div>

          <div className="animate-slide-up rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:scale-[1.01] hover:shadow-md transition-all duration-200" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <line x1="3" y1="9" x2="21" y2="9"/>
                <line x1="9" y1="21" x2="9" y2="9"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">CGT Rate Applied</p>
            </div>

            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-sm text-secondary">Asset type</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {assetType === "business" && claimsBADR ? "Business (BADR)" :
                 assetType === "property" ? "Residential property" :
                 assetType === "shares" ? "Shares" :
                 assetType === "crypto" ? "Crypto" : "Other"}
              </span>
            </div>

            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-sm text-secondary">Income tax band</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {incomeTaxBand === "basic" ? "Basic" : incomeTaxBand === "higher" ? "Higher" : "Additional"}
              </span>
            </div>

            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-sm text-secondary">Effective CGT rate</span>
              <span className="text-sm font-bold text-primary tabular-nums">{(cgtRate * 100).toFixed(0)}%</span>
            </div>
          </div>

          <div className="animate-slide-up rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:scale-[1.01] hover:shadow-md transition-all duration-200" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Key Thresholds 2024-25</p>
            </div>

            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-xs text-secondary">Annual exempt amount</span>
              <span className="text-xs font-semibold text-primary tabular-nums">{formatGBP(annualExemption)}</span>
            </div>

            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-xs text-secondary">Shares CGT (basic rate)</span>
              <span className="text-xs font-semibold text-primary tabular-nums">10%</span>
            </div>

            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-xs text-secondary">Property CGT (basic rate)</span>
              <span className="text-xs font-semibold text-primary tabular-nums">18%</span>
            </div>

            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-xs text-secondary">BADR lifetime limit</span>
              <span className="text-xs font-semibold text-emerald-600 tabular-nums">£1 million</span>
            </div>
          </div>

          {assetType === "property" && (
            <div className="animate-slide-up bg-amber-50/80 border border-amber-200/60 rounded-card p-4" style={{ animationDelay: '250ms' }}>
              <div className="flex items-start gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 8v4M12 16h.01"/>
                </svg>
                <p className="text-xs text-amber-800 leading-relaxed">
                  <strong>Note:</strong> CGT on residential property is due within 60 days of completion. Use HMRC's CGT real-time service (CRTS) to report and pay.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reference section */}
      <div className="border-t border-primary/10 pt-8">
        <h3 className="font-serif text-xl text-primary mb-4 flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary flex-shrink-0">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 8v4M12 16h.01"/>
          </svg>
          Understanding CGT Reliefs
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-surface to-primary/5 border border-primary/20 rounded-card p-5 hover:bg-primary/10 hover:scale-[1.02] hover:shadow-md transition-all duration-200">
            <h4 className="font-semibold text-sm text-primary mb-2">Private Residence Relief</h4>
            <p className="text-xs text-secondary leading-relaxed">
              If the property was your main home throughout ownership, you may get full CGT relief. Partial relief applies if you let part of the property or had multiple homes.
            </p>
          </div>

          <div className="bg-gradient-to-br from-surface to-primary/5 border border-primary/20 rounded-card p-5 hover:bg-primary/10 hover:scale-[1.02] hover:shadow-md transition-all duration-200">
            <h4 className="font-semibold text-sm text-primary mb-2">Letting Relief</h4>
            <p className="text-xs text-secondary leading-relaxed">
              If you let a property that was once your main home, you can claim letting relief up to £40,000. Requires a valid "residence election" with HMRC.
            </p>
          </div>

          <div className="bg-gradient-to-br from-surface to-primary/5 border border-primary/20 rounded-card p-5 hover:bg-primary/10 hover:scale-[1.02] hover:shadow-md transition-all duration-200">
            <h4 className="font-semibold text-sm text-primary mb-2">Right-to-Buy</h4>
            <p className="text-xs text-secondary leading-relaxed">
              If you bought under right-to-buy, the discount received is deducted from your gain. The original purchase price already reflects this benefit.
            </p>
          </div>

          <div className="bg-gradient-to-br from-surface to-primary/5 border border-primary/20 rounded-card p-5 hover:bg-primary/10 hover:scale-[1.02] hover:shadow-md transition-all duration-200">
            <h4 className="font-semibold text-sm text-primary mb-2">Business Asset Disposal Relief</h4>
            <p className="text-xs text-secondary leading-relaxed">
              BADR (formerly Entrepreneurs' Relief) gives a 10% CGT rate on qualifying business asset disposals. £1 million lifetime limit applies.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}