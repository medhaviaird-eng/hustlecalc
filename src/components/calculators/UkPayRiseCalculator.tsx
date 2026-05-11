"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";
import { LazyTaxBreakdownChart } from "@/components/lazy-components";
import { CalculatorActions } from "@/components/CalculatorActions";
import { validateCurrency } from "@/lib/validation";

type UkTaxApiResult = ReturnType<typeof computeFullUkTaxBreakdown>;

export function UkPayRiseCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(38000);
  const [riseAmount, setRiseAmount] = useState(3000);
  const [country, setCountry] = useState<Country>("england");
  const [currentApiResult, setCurrentApiResult] = useState<UkTaxApiResult | null>(null);
  const [newApiResult, setNewApiResult] = useState<UkTaxApiResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);

    const newGross = grossAnnual + riseAmount;

    const payload = {
      grossAnnual,
      country,
      studentLoanPlan: "none" as const,
      pensionContributionAnnual: 0,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    };

    const newPayload = {
      grossAnnual: newGross,
      country,
      studentLoanPlan: "none" as const,
      pensionContributionAnnual: 0,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    };

    const clientCurrent = computeFullUkTaxBreakdown(payload);
    const clientNew = computeFullUkTaxBreakdown(newPayload);
    setCurrentApiResult(clientCurrent);
    setNewApiResult(clientNew);

    fetch("/api/uk-tax", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (data.result) setCurrentApiResult(data.result); })
      .catch((err) => { if (err.name === "AbortError") return; });

    fetch("/api/uk-tax", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPayload),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (data.result) setNewApiResult(data.result); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { setIsLoading(false); if (!controller.signal.aborted) {} });

    return () => controller.abort();
  }, [grossAnnual, riseAmount, country]);

  const newGross = grossAnnual + riseAmount;

  const currentResult = currentApiResult ?? computeFullUkTaxBreakdown({
    grossAnnual,
    country,
    studentLoanPlan: "none" as const,
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const newResult = newApiResult ?? computeFullUkTaxBreakdown({
    grossAnnual: newGross,
    country,
    studentLoanPlan: "none" as const,
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const netRiseAnnual = newResult.netAnnual - currentResult.netAnnual;
  const netRiseMonthly = netRiseAnnual / 12;
  const netRisePercent = riseAmount > 0 && netRiseAnnual >= 0 ? (netRiseAnnual / riseAmount) * 100 : 0;
  const additionalTax = newResult.incomeTax - currentResult.incomeTax;
  const additionalNI = newResult.nationalInsurance - currentResult.nationalInsurance;

  const crossedHigherRate = grossAnnual < 50271 && newGross >= 50271;
  const crossedAdditional = grossAnnual < 125141 && newGross >= 125141;
  const lostPA = grossAnnual < 100000 && newGross >= 100000;

  const resultsSummary = `Salary: £${grossAnnual.toLocaleString()} | Rise: +£${riseAmount.toLocaleString()} | Net now: ${formatGBP2(currentResult.netMonthly)}/mo | Net after: ${formatGBP2(newResult.netMonthly)}/mo`;

  return (
    <>
      <CalculatorActions calculatorName="UK Pay Rise Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-amber-500/10 border border-primary/15 p-6">
          <div className="absolute -top-6 -right-6 w-28 h-28 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-3 -left-3 w-20 h-20 bg-amber-500/10 rounded-full blur-2xl" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-amber-500 flex items-center justify-center shadow-lg shadow-primary/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-primary">Pay Rise Calculator</h2>
              {isLoading && (
                <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                  syncing
                </span>
              )}
              <p className="text-sm text-secondary mt-0.5">See how much of your raise you'll actually take home</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Current annual salary"
            prefix="£"
            value={grossAnnual.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(validateCurrency(Number(raw) || 0, 1000000));
            }}
          />
          <SliderInput
            label="Pay rise amount"
            value={riseAmount}
            onChange={setRiseAmount}
            min={0}
            max={Math.max(0, Math.min(100000 - grossAnnual, 50000))}
            step={500}
            formatValue={(v) => `+£${v.toLocaleString()}`}
          />
          <SelectField
            label="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value as Country)}
            options={[
              { value: "england", label: "England & Wales" },
              { value: "scotland", label: "Scotland" },
              { value: "northern_ireland", label: "Northern Ireland" },
            ]}
          />
          {(crossedHigherRate || crossedAdditional || lostPA) && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4 flex flex-col gap-2 hover:bg-amber-100/50 transition-colors">
              {crossedHigherRate && (
                <div className="flex items-start gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <p className="text-xs text-amber-800">
                    <strong>40% band:</strong> Part of your raise taxed at 40% instead of 20%.
                  </p>
                </div>
              )}
              {crossedAdditional && (
                <div className="flex items-start gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <p className="text-xs text-amber-800">
                    <strong>45% band:</strong> Your raise crosses into the additional rate band.
                  </p>
                </div>
              )}
              {lostPA && (
                <div className="flex items-start gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <p className="text-xs text-amber-800">
                    <strong>Personal Allowance taper:</strong> Income above £100,000 reduces PA by £1 per £2 — costing an extra 20-60% on the portion of the raise above £100,000.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-green-600 via-green-600/95 to-green-600/90 p-6 shadow-xl shadow-green-600/20 hover:shadow-2xl hover:shadow-green-600/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Net Monthly Gain"
              value={formatGBP2(netRiseMonthly)}
              sublabel={`of £${(riseAmount / 12).toFixed(0)}/mo gross rise`}
              variant="primary"
            />
          </div>

          <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Rise Breakdown</p>
            </div>
            {[
              { label: "Gross rise", value: `+${formatGBP(riseAmount)}`, color: "text-green-700" },
              { label: "Additional tax", value: `-${formatGBP(Math.round(additionalTax))}`, color: "text-red-600" },
              { label: "Additional NI", value: `-${formatGBP(Math.round(additionalNI))}`, color: "text-red-600" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-secondary">{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${color}`}>{value}</span>
              </div>
            ))}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net annual gain</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">+{formatGBP(Math.round(netRiseAnnual))}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-500/20 via-amber-500/10 to-amber-500/5 border border-amber-300/40 p-6 shadow-md hover:shadow-xl hover:border-amber-400/60 hover:scale-[1.01] transition-all duration-300">
            <ResultCard
              label="What You Keep"
              value={`${netRisePercent.toFixed(1)}%`}
              sublabel={`of your £${riseAmount.toLocaleString()} raise`}
              variant="neutral"
            />
          </div>

          <div className="rounded-2xl border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:bg-primary/5 transition-colors">
            <LazyTaxBreakdownChart
              data={{
                incomeTax: newResult.incomeTax,
                nationalInsurance: newResult.nationalInsurance,
                studentLoan: newResult.studentLoanRepayment,
                pension: 0,
                netAnnual: newResult.netAnnual,
              }}
              grossAnnual={newResult.grossAnnual}
            />
          </div>

          <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Before vs After</p>
            </div>
            {[
              { label: "Monthly take-home (now)", value: formatGBP2(currentResult.netMonthly) },
              { label: "Monthly take-home (after)", value: formatGBP2(newResult.netMonthly) },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-secondary">{label}</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{value}</span>
              </div>
            ))}
          </div>
        </>
      }
    />
    </>
  );
}
