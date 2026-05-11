"use client";

import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2, computeIncomeTax } from "@/lib/uk-tax-engine";
import { UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { validateCurrency } from "@/lib/validation";

const PERSONAL_ALLOWANCE_ANNUAL = UK_INCOME_TAX_BANDS.personalAllowance;
const BASIC_RATE_THRESHOLD = UK_INCOME_TAX_BANDS.basicRate.threshold;
const BASIC_RATE = UK_INCOME_TAX_BANDS.basicRate.rate;
const HIGHER_RATE = UK_INCOME_TAX_BANDS.higherRate.rate;
const ADDITIONAL_RATE = UK_INCOME_TAX_BANDS.additionalRate.rate;

const MONTHS_PER_YEAR = 12;
const WEEKS_PER_YEAR = 52;
const FORNIGHTS_PER_YEAR = 26;

const FREQUENCY_OPTIONS = [
  { value: "monthly", label: "Monthly" },
  { value: "weekly", label: "Weekly" },
  { value: "fortnightly", label: "Fortnightly (bi-weekly)" },
];

type PayFrequency = "monthly" | "weekly" | "fortnightly";

const TAX_CODE_OPTIONS = [
  { value: "BR", label: "BR — Basic Rate (20%)" },
  { value: "D0", label: "D0 — Higher Rate (40%)" },
  { value: "D1", label: "D1 — Additional Rate (45%)" },
  { value: "0T", label: "0T — No tax-free allowance" },
  { value: "NT", label: "NT — No tax" },
  { value: "1257L", label: "1257L — Standard code (adjusted)" },
  { value: "WX", label: "W1/M1 — Week1/Month1 (emergency)" },
  { value: "other", label: "Other emergency code" },
];

type TaxCode = "BR" | "D0" | "D1" | "0T" | "NT" | "1257L" | "WX" | "other";

function toMonthly(gross: number, freq: PayFrequency): number {
  switch (freq) {
    case "weekly": return (gross * WEEKS_PER_YEAR) / MONTHS_PER_YEAR;
    case "fortnightly": return (gross * FORNIGHTS_PER_YEAR) / MONTHS_PER_YEAR;
    default: return gross;
  }
}

function toAnnual(gross: number, freq: PayFrequency): number {
  switch (freq) {
    case "weekly": return gross * WEEKS_PER_YEAR;
    case "fortnightly": return gross * FORNIGHTS_PER_YEAR;
    default: return gross * MONTHS_PER_YEAR;
  }
}

function getSpecialCodeRate(code: TaxCode): number {
  switch (code) {
    case "BR": return BASIC_RATE;
    case "D0": return HIGHER_RATE;
    case "D1": return ADDITIONAL_RATE;
    default: return 0;
  }
}

function taxAtSpecialCode(annualGross: number, code: TaxCode): number {
  return annualGross * getSpecialCodeRate(code);
}

function correctTax(annualGross: number, codeUsed: TaxCode): number {
  if (codeUsed === "1257L") {
    return computeIncomeTax(annualGross, "england");
  }
  return taxAtSpecialCode(annualGross, codeUsed);
}

export function UkEmergencyTaxCalculator() {
  const [grossPay, setGrossPay] = useState(3000);
  const [frequency, setFrequency] = useState<PayFrequency>("monthly");
  const [hasOtherEmployer, setHasOtherEmployer] = useState(false);
  const [taxCodeUsed, setTaxCodeUsed] = useState<TaxCode>("BR");

  // API result for 1257L correct tax
  const [correctTaxApi, setCorrectTaxApi] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const monthlyGross = useMemo(() => toMonthly(grossPay, frequency), [grossPay, frequency]);
  const annualGross = useMemo(() => toAnnual(grossPay, frequency), [grossPay, frequency]);

  // API call for 1257L correct tax path
  useEffect(() => {
    if (taxCodeUsed !== "1257L" || annualGross === 0) { setCorrectTaxApi(null); return; }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/income-tax", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taxableIncome: annualGross, country: "england" }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then(data => { if (!controller.signal.aborted) setCorrectTaxApi(data.incomeTax); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [annualGross, taxCodeUsed]);

  const emergencyTaxAmt = useMemo(
    () => taxAtSpecialCode(annualGross, taxCodeUsed),
    [annualGross, taxCodeUsed]
  );

  const correctTaxAmt = useMemo(() => {
    if (taxCodeUsed === "1257L" && correctTaxApi !== null) {
      return correctTaxApi;
    }
    return correctTax(annualGross, taxCodeUsed);
  }, [annualGross, taxCodeUsed, correctTaxApi]);

  const difference = emergencyTaxAmt - correctTaxAmt;
  const isOverpaid = difference > 0;
  const isZeroPay = grossPay === 0;

  const periodsPerYear = useMemo(() => {
    switch (frequency) {
      case "weekly": return WEEKS_PER_YEAR;
      case "fortnightly": return FORNIGHTS_PER_YEAR;
      default: return MONTHS_PER_YEAR;
    }
  }, [frequency]);

  const handleGrossPayChange = useCallback((value: string) => {
    const raw = value.replace(/[^0-9]/g, "");
    const parsed = validateCurrency(Number(raw) || 0);
    setGrossPay(parsed);
  }, []);

  const handleFrequencyChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setFrequency(e.target.value as PayFrequency);
  }, []);

  const handleTaxCodeChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setTaxCodeUsed(e.target.value as TaxCode);
  }, []);

  const annualVsCorrectRows = [
    { label: "Annual gross salary", value: formatGBP(Math.round(annualGross)), color: "text-primary" },
    { label: "Emergency tax (annual)", value: `-${formatGBP(Math.round(emergencyTaxAmt))}`, color: "text-red-500" },
    { label: "Correct tax (annual)", value: `-${formatGBP(Math.round(correctTaxAmt))}`, color: "text-green-600" },
    { label: "Difference", value: `${difference > 0 ? `+${formatGBP(Math.round(Math.abs(difference)))} refund` : `-${formatGBP(Math.round(Math.abs(difference)))} owed`}`, color: difference > 0 ? "text-green-600" : "text-red-500", bold: true },
  ];

  const frequencyRows = [
    { label: "Gross this period", value: formatGBP(grossPay), color: "text-primary" },
    { label: "Tax this period", value: `-${formatGBP2(emergencyTaxAmt / periodsPerYear)}`, color: "text-red-500" },
    { label: "Net this period", value: formatGBP2(grossPay - emergencyTaxAmt / periodsPerYear), color: "text-green-600" },
  ];

  return (
    <>
      <CalculatorActions calculatorName="UK Emergency Tax Calculator" resultsSummary={`Gross: £${Math.round(annualGross).toLocaleString()} | Emergency Tax: ${formatGBP(Math.round(emergencyTaxAmt))}/yr | Correct Tax: ${formatGBP(Math.round(correctTaxAmt))}/yr | Diff: ${formatGBP(Math.round(Math.abs(difference)))}`} />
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
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-secondary mb-1">Payroll</p>
                <div className="flex items-center gap-2">
                  <h2 className="font-serif text-2xl text-primary">Emergency Tax Calculator</h2>
                  {isLoading && (
                    <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                      syncing
                    </span>
                  )}
                </div>
                <p className="text-sm text-secondary leading-relaxed">Check if your emergency tax code is over or under-deducting</p>
              </div>
            </div>
          </div>
        }
        left={
          <>
            <InputField
              label="Gross pay this period"
              prefix="£"
              value={grossPay > 0 ? grossPay.toString() : ""}
              onChange={handleGrossPayChange}
              helper="Enter your pay before tax for this pay period"
            />

            <SelectField
              label="Pay frequency"
              value={frequency}
              onChange={handleFrequencyChange}
              options={FREQUENCY_OPTIONS}
            />

            <SelectField
              label="Tax code used this period"
              value={taxCodeUsed}
              onChange={handleTaxCodeChange}
              options={TAX_CODE_OPTIONS}
            />

            <div className="flex items-center gap-3 group cursor-pointer">
              <input
                type="checkbox"
                id="otherEmployer"
                checked={hasOtherEmployer}
                onChange={(e) => setHasOtherEmployer(e.target.checked)}
                className="accent-primary w-4 h-4 rounded"
              />
              <label htmlFor="otherEmployer" className="text-sm text-secondary cursor-pointer group-hover:text-primary transition-colors">
                I have had another employer this tax year
              </label>
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-blue-100/40 border border-blue-200/50 rounded-xl p-4 hover:shadow-md hover:border-blue-300/60 transition-all duration-300">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100/60 flex items-center justify-center flex-shrink-0">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-600">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 8v4M12 16h.01"/>
                  </svg>
                </div>
                <p className="text-xs text-blue-800 leading-relaxed">
                  <strong>Emergency codes:</strong> BR, D0, D1, 0T, NT are emergency (non-cumulative) codes.
                  Your employer does not track your cumulative tax to date — each pay period is treated as
                  if it&apos;s your only income. If you had a previous employer, you may have over or underpaid
                  tax overall. Use P46 or contact HMRC to correct.
                </p>
              </div>
            </div>

            {isOverpaid && !isZeroPay && (
              <div className="bg-gradient-to-r from-green-50 to-green-100/40 border border-green-200/50 rounded-xl p-4 hover:shadow-md hover:border-green-300/60 transition-all duration-300">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-green-100/60 flex items-center justify-center flex-shrink-0">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600">
                      <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                      <polyline points="22 4 12 14.01 9 11.01"/>
                    </svg>
                  </div>
                  <p className="text-xs text-green-800 leading-relaxed">
                    <strong>Possible over-deduction:</strong> At this code you&apos;re paying more tax than
                    the correct amount based on your annual salary. You should receive a refund when HMRC
                    issues your corrected tax code (usually within weeks of a P46 form).
                  </p>
                </div>
              </div>
            )}

            {!isOverpaid && difference !== 0 && !isZeroPay && (
              <div className="bg-gradient-to-r from-amber-50 to-amber-100/40 border border-amber-200/50 rounded-xl p-4 hover:shadow-md hover:border-amber-300/60 transition-all duration-300">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-100/60 flex items-center justify-center flex-shrink-0">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600">
                      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                      <line x1="12" y1="9" x2="12" y2="13"/>
                      <line x1="12" y1="17" x2="12.01" y2="17"/>
                    </svg>
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    <strong>Possible under-deduction:</strong> Your code is deducting less tax than the
                    correct amount. This may be corrected in future periods or require a payment to HMRC.
                  </p>
                </div>
              </div>
            )}
          </>
        }
        right={
          <>
            <ResultCard
              label="Tax Deducted This Period"
              value={isZeroPay ? "£0" : formatGBP(Math.round(emergencyTaxAmt / periodsPerYear))}
              sublabel={isZeroPay ? "Enter pay to calculate" : `${formatGBP(Math.round(emergencyTaxAmt))}/yr equivalent`}
              variant="neutral"
            />

            <ResultCard
              label="Correct Annual Tax"
              value={isZeroPay ? "£0" : formatGBP(Math.round(correctTaxAmt))}
              sublabel={isZeroPay ? "Enter pay to calculate" : isOverpaid ? `You may reclaim ${formatGBP(Math.round(Math.abs(difference)))}` : `Underpayment: ${formatGBP(Math.round(Math.abs(difference)))}`}
              variant={isZeroPay ? "neutral" : isOverpaid ? "accent" : "primary"}
            />

            <div className="rounded-xl border border-primary/10 bg-gradient-to-b from-surface to-primary/[0.02] p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <path d="M9 7h6m-6 4h6m-6 4h4" />
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Annual vs Correct</p>
              </div>
              {isZeroPay ? (
                <div className="py-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/5 mx-auto mb-3 flex items-center justify-center">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-primary/40">
                      <circle cx="12" cy="12" r="10"/>
                      <path d="M8 12h8"/>
                    </svg>
                  </div>
                  <p className="text-sm text-secondary">Enter your pay above to see breakdown</p>
                </div>
              ) : (
                annualVsCorrectRows.map(({ label, value, color, bold }) => (
                  <div key={label} className={`flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg ${bold ? "border-t border-primary/10 pt-3 mt-1" : ""}`}>
                    <span className={`text-sm ${bold ? "font-semibold text-primary" : "text-secondary"}`}>{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${color} ${bold ? "font-bold" : ""}`}>{value}</span>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl border border-primary/10 bg-gradient-to-b from-surface to-primary/[0.02] p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Frequency Breakdown</p>
              </div>
              {isZeroPay ? (
                <div className="py-4 text-center">
                  <p className="text-sm text-secondary">Enter your pay to see breakdown</p>
                </div>
              ) : (
                frequencyRows.map(({ label, value, color }) => (
                  <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
                    <span className="text-sm text-secondary">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${color}`}>{value}</span>
                  </div>
                ))
              )}
            </div>

            {!isZeroPay && (
              <div className="rounded-xl border border-amber-200/50 bg-gradient-to-r from-amber-50 to-amber-100/40 p-5 flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-100/60 flex items-center justify-center">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 8v4M12 16h.01" />
                    </svg>
                  </div>
                  <p className="text-xs uppercase tracking-wider text-amber-700 font-medium">Cumulative Adjustment Estimate</p>
                </div>
                <p className="text-xs text-amber-800 leading-relaxed">
                  If this code persists for the full year, you may be over/underpaid by approximately
                  <strong className="ml-1">{formatGBP(Math.round(Math.abs(difference)))}</strong>.
                  This resolves when HMRC issues a cumulative correct code or via a P46 form.
                </p>
              </div>
            )}
          </>
        }
      />

      {/* -- Explanation section -- */}
      <div className="border-t border-primary/10 pt-8">
        <h3 className="font-serif text-xl text-primary mb-4 flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary flex-shrink-0">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
          How Emergency Tax Works
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            {
              title: "Week 1 / Month 1 Basis",
              icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-600"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
              bgClass: "bg-blue-100/60",
              desc: "Each pay period is taxed as if it&apos;s your only job. Your employer calculates tax using the standard PA (£12,570/yr) and basic rate band (£37,700) for that single period. Good if you started mid-year with no previous income — you won&apos;t overpay. But if you had earnings already, you may underpay.",
            },
            {
              title: "Non-Cumulative Codes (BR, D0, 0T)",
              icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
              bgClass: "bg-amber-100/60",
              desc: "Employer ignores how much you&apos;ve already earned this year. Tax is applied fresh each period — typically because another job or pension is using your full personal allowance. BR means basic rate (20%) with no PA. D0 means higher rate (40%) with no PA. Results are rarely exactly right — reconciliation needed at year end.",
            },
          ].map(({ title, icon, bgClass, desc }) => (
            <div key={title} className="bg-gradient-to-b from-surface to-primary/[0.02] rounded-xl border border-primary/10 p-5 hover:shadow-lg hover:border-primary/20 transition-all duration-300 group">
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-8 h-8 rounded-lg ${bgClass} flex items-center justify-center group-hover:scale-110 transition-transform duration-200`}>
                  {icon}
                </div>
                <h4 className="text-sm font-semibold text-primary">{title}</h4>
              </div>
              <p className="text-xs text-secondary leading-relaxed" dangerouslySetInnerHTML={{ __html: desc }} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
