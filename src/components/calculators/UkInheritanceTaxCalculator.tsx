"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { INHERITANCE_TAX } from "@/lib/uk-tax-data";
import { validateCurrency, clampNumber } from "@/lib/validation";

const GIFT_TIMING_OPTIONS = [
  { value: "none", label: "No gifts in last 7 years" },
  { value: "3_4", label: "3-4 years before death" },
  { value: "4_5", label: "4-5 years before death" },
  { value: "5_6", label: "5-6 years before death" },
  { value: "6_7", label: "6-7 years before death" },
];

const GIFT_TIMING_VALUES = GIFT_TIMING_OPTIONS.map((o) => o.value);

const INITIAL = {
  estateValue: 700000,
  giftsInLast7Years: 0,
  giftTiming: "none" as keyof typeof INHERITANCE_TAX.taperThresholds | "none",
  annualGiftsFromIncome: 0,
  charityPercentage: 0,
  spouseExemption: true,
  residenceNilRateBandUsed: 0,
};

export function UkInheritanceTaxCalculator() {
  const [inputs, setInputs] = useState(INITIAL);

  const update = <K extends keyof typeof INITIAL>(
    key: K,
    value: (typeof INITIAL)[K]
  ) => setInputs((prev) => ({ ...prev, [key]: value }));

  // Calculate nil-rate band usage
  const nilRateBand = INHERITANCE_TAX.nilRateBand;
  const residenceNilRateBand = INHERITANCE_TAX.residenceNilRateBand;
  // Spouse exemption: if true, unused nil-rate band transfers to surviving spouse (effectively doubles the nil-rate band)
  const effectiveNilRateBand = inputs.spouseExemption ? nilRateBand * 2 : nilRateBand;
  const totalNilRateBand = effectiveNilRateBand + Math.min(inputs.residenceNilRateBandUsed, residenceNilRateBand);

  // Apply charity deduction BEFORE nil-rate band (charity reduces the gross estate)
  const charityAmount = (inputs.charityPercentage / 100) * inputs.estateValue;
  const usesReducedRate = inputs.charityPercentage >= 10;
  const ihtRate = usesReducedRate ? INHERITANCE_TAX.reducedRate : INHERITANCE_TAX.taxRate;

  // Charity deduction applied to gross estate first, then nil-rate band applied to remainder
  const estateAfterCharity = Math.max(0, inputs.estateValue - charityAmount);
  let taxableEstate = Math.max(0, estateAfterCharity - totalNilRateBand);

  // Apply gift exemptions and taper
  // Taper reduces the IHT rate on gifts, so tax = gift * standard_rate * taper_percentage
  // E.g., gift of £100k made 3-4 years before death: £100k * 40% * 20% = £8,000
  let giftTax = 0;
  const exemptGifts = inputs.annualGiftsFromIncome; // Normal expenditure from income is exempt
  const chargeableGifts = Math.max(0, inputs.giftsInLast7Years - exemptGifts);

  if (chargeableGifts > 0 && inputs.giftTiming !== "none") {
    const taperRate = INHERITANCE_TAX.taperThresholds[inputs.giftTiming as keyof typeof INHERITANCE_TAX.taperThresholds];
    giftTax = chargeableGifts * INHERITANCE_TAX.taxRate * taperRate;
  }

  // Total IHT calculation:
  // - Estate IHT: taxableEstate * ihtRate (charity already deducted from gross estate)
  // - Gift IHT: giftTax (already includes taper: chargeableGifts * taxRate * taperRate)
  const estateIHT = taxableEstate * ihtRate;
  const totalIHT = estateIHT + giftTax;

  // Effective IHT rate
  const effectiveRate = inputs.estateValue > 0 ? totalIHT / inputs.estateValue : 0;

  return (
    <div className="flex flex-col gap-10">
      {/* Enhanced header with gradient */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-6 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-16 h-16 bg-primary/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center shadow-sm border border-primary/10">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-0.5">Estate Planning</p>
            <h2 className="font-serif text-2xl text-primary">Inheritance Tax Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Estimate Inheritance Tax on your estate and explore reliefs</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <InputField
              label="Total estate value"
              prefix="£"
              value={inputs.estateValue > 0 ? inputs.estateValue.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                const num = validateCurrency(Number(raw) || 0, 50000000);
                update("estateValue", num);
              }}
              helper="Total value of all assets at death"
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <SliderInput
              label="Residence nil-rate band used"
              value={inputs.residenceNilRateBandUsed}
              onChange={(v) => update("residenceNilRateBandUsed", clampNumber(v, 0, 175000))}
              min={0}
              max={175000}
              step={5000}
              formatValue={(v) => `£${v.toLocaleString()}`}
              helper="If passing a home to direct descendants, you may get an additional £175k nil-rate band"
            />
          </div>

          <div className="animate-slide-up bg-primary/5 border border-primary/20 rounded-card p-4 hover:shadow-md hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2 mb-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <line x1="3" y1="9" x2="21" y2="9"/>
                <line x1="9" y1="21" x2="9" y2="9"/>
              </svg>
              <p className="text-xs text-primary font-medium">Nil-Rate Band Summary</p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-xs text-secondary">Standard nil-rate band</span>
              <span className="text-xs font-semibold text-primary">{formatGBP(nilRateBand)}</span>
            </div>
            {inputs.spouseExemption && (
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                <span className="text-xs text-secondary">Spouse exemption (transferred NRB)</span>
                <span className="text-xs font-semibold text-green-700">+{formatGBP(nilRateBand)}</span>
              </div>
            )}
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-xs text-secondary">Residence nil-rate band</span>
              <span className="text-xs font-semibold text-primary">{formatGBP(Math.min(inputs.residenceNilRateBandUsed, residenceNilRateBand))}</span>
            </div>
            <div className="border-t border-primary/10 mt-2 pt-2 flex items-start justify-between gap-3">
              <span className="text-xs font-semibold text-primary">Total nil-rate band</span>
              <span className="text-xs font-bold text-primary">{formatGBP(totalNilRateBand)}</span>
            </div>
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
            <InputField
              label="Gifts made in last 7 years"
              prefix="£"
              value={inputs.giftsInLast7Years > 0 ? inputs.giftsInLast7Years.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                const num = validateCurrency(Number(raw) || 0, 10000000);
                update("giftsInLast7Years", num);
              }}
              helper="Potentially exempt transfers (PETs) made before death"
            />
          </div>

          {inputs.giftsInLast7Years > 0 && (
            <div className="animate-slide-up" style={{ animationDelay: '250ms' }}>
              <SelectField
                label="When were gifts made?"
                value={inputs.giftTiming}
                onChange={(e) => {
                  const safe = GIFT_TIMING_VALUES.includes(e.target.value) ? e.target.value : "none";
                  update("giftTiming", safe as typeof inputs.giftTiming);
                }}
                options={GIFT_TIMING_OPTIONS}
              />
            </div>
          )}

          <div className="animate-slide-up" style={{ animationDelay: '300ms' }}>
            <SliderInput
              label="Annual gifts from income"
              value={inputs.annualGiftsFromIncome}
              onChange={(v) => update("annualGiftsFromIncome", clampNumber(v, 0, 10000))}
              min={0}
              max={10000}
              step={500}
              formatValue={(v) => `£${v.toLocaleString()}/yr`}
              helper="Regular gifts from surplus income are usually exempt"
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '350ms' }}>
            <SliderInput
              label="Charitable donations"
              value={inputs.charityPercentage}
              onChange={(v) => update("charityPercentage", clampNumber(v, 0, 100))}
              min={0}
              max={100}
              step={1}
              formatValue={(v) => `${v}%`}
              helper={inputs.charityPercentage >= 10 ? "10%+ to charity = 36% IHT rate" : "Leave 10%+ to charity to reduce IHT to 36%"}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '375ms' }}>
            <div className="flex items-center gap-3 p-3 bg-primary/5 border border-primary/20 rounded-lg hover:shadow-sm hover:border-primary/30 transition-all duration-200">
              <input
                type="checkbox"
                id="spouseExemption"
                checked={inputs.spouseExemption}
                onChange={(e) => update("spouseExemption", e.target.checked)}
                className="w-4 h-4 rounded border-primary/40 text-primary focus:ring-primary"
              />
              <label htmlFor="spouseExemption" className="text-sm text-primary cursor-pointer">
                <strong>Spouse/civil partner exemption:</strong> Transfer unused nil-rate band to surviving spouse (doubles nil-rate band to £650,000)
              </label>
            </div>
          </div>
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label="Inheritance Tax Due"
              value={totalIHT > 0 ? formatGBP(Math.round(totalIHT)) : "Nil"}
              sublabel={totalIHT > 0 ? `${(effectiveRate * 100).toFixed(1)}% effective rate` : "Below nil-rate band"}
              variant={totalIHT > 0 ? "primary" : "accent"}
            />
          </div>

          {totalIHT > 0 && (
            <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
              <ResultCard
                label="Net Estate to Beneficiaries"
                value={formatGBP(Math.round(inputs.estateValue - totalIHT))}
                sublabel={`After IHT and exemptions`}
                variant="neutral"
              />
            </div>
          )}

          <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:shadow-md hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">
                Estate Breakdown
              </p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-sm text-secondary">Gross estate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(inputs.estateValue)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-sm text-secondary">Nil-rate band</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                -{formatGBP(totalNilRateBand)}
              </span>
            </div>
            {chargeableGifts > 0 && (
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                <span className="text-sm text-secondary">Chargeable gifts (tapered)</span>
                <span className="text-sm font-semibold text-amber-600 tabular-nums">
                  {formatGBP(chargeableGifts)} (taxed separately)
                </span>
              </div>
            )}
            {giftTax > 0 && (
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                <span className="text-sm text-secondary">Gift tax (tapered)</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">
                  +{formatGBP(Math.round(giftTax))}
                </span>
              </div>
            )}
            {charityAmount > 0 && (
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                <span className="text-sm text-secondary">Charity deduction</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  -{formatGBP(charityAmount)}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Taxable estate</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {formatGBP(Math.max(0, estateAfterCharity - totalNilRateBand))}
              </span>
            </div>
          </div>

          <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:shadow-md hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">
                IHT Rate Applied
              </p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-sm text-secondary">Standard rate (40%)</span>
              <span className="text-sm font-semibold text-primary">{usesReducedRate ? "No" : "Yes"}</span>
            </div>
            {usesReducedRate && (
              <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600 mt-0.5 flex-shrink-0">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                  <p className="text-xs text-green-800">
                    Reduced 36% rate applied because {inputs.charityPercentage}% goes to charity
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-2 hover:shadow-md hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">
                Key Exemptions
              </p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-xs text-secondary">Annual gift exemption</span>
              <span className="text-xs font-semibold text-primary">{formatGBP(INHERITANCE_TAX.annualExemption)}/yr</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-xs text-secondary">Small gifts (per person)</span>
              <span className="text-xs font-semibold text-primary">{formatGBP(INHERITANCE_TAX.smallGiftsExemption)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-xs text-secondary">Wedding gifts (child)</span>
              <span className="text-xs font-semibold text-primary">{formatGBP(INHERITANCE_TAX.weddingGifts.child)}</span>
            </div>
          </div>

          <div className="animate-slide-up bg-amber-50/80 border border-amber-200/60 rounded-card p-4 hover:bg-amber-50 hover:border-amber-300 transition-colors duration-300" style={{ animationDelay: '300ms' }}>
            <div className="flex items-start gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Note:</strong> The nil-rate band (£325,000) has been frozen since 2009 and will remain at this level until April 2028, meaning more estates are likely to fall into IHT.
            </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}