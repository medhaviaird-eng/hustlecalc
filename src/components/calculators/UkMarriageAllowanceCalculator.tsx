"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, type Country } from "@/lib/uk-tax-engine";
import { computeMarriageAllowance, type MarriageAllowanceResult } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { MARRIAGE_ALLOWANCE, SCOTTISH_TAX_BANDS, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

export function UkMarriageAllowanceCalculator() {
  const [lowerEarner, setLowerEarner] = useState(12000);
  const [higherEarner, setHigherEarner] = useState(35000);
  const [country, setCountry] = useState<Country>("england");

  const [maApiResult, setMaApiResult] = useState<MarriageAllowanceResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/marriage-allowance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lowerEarnerIncome: lowerEarner, higherEarnerIncome: higherEarner, country }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then(data => { if (!controller.signal.aborted) setMaApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [lowerEarner, higherEarner, country]);

  const higherEarnerUpperLimit = country === "scotland"
    ? SCOTTISH_TAX_BANDS.higherRate.threshold
    : UK_INCOME_TAX_BANDS.basicRate.threshold + UK_INCOME_TAX_BANDS.personalAllowance;

  const result: MarriageAllowanceResult = useMemo(() => {
    return maApiResult ?? computeMarriageAllowance(lowerEarner, higherEarner, country);
  }, [maApiResult, lowerEarner, higherEarner, country]);

  const resultsSummary = `Lower earner: ${formatGBP(lowerEarner)} | Higher earner: ${formatGBP(higherEarner)} | Country: ${country} | Eligible: ${result.eligible ? "Yes" : "No"} | Tax saving: ${result.eligible ? formatGBP(result.taxSaving) : "£0"}`;

  return (
    <>
      <CalculatorActions calculatorName="Marriage Allowance" resultsSummary={resultsSummary} />
      <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-surface via-rose-50/60 to-primary/[0.04] border border-primary/20 p-6">
          <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-br from-rose-200/30 to-transparent rounded-full -translate-y-1/2 translate-x-1/4" />
          <div className="absolute bottom-0 left-0 w-20 h-20 bg-gradient-to-tr from-primary/8 to-transparent rounded-full translate-y-1/2 -translate-x-1/4" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-primary/5 rounded-full blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-rose-400/20 to-primary/10 flex items-center justify-center shadow-lg border border-primary/15">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-100 text-xs font-medium text-rose-700 uppercase tracking-wider">Tax Saving</span>
              </div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl md:text-3xl text-primary">Marriage Allowance Calculator</h2>
                {isLoading && (
                  <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                    syncing
                  </span>
                )}
              </div>
              <p className="text-sm text-secondary mt-1">Check if you can transfer £1,260 of unused personal allowance</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <div className="rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
            <InputField
              label="Lower earner annual income"
              prefix="£"
              value={lowerEarner > 0 ? lowerEarner.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setLowerEarner(validateCurrency(Number(raw) || 0, 1000000));
              }}
              helper={`Must be below ${formatGBP(MARRIAGE_ALLOWANCE.lowerEarnerUpperLimit)} to qualify`}
            />
          </div>
          <div className="rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
            <InputField
              label="Higher earner annual income"
              prefix="£"
              value={higherEarner > 0 ? higherEarner.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setHigherEarner(validateCurrency(Number(raw) || 0, 1000000));
              }}
              helper={`Must be between ${formatGBP(MARRIAGE_ALLOWANCE.lowerEarnerUpperLimit)} and ${formatGBP(higherEarnerUpperLimit)} (${country === 'scotland' ? 'higher rate threshold for Scotland' : 'basic rate band for England & Wales'})`}
            />
          </div>
          <div className="rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
            <SelectField
              label="Country"
              value={country}
              onChange={(e) => setCountry(e.target.value as Country)}
              options={[
                { value: "england", label: "England & Wales" },
                { value: "scotland", label: "Scotland" },
                { value: "wales", label: "Wales" },
                { value: "northern_ireland", label: "Northern Ireland" },
              ]}
            />
          </div>
          {!result.eligible && (
            <div className="bg-amber-50/80 border border-amber-200/60 rounded-xl p-4 flex flex-col gap-2 hover:shadow-md transition-shadow">
              {!result.lowerEarnerQualifies && (
                <p className="text-xs text-amber-800">
                  <strong>Lower earner doesn't qualify:</strong> Income is above {formatGBP(MARRIAGE_ALLOWANCE.lowerEarnerUpperLimit)}. Marriage Allowance requires the lower earner to have unused personal allowance.
                </p>
              )}
              {!result.higherEarnerQualifies && (
                <p className="text-xs text-amber-800">
                  <strong>Higher earner doesn't qualify:</strong> Must be in the basic rate band (under {formatGBP(higherEarnerUpperLimit)} for {country === 'scotland' ? 'Scotland' : 'England & Wales'}) to claim Marriage Allowance. At {formatGBP(result.higherEarnerIncome)}, they're in a different band.
                </p>
              )}
            </div>
          )}
          <div className="bg-gradient-to-r from-rose-50/60 to-primary/5 border border-rose-200/40 rounded-xl p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start gap-3">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-rose-500 mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <p className="text-xs text-amber-900 leading-relaxed">
                <strong>Marriage Allowance:</strong> A lower earner can transfer {formatGBP(MARRIAGE_ALLOWANCE.transferAmount)} of their unused personal allowance to their spouse/civil partner. The higher earner gets a {(MARRIAGE_ALLOWANCE.taxReductionRate * 100).toFixed(0)}% tax reduction = {formatGBP(MARRIAGE_ALLOWANCE.maxTaxSaving)}/year. Only available to married couples or civil partners.
              </p>
            </div>
          </div>
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Annual Tax Saving"
              value={result.eligible ? formatGBP(result.taxSaving) : "£0"}
              sublabel={result.eligible ? "£21/month for the household" : "Not eligible — conditions not met"}
              variant="primary"
            />
          </div>

          {result.eligible ? (
            <div className="rounded-2xl border border-green-300/60 bg-gradient-to-br from-green-50/80 to-green-50/40 p-5 flex flex-col gap-3 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
              <div className="flex items-center gap-2 pb-2 border-b border-green-200/50">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-green-800 font-medium">You're Eligible</p>
              </div>
              <div className="flex items-start justify-between gap-3 group hover:bg-green-100/40 -mx-2 px-2 py-1.5 rounded-lg transition-colors">
                <span className="text-sm text-secondary">PA transferred</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(MARRIAGE_ALLOWANCE.transferAmount)}</span>
              </div>
              <div className="flex items-start justify-between gap-3 group hover:bg-green-100/40 -mx-2 px-2 py-1.5 rounded-lg transition-colors">
                <span className="text-sm text-secondary">Tax saving ({(MARRIAGE_ALLOWANCE.taxReductionRate * 100).toFixed(0)}%)</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">-{formatGBP(result.taxSaving)}</span>
              </div>
              <div className="flex items-start justify-between gap-3 group hover:bg-green-100/40 -mx-2 px-2 py-1.5 rounded-lg transition-colors">
                <span className="text-sm text-secondary">Monthly saving</span>
                <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(result.monthlySaving)}/month</span>
              </div>
              <p className="text-xs text-secondary leading-relaxed mt-2 border-t border-green-200/50 pt-3">
                Apply via HMRC's Personal Tax Account. Takes effect after current tax year.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/30 hover:scale-[1.01] transition-all duration-300">
              <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M15 9l-6 6M9 9l6 6" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Not Eligible</p>
              </div>
              <div className="flex items-start justify-between gap-3 group hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg transition-colors">
                <span className="text-sm text-secondary">Lower earner income</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(result.lowerEarnerIncome)}</span>
              </div>
              <div className="flex items-start justify-between gap-3 group hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg transition-colors">
                <span className="text-sm text-secondary">Higher earner income</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(result.higherEarnerIncome)}</span>
              </div>
            </div>
          )}
        </>
      }
    />
    </>
  );
}
