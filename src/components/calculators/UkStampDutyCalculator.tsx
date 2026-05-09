"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { STAMP_DUTY_RATES, computeStampDuty } from "@/lib/uk-tax-data";

type Country = "england" | "scotland" | "wales" | "northern_ireland";

const COUNTRY_OPTIONS: { value: Country; label: string }[] = [
  { value: "england", label: "England & Wales" },
  { value: "scotland", label: "Scotland (LBTT)" },
  { value: "wales", label: "Wales (WLT)" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

// Scotland LBTT rates 2024-25
const LBTT_RATES = {
  nilRateThreshold: 145000,
  starterRate: 0.02,
  starterThreshold: 175000,
  basicRate: 0.05,
  higherRate: 0.10,
  higherThreshold: 250000,
  additionalRate: 0.12,
};

function computeLBTT(price: number, isFirstTimeBuyer: boolean = false): number {
  if (price <= LBTT_RATES.nilRateThreshold) return 0;
  let tax = 0;
  const taxable = price - LBTT_RATES.nilRateThreshold;
  if (taxable <= 0) return 0;

  if (taxable <= LBTT_RATES.starterThreshold - LBTT_RATES.nilRateThreshold) {
    tax = taxable * LBTT_RATES.starterRate;
  } else {
    tax = (LBTT_RATES.starterThreshold - LBTT_RATES.nilRateThreshold) * LBTT_RATES.starterRate;
    const remaining = taxable - (LBTT_RATES.starterThreshold - LBTT_RATES.nilRateThreshold);
    if (remaining <= LBTT_RATES.higherThreshold - LBTT_RATES.starterThreshold) {
      tax += remaining * LBTT_RATES.basicRate;
    } else {
      tax += (LBTT_RATES.higherThreshold - LBTT_RATES.starterThreshold) * LBTT_RATES.basicRate;
      const aboveHigher = remaining - (LBTT_RATES.higherThreshold - LBTT_RATES.starterThreshold);
      tax += aboveHigher * LBTT_RATES.higherRate;
    }
  }
  return tax;
}

// Wales WLT rates 2024-25
const WLT_RATES = {
  nilRateThreshold: 225000,
  standardRate: 0.06,
  higherRate: 0.075,
  higherThreshold: 400000,
  additionalRate: 0.10,
};

function computeWLT(price: number): number {
  if (price <= WLT_RATES.nilRateThreshold) return 0;
  const taxable = price - WLT_RATES.nilRateThreshold;
  if (taxable <= WLT_RATES.higherThreshold - WLT_RATES.nilRateThreshold) {
    return taxable * WLT_RATES.standardRate;
  }
  const standardAmount = (WLT_RATES.higherThreshold - WLT_RATES.nilRateThreshold) * WLT_RATES.standardRate;
  const remaining = taxable - (WLT_RATES.higherThreshold - WLT_RATES.nilRateThreshold);
  if (remaining <= 1500000 - WLT_RATES.higherThreshold) {
    return standardAmount + remaining * WLT_RATES.higherRate;
  }
  return standardAmount + 1500000 * WLT_RATES.higherRate + (remaining - 1500000) * WLT_RATES.additionalRate;
}

// Northern Ireland SDLT (same as England)
const NI_SDLT_RATES = STAMP_DUTY_RATES;

export function UkStampDutyCalculator() {
  const [propertyPrice, setPropertyPrice] = useState(350000);
  const [isFirstTimeBuyer, setIsFirstTimeBuyer] = useState(true);
  const [isAdditionalProperty, setIsAdditionalProperty] = useState(false);
  const [country, setCountry] = useState<Country>("england");

  const surcharge = isAdditionalProperty ? NI_SDLT_RATES.surchargeRate : 0;

  let stampDuty = 0;
  let effectiveRate = 0;
  let breakdown: { label: string; amount: number }[] = [];

  if (country === "scotland") {
    stampDuty = computeLBTT(propertyPrice, isFirstTimeBuyer);
    effectiveRate = propertyPrice > 0 ? stampDuty / propertyPrice : 0;
  } else if (country === "wales") {
    stampDuty = computeWLT(propertyPrice);
    effectiveRate = propertyPrice > 0 ? stampDuty / propertyPrice : 0;
  } else {
    // England, Wales (same), Northern Ireland
    stampDuty = computeStampDuty(propertyPrice, isFirstTimeBuyer);

    if (isAdditionalProperty && propertyPrice > NI_SDLT_RATES.nilRateThreshold) {
      const baseSDLT = stampDuty;
      const surchargeAmount = (propertyPrice - NI_SDLT_RATES.nilRateThreshold) * surcharge;
      stampDuty = baseSDLT + surchargeAmount;
    }

    effectiveRate = propertyPrice > 0 ? stampDuty / propertyPrice : 0;

    // Build breakdown for England/NI
    if (propertyPrice > 0) {
      if (isFirstTimeBuyer && propertyPrice <= 625000) {
        if (propertyPrice <= NI_SDLT_RATES.firstTimeBuyerThreshold) {
          breakdown.push({ label: "First-time buyer nil rate", amount: 0 });
        } else {
          breakdown.push({ label: "First-time buyer (5%)", amount: (propertyPrice - NI_SDLT_RATES.firstTimeBuyerThreshold) * 0.05 });
        }
      } else {
        if (propertyPrice <= NI_SDLT_RATES.nilRateThreshold) {
          breakdown.push({ label: "Nil rate", amount: 0 });
        } else if (propertyPrice <= NI_SDLT_RATES.lowerRateThreshold) {
          breakdown.push({ label: `${NI_SDLT_RATES.nilRateThreshold.toLocaleString()} nil rate`, amount: 0 });
          breakdown.push({ label: `Next ${(NI_SDLT_RATES.lowerRateThreshold - NI_SDLT_RATES.nilRateThreshold).toLocaleString()} at 2%`, amount: (propertyPrice - NI_SDLT_RATES.nilRateThreshold) * 0.02 });
        } else if (propertyPrice <= NI_SDLT_RATES.higherRateThreshold) {
          breakdown.push({ label: `Nil rate`, amount: 0 });
          breakdown.push({ label: `£125k-£250k at 2%`, amount: 2500 });
          breakdown.push({ label: `£250k-£925k at 5%`, amount: (propertyPrice - NI_SDLT_RATES.lowerRateThreshold) * 0.05 });
        } else if (propertyPrice <= NI_SDLT_RATES.additionalHigherThreshold) {
          breakdown.push({ label: `Nil rate`, amount: 0 });
          breakdown.push({ label: `£125k-£250k at 2%`, amount: 2500 });
          breakdown.push({ label: `£250k-£925k at 5%`, amount: 37500 });
          breakdown.push({ label: `£925k-£1.5m at 10%`, amount: (propertyPrice - NI_SDLT_RATES.higherRateThreshold) * 0.10 });
        } else {
          breakdown.push({ label: `Nil rate`, amount: 0 });
          breakdown.push({ label: `£125k-£250k at 2%`, amount: 2500 });
          breakdown.push({ label: `£250k-£925k at 5%`, amount: 37500 });
          breakdown.push({ label: `£925k-£1.5m at 10%`, amount: 57500 });
          breakdown.push({ label: `Above £1.5m at 12%`, amount: (propertyPrice - NI_SDLT_RATES.additionalHigherThreshold) * 0.12 });
        }
      }
      if (isAdditionalProperty && propertyPrice > NI_SDLT_RATES.nilRateThreshold) {
        breakdown.push({ label: `Additional property surcharge (3%)`, amount: (propertyPrice - NI_SDLT_RATES.nilRateThreshold) * 0.03 });
      }
    }
  }

  const monthlyMortgage = propertyPrice * 0.95 / 300; // Approx 95% LTV, 25yr term at 5%

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-accent/10 p-6 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-28 h-28 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shadow-sm border border-primary/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-0.5">Property Purchase</p>
            <h2 className="font-serif text-2xl text-primary">Stamp Duty Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Calculate SDLT, LBTT, or WLT for UK property purchases</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          {/* Country */}
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <SelectField
              label="Country"
              value={country}
              onChange={(e) => setCountry(e.target.value as Country)}
              options={COUNTRY_OPTIONS}
            />
          </div>

          {/* Property price */}
          <div className="animate-slide-up" style={{ animationDelay: '75ms' }}>
            <SliderInput
              label="Property purchase price"
              value={propertyPrice}
              onChange={(v) => setPropertyPrice(Math.max(0, v))}
              min={50000}
              max={3000000}
              step={5000}
              formatValue={(v) => formatGBP(v)}
            />
          </div>

          {/* Toggle options */}
          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFirstTimeBuyer}
                  onChange={(e) => setIsFirstTimeBuyer(e.target.checked)}
                  className="rounded border-primary/30 text-primary focus:ring-primary"
                />
                <span className="text-sm text-primary">First-time buyer</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAdditionalProperty}
                  onChange={(e) => setIsAdditionalProperty(e.target.checked)}
                  className="rounded border-primary/30 text-primary focus:ring-primary"
                />
                <span className="text-sm text-primary">Additional property</span>
              </label>
            </div>
          </div>

          {/* Rate summary */}
          <div className="bg-amber-50/80 border border-amber-200/60 rounded-card p-4 animate-slide-up hover:bg-amber-100 hover:border-amber-400 hover:shadow-md transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>2024-25 rates:</strong> England & NI: nil rate up to {formatGBP(NI_SDLT_RATES.nilRateThreshold)}, then 2%/5%/10%/12%. Scotland (LBTT): nil rate up to {formatGBP(LBTT_RATES.nilRateThreshold)}. Wales (WLT): nil rate up to {formatGBP(WLT_RATES.nilRateThreshold)}. Additional property: 3% surcharge across all UK nations.
                {isFirstTimeBuyer && propertyPrice <= 625000 && ` First-time buyer relief: nil rate up to ${formatGBP(NI_SDLT_RATES.firstTimeBuyerThreshold)} for properties up to ${formatGBP(625000)}.`}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {/* Main result */}
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label={`Stamp Duty / ${country === "scotland" ? "LBTT" : country === "wales" ? "WLT" : "SDLT"}`}
              value={formatGBP(Math.round(stampDuty))}
              sublabel={`${country === "england" ? "England & Wales" : country === "scotland" ? "Scotland" : country === "wales" ? "Wales" : "Northern Ireland"} — ${(effectiveRate * 100).toFixed(2)}% effective rate`}
              variant="primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 animate-slide-up" style={{ animationDelay: '100ms' }}>
            <ResultCard
              label="Due on purchase"
              value={formatGBP(Math.round(stampDuty))}
              sublabel="One-off payment"
              variant="neutral"
            />
            <ResultCard
              label="Added to deposit"
              value={formatGBP(Math.round(monthlyMortgage * 0))}
              sublabel="N/A"
              variant="neutral"
            />
          </div>

          {/* Breakdown */}
          {breakdown.length > 0 && (
            <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '150ms' }}>
              <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Breakdown</p>
              </div>
              {breakdown.map((item, i) => (
                <div key={i} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">{item.label}</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(item.amount))}</span>
                </div>
              ))}
              <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Total</span>
                <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(stampDuty))}</span>
              </div>
            </div>
          )}

          {/* First-time buyer relief notice */}
          {isFirstTimeBuyer && propertyPrice > 625000 && country !== "scotland" && country !== "wales" && (
            <div className="bg-amber-50 border border-amber-200 rounded-card p-4 animate-slide-up" style={{ animationDelay: '175ms' }}>
              <p className="text-xs text-amber-800">
                <strong>First-time buyer relief:</strong> Not available above {formatGBP(625000)}. Standard rates apply from {formatGBP(625001)}.
              </p>
            </div>
          )}

          {/* Country comparison */}
          {propertyPrice > 0 && (country === "england" || country === "wales" || country === "northern_ireland") && (
            <div className="rounded-card border border-primary/10 bg-surface p-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
              <p className="text-xs uppercase tracking-wider text-secondary font-medium mb-2">Compare all nations at {formatGBP(propertyPrice)}</p>
              <div className="space-y-1.5">
                {[
                  { label: "England & Wales (SDLT)", duty: computeStampDuty(propertyPrice, isFirstTimeBuyer) + (isAdditionalProperty ? (propertyPrice - NI_SDLT_RATES.nilRateThreshold) * 0.03 : 0) },
                  { label: "Scotland (LBTT)", duty: computeLBTT(propertyPrice, isFirstTimeBuyer) + (isAdditionalProperty ? propertyPrice * 0.03 : 0) },
                  { label: "Wales (WLT)", duty: computeWLT(propertyPrice) + (isAdditionalProperty ? propertyPrice * 0.03 : 0) },
                  { label: "N. Ireland (SDLT)", duty: computeStampDuty(propertyPrice, isFirstTimeBuyer) + (isAdditionalProperty ? (propertyPrice - NI_SDLT_RATES.nilRateThreshold) * 0.03 : 0) },
                ].map(({ label, duty }) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-xs text-secondary">{label}</span>
                    <span className="text-xs font-semibold text-primary tabular-nums">{formatGBP(Math.round(duty))}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
