"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { INHERITANCE_TAX } from "@/lib/uk-tax-data";
import { validateCurrency, clampNumber } from "@/lib/validation";
import { TaxBreakdownChart, TaxBreakdownData } from "@/components/ui/TaxBreakdownChart";
import { CalculatorActions } from "@/components/CalculatorActions";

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
  const [isLoading, setIsLoading] = useState(false);

  const update = <K extends keyof typeof INITIAL>(
    key: K,
    value: (typeof INITIAL)[K]
  ) => setInputs((prev) => ({ ...prev, [key]: value }));

  // API result state
  const [apiResult, setApiResult] = useState<{
    totalIHT: number; effectiveNilRateBand: number; totalNilRateBand: number;
    taxableEstate: number; estateIHT: number; giftTax: number;
    effectiveRate: number; ihtRate: number; charityAmount: number;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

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

  // Use API result when available, fall back to client computation
  const displayTotalIHT = apiResult?.totalIHT ?? totalIHT;
  const displayEffectiveRate = apiResult?.effectiveRate ?? effectiveRate;

  const ihtChartData: TaxBreakdownData = {
    incomeTax: displayTotalIHT,
    nationalInsurance: 0,
    studentLoan: 0,
    pension: 0,
    netAnnual: Math.max(0, inputs.estateValue - displayTotalIHT),
  };

  const resultsSummary = `Estate value: ${formatGBP(inputs.estateValue)} | Nil-rate band: ${formatGBP(totalNilRateBand)} | Taxable estate: ${formatGBP(Math.max(0, estateAfterCharity - totalNilRateBand))} | IHT: ${displayTotalIHT > 0 ? formatGBP(Math.round(displayTotalIHT)) : "Nil"}`;

  // API call for server-side computation and rate limiting
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/inheritance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        estateValue: inputs.estateValue,
        giftsInLast7Years: inputs.giftsInLast7Years,
        giftTiming: inputs.giftTiming,
        annualGiftsFromIncome: inputs.annualGiftsFromIncome,
        charityPercentage: inputs.charityPercentage,
        spouseExemption: inputs.spouseExemption,
        residenceNilRateBandUsed: inputs.residenceNilRateBandUsed,
      }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (!controller.signal.aborted) setApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; }).finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [inputs.estateValue, inputs.giftsInLast7Years, inputs.giftTiming, inputs.annualGiftsFromIncome, inputs.charityPercentage, inputs.spouseExemption, inputs.residenceNilRateBandUsed]);

  return (
    <>
      <CalculatorActions calculatorName="Inheritance Tax" resultsSummary={resultsSummary} />
      <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-purple)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-purple)]/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-purple)]/30 rounded-full" />
          <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-purple)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Estate Planning</p>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Inheritance Tax Calculator</h2>
                {isLoading && (
                  <span className="text-[10px] text-[var(--color-warning)] bg-[var(--color-warning)]/10 px-1.5 py-0.5 rounded border border-[var(--color-warning)]/20 font-medium">
                    syncing
                  </span>
                )}
              </div>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Estimate Inheritance Tax on your estate and explore reliefs</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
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

          <SliderInput
            label="Residence nil-rate band used"
            value={inputs.residenceNilRateBandUsed}
            onChange={(v) => update("residenceNilRateBandUsed", clampNumber(v, 0, residenceNilRateBand))}
            min={0}
            max={residenceNilRateBand}
            step={5000}
            formatValue={(v) => `£${v.toLocaleString()}`}
            helper={`If passing a home to direct descendants, you may get an additional ${formatGBP(residenceNilRateBand)} nil-rate band`}
          />

          <div className="bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <line x1="3" y1="9" x2="21" y2="9"/>
                <line x1="9" y1="21" x2="9" y2="9"/>
              </svg>
              <p className="text-xs text-[var(--color-text-primary)] font-medium">Nil-Rate Band Summary</p>
            </div>
            {[
              { label: "Standard nil-rate band", value: formatGBP(nilRateBand) },
              ...(inputs.spouseExemption ? [{ label: "Spouse exemption (transferred NRB)", value: `+${formatGBP(nilRateBand)}`, color: "text-[var(--color-success)]" }] : []),
              { label: "Residence nil-rate band", value: formatGBP(Math.min(inputs.residenceNilRateBandUsed, residenceNilRateBand)) },
              { label: "Total nil-rate band", value: formatGBP(totalNilRateBand), bold: true },
            ].map(({ label, value, color, bold }) => (
              <div key={label} className={`flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded transition-colors duration-200 ${bold ? 'border-t border-[var(--color-primary)]/10 mt-2 pt-2' : ''}`}>
                <span className="text-xs text-[var(--color-text-secondary)]">{label}</span>
                <span className={`text-xs font-semibold ${color || (bold ? 'font-bold text-[var(--color-text-primary)]' : 'text-[var(--color-text-primary)]')}`}>{value}</span>
              </div>
            ))}
          </div>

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

          {inputs.giftsInLast7Years > 0 && (
            <SelectField
              label="When were gifts made?"
              value={inputs.giftTiming}
              onChange={(e) => {
                const safe = GIFT_TIMING_VALUES.includes(e.target.value) ? e.target.value : "none";
                update("giftTiming", safe as typeof inputs.giftTiming);
              }}
              options={GIFT_TIMING_OPTIONS}
            />
          )}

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

          <SliderInput
            label="Charitable donations"
            value={inputs.charityPercentage}
            onChange={(v) => update("charityPercentage", clampNumber(v, 0, 100))}
            min={0}
            max={100}
            step={1}
            formatValue={(v) => `${v}%`}
            helper={inputs.charityPercentage >= 10 ? `10%+ to charity = ${(INHERITANCE_TAX.reducedRate * 100).toFixed(0)}% IHT rate` : `Leave 10%+ to charity to reduce IHT to ${(INHERITANCE_TAX.reducedRate * 100).toFixed(0)}%`}
          />

          <div className="flex items-center gap-3 p-3 bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-lg">
            <input
              type="checkbox"
              id="spouseExemption"
              checked={inputs.spouseExemption}
              onChange={(e) => update("spouseExemption", e.target.checked)}
              className="w-4 h-4 rounded border-[var(--color-primary)]/40 text-[var(--color-text-primary)] focus-visible:ring-[var(--color-primary)]"
            />
            <label htmlFor="spouseExemption" className="text-sm text-[var(--color-text-primary)] cursor-pointer">
              <strong>Spouse/civil partner exemption:</strong> Transfer unused nil-rate band to surviving spouse (doubles nil-rate band to {formatGBP(INHERITANCE_TAX.nilRateBand * 2)})
            </label>
          </div>
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Inheritance Tax Due"
              value={displayTotalIHT > 0 ? formatGBP(Math.round(displayTotalIHT)) : "Nil"}
              sublabel={displayTotalIHT > 0 ? `${(displayEffectiveRate * 100).toFixed(1)}% effective rate` : "Below nil-rate band"}
              variant={displayTotalIHT > 0 ? "primary" : "accent"}
            />
          </div>

          {displayTotalIHT > 0 && (
            <ResultCard
              label="Net Estate to Beneficiaries"
              value={formatGBP(Math.round(inputs.estateValue - displayTotalIHT))}
              sublabel="After IHT and exemptions"
              variant="neutral"
            />
          )}

          {displayTotalIHT > 0 && (
            <TaxBreakdownChart data={ihtChartData} grossAnnual={inputs.estateValue} />
          )}

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Estate Breakdown</p>
            </div>
            {[
              { label: "Gross estate", value: formatGBP(inputs.estateValue) },
              { label: "Nil-rate band", value: `-${formatGBP(totalNilRateBand)}`, color: "text-[var(--color-success)]" },
              ...(chargeableGifts > 0 ? [{ label: "Chargeable gifts (tapered)", value: `${formatGBP(chargeableGifts)} (taxed separately)`, color: "text-[var(--color-warning)]" }] : []),
              ...(giftTax > 0 ? [{ label: "Gift tax (tapered)", value: `+${formatGBP(Math.round(giftTax))}`, color: "text-[var(--color-error)]" }] : []),
              ...(charityAmount > 0 ? [{ label: "Charity deduction", value: `-${formatGBP(charityAmount)}`, color: "text-[var(--color-success)]" }] : []),
              { label: "Taxable estate", value: formatGBP(Math.max(0, estateAfterCharity - totalNilRateBand)), bold: true },
            ].map(({ label, value, color, bold }) => (
              <div key={label} className={`flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded transition-colors duration-200 ${bold ? 'border-t border-[var(--color-primary)]/10 pt-3' : ''}`}>
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className={`text-sm ${bold ? 'font-bold text-[var(--color-text-primary)]' : color ? `font-semibold ${color}` : 'font-semibold text-[var(--color-text-primary)]'} tabular-nums`}>{value}</span>
              </div>
            ))}
          </div>

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">IHT Rate Applied</p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
              <span className="text-sm text-[var(--color-text-secondary)]">Standard rate ({(INHERITANCE_TAX.taxRate * 100).toFixed(0)}%)</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">{usesReducedRate ? "No" : "Yes"}</span>
            </div>
            {usesReducedRate && (
              <div className="bg-[var(--color-success)]/10 border border-[var(--color-success)]/40 rounded-lg p-3">
                <p className="text-xs text-[var(--color-success)]">
                  Reduced {(INHERITANCE_TAX.reducedRate * 100).toFixed(0)}% rate applied because {inputs.charityPercentage}% goes to charity
                </p>
              </div>
            )}
          </div>

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Key Exemptions</p>
            </div>
            {[
              { label: "Annual gift exemption", value: `${formatGBP(INHERITANCE_TAX.annualExemption)}/yr` },
              { label: "Small gifts (per person)", value: formatGBP(INHERITANCE_TAX.smallGiftsExemption) },
              { label: "Wedding gifts (child)", value: formatGBP(INHERITANCE_TAX.weddingGifts.child) },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                <span className="text-xs text-[var(--color-text-secondary)]">{label}</span>
                <span className="text-xs font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
              </div>
            ))}
          </div>

          <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4">
            <div className="flex items-start gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)] mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
              <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                <strong>Note:</strong> The nil-rate band ({formatGBP(INHERITANCE_TAX.nilRateBand)}) has been frozen since 2009 and will remain at this level until April 2028, meaning more estates are likely to fall into IHT.
              </p>
            </div>
          </div>
        </>
      }
    />
    </>
  );
}