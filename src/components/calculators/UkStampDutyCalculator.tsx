"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { STAMP_DUTY_RATES, computeStampDuty } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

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

  // API result state
  const [apiResult, setApiResult] = useState<{
    stampDuty: number; effectiveRate: number; breakdown: { label: string; amount: number }[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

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

  // Use API result when available, fall back to client computation
  const displayStampDuty = apiResult?.stampDuty ?? stampDuty;
  const displayEffectiveRate = apiResult?.effectiveRate ?? effectiveRate;
  const displayBreakdown = apiResult?.breakdown ?? breakdown;

  const resultsSummary = `Price: ${formatGBP(propertyPrice)} | ${country} | ${isFirstTimeBuyer ? "First-time buyer" : "Not first-time buyer"} | Stamp duty: ${formatGBP(Math.round(displayStampDuty))}`;

  // API call for server-side computation and rate limiting
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/stamp-duty", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyPrice, isFirstTimeBuyer, isAdditionalProperty, country }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (!controller.signal.aborted) setApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [propertyPrice, isFirstTimeBuyer, isAdditionalProperty, country]);

  return (
    <>
      <CalculatorActions calculatorName="UK Stamp Duty Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-amber-500/10 border border-primary/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-amber-500/30 rounded-full" />
          <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center shadow-lg shadow-primary/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-secondary mb-1">Property Purchase</p>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl text-primary">Stamp Duty Calculator</h2>
                {isLoading && (
                  <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                    syncing
                  </span>
                )}
              </div>
              <p className="text-sm text-secondary leading-relaxed">Calculate SDLT, LBTT, or WLT for UK property purchases</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <SelectField
            label="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value as Country)}
            options={COUNTRY_OPTIONS}
          />
          <SliderInput
            label="Property purchase price"
            value={propertyPrice}
            onChange={(v) => setPropertyPrice(Math.max(0, v))}
            min={50000}
            max={3000000}
            step={5000}
            formatValue={(v) => formatGBP(v)}
          />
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
          <div className="bg-amber-50/80 border border-amber-200/60 rounded-card p-4 hover:bg-amber-100 hover:border-amber-400 hover:shadow-md transition-all duration-300">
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
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label={`Stamp Duty / ${country === "scotland" ? "LBTT" : country === "wales" ? "WLT" : "SDLT"}`}
              value={formatGBP(Math.round(displayStampDuty))}
              sublabel={`${country === "england" ? "England & Wales" : country === "scotland" ? "Scotland" : country === "wales" ? "Wales" : "Northern Ireland"} — ${(displayEffectiveRate * 100).toFixed(2)}% effective rate`}
              variant="primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <ResultCard
              label="Due on purchase"
              value={formatGBP(Math.round(displayStampDuty))}
              sublabel="One-off payment"
              variant="neutral"
            />
            <ResultCard
              label="Added to deposit"
              value="N/A"
              sublabel="Not applicable"
              variant="neutral"
            />
          </div>

          {displayBreakdown.length > 0 && (
            <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/40 transition-all duration-300">
              <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Breakdown</p>
              </div>
              {displayBreakdown.map((item, i) => (
                <div key={i} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">{item.label}</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(item.amount))}</span>
                </div>
              ))}
              <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Total</span>
                <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(displayStampDuty))}</span>
              </div>
            </div>
          )}

          {isFirstTimeBuyer && propertyPrice > 625000 && country !== "scotland" && country !== "wales" && (
            <div className="bg-amber-50 border border-amber-200 rounded-card p-4">
              <p className="text-xs text-amber-800">
                <strong>First-time buyer relief:</strong> Not available above {formatGBP(625000)}. Standard rates apply from {formatGBP(625001)}.
              </p>
            </div>
          )}

          {propertyPrice > 0 && (country === "england" || country === "wales" || country === "northern_ireland") && (
            <div className="rounded-card border border-primary/10 bg-surface p-4">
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
        </>
      }
    />
    </>
  );
}
