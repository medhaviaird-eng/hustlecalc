"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2, computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";
import { LazyTaxBreakdownChart } from "@/components/lazy-components";

function calcMonthlyPayment(principal: number, annualRate: number, years: number): number {
  const r = Math.max(0, annualRate) / 100 / 12;
  const n = Math.max(1, years * 12);
  return r > 0
    ? (principal * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1)
    : principal / n;
}

function calcOverpaymentScenario(
  principal: number,
  annualRate: number,
  years: number,
  monthlyOverpayment: number
) {
  const r = Math.max(0, annualRate) / 100 / 12;
  const n = Math.max(1, years * 12);
  const normalPayment = r > 0
    ? (principal * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1)
    : principal / n;

  let balance = principal;
  let totalPaid = 0;
  let months = 0;
  let totalInterest = 0;

  while (balance > 0 && months < n * 2) {
    const interest = balance * r;
    const payment = Math.min(normalPayment + monthlyOverpayment, balance + interest);
    const principalPaid = payment - interest;
    balance = Math.max(0, balance - principalPaid);
    totalInterest += interest;
    totalPaid += payment;
    months++;
    if (balance <= 0) break;
  }

  // Normal scenario totals
  const normalTotalInterest = normalPayment * n - principal;

  return {
    months,
    years: months / 12,
    totalPaid,
    totalInterest,
    normalMonths: n,
    normalTotalInterest: Math.max(0, normalTotalInterest),
    interestSaved: Math.max(0, normalTotalInterest - totalInterest),
    timeSaved: n - months,
    newMonthlyPayment: normalPayment + monthlyOverpayment,
  };
}

type UkTaxApiResult = ReturnType<typeof computeFullUkTaxBreakdown>;

export function UkAffordabilityCalculator() {
  const [annualIncome, setAnnualIncome] = useState(40000);
  const [monthlyOutgoings, setMonthlyOutgoings] = useState(800);
  const [rate, setRate] = useState(5.5);
  const [term, setTerm] = useState(25);
  const [monthlyOverpayment, setMonthlyOverpayment] = useState(0);
  const [apiResult, setApiResult] = useState<UkTaxApiResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const payload = {
      grossAnnual: annualIncome,
      country: "england" as Country,
      studentLoanPlan: "none" as const,
      pensionContributionAnnual: 0,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    };

    const clientResult = computeFullUkTaxBreakdown(payload);
    setApiResult(clientResult);
    setIsLoading(true);

    fetch("/api/uk-tax", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (data.result) setApiResult(data.result); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });

    return () => controller.abort();
  }, [annualIncome]);

  const multipliers = [
    { label: "3× income", mult: 3, note: "Conservative / high outgoings" },
    { label: "4× income", mult: 4, note: "Standard UK mortgage" },
    { label: "4.5× income", mult: 4.5, note: "Higher end / joint income" },
    { label: "5× income", mult: 5, note: "Maximum stretch" },
  ];

  const taxBreakdown = apiResult ?? computeFullUkTaxBreakdown({
    grossAnnual: annualIncome,
    country: 'england',
    studentLoanPlan: 'none',
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const netMonthlyIncome = taxBreakdown.netMonthly;
  const safeOutgoings = Math.max(0, monthlyOutgoings);
  const netMonthly = Math.max(-netMonthlyIncome, netMonthlyIncome - safeOutgoings);
  const maxSafeRent = netMonthlyIncome * 0.35;

  const resultsSummary = `Income: £${annualIncome.toLocaleString()} | Net: ${formatGBP2(taxBreakdown.netMonthly)}/mo | Max Mortgage: ${formatGBP(taxBreakdown.netMonthly * 12 * 4.5)}`;

  return (
    <>
      <CalculatorActions calculatorName="UK Affordability Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-emerald-500/10 border border-primary/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-emerald-600 flex items-center justify-center shadow-lg shadow-primary/20">
              <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-secondary mb-1">Loan & Rent</p>
              <div className="flex items-center gap-2">
              <h2 className="font-serif text-2xl text-primary mb-1">Affordability Calculator</h2>
              {isLoading && (
                <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                  syncing
                </span>
              )}
            </div>
              <p className="text-sm text-secondary leading-relaxed">Calculate how much you can safely borrow or afford in rent based on your income</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Annual gross income"
            prefix="£"
            value={annualIncome.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAnnualIncome(Number(raw) || 0);
            }}
          />
          <InputField
            label="Monthly outgoings (debts, bills, etc.)"
            prefix="£"
            value={monthlyOutgoings.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setMonthlyOutgoings(Math.max(0, Number(raw) || 0));
            }}
            helper="Existing monthly debt repayments, bills, etc."
          />
          <InputField
            label="Expected interest rate"
            suffix="%"
            value={rate.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9.]/g, "");
              setRate(Number(raw) || 0);
            }}
          />
          <InputField
            label="Loan term (years)"
            value={term.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setTerm(Number(raw) || 0);
            }}
          />
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Safe Monthly Payment"
              value={formatGBP2(netMonthly * 0.35)}
              sublabel={`≤ 35% of net monthly income (${formatGBP2(netMonthly)}/mo net)`}
              variant="primary"
            />
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-surface to-primary/5 border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">
                How Much You Can Borrow
              </p>
            </div>
            <div className="flex flex-col gap-3">
              {multipliers.map(({ label, mult, note }) => {
                const amount = annualIncome * mult;
                const monthly = calcMonthlyPayment(amount, rate, term);
                const affordable = monthly <= netMonthly * 0.35;
                return (
                  <div key={label} className={`flex items-center justify-between gap-3 p-3 rounded-card transition-colors hover:bg-primary/5 ${affordable ? "bg-green-50 border border-green-300" : "bg-amber-50 border border-amber-300"}`}>
                    <div>
                      <p className={`text-sm font-semibold ${affordable ? "text-green-800" : "text-amber-800"}`}>{label}</p>
                      <p className="text-xs text-secondary">{note}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-semibold ${affordable ? "text-green-800" : "text-amber-800"} tabular-nums`}>{formatGBP(Math.round(amount))}</p>
                      <p className="text-xs text-secondary">{formatGBP2(monthly)}/mo</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-primary/20 bg-surface p-5 hover:bg-primary/5 transition-colors">
            <LazyTaxBreakdownChart
              data={{
                incomeTax: taxBreakdown.incomeTax,
                nationalInsurance: taxBreakdown.nationalInsurance,
                studentLoan: 0,
                pension: 0,
                netAnnual: taxBreakdown.netAnnual,
              }}
              grossAnnual={taxBreakdown.grossAnnual}
            />
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-surface to-primary/5 border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <path d="M2 10h20" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Your Numbers</p>
            </div>
            {[
              { label: "Monthly income", value: formatGBP2(netMonthlyIncome) },
              { label: "Safe rent/loan payment", value: formatGBP2(maxSafeRent) },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">{label}</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{value}</span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/5 to-accent/10 p-5 flex flex-col gap-4 hover:border-accent/40 hover:shadow-lg hover:shadow-accent/10 hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-accent font-medium">Overpayment Scenarios</p>
            </div>
            <SliderInput
              label="Monthly overpayment"
              value={monthlyOverpayment}
              onChange={setMonthlyOverpayment}
              min={0}
              max={1000}
              step={25}
              formatValue={(v) => `${formatGBP(v)}/mo`}
            />
            {(() => {
              const scenarios = multipliers.map(({ label, mult }) => {
                const amount = annualIncome * mult;
                const normalMonthly = calcMonthlyPayment(amount, rate, term);
                const overpaymentResult = calcOverpaymentScenario(amount, rate, term, monthlyOverpayment);
                return { label, amount, normalMonthly, ...overpaymentResult };
              });

              return (
                <div className="flex flex-col gap-3">
                  {scenarios.map(({ label, amount, interestSaved, timeSaved, newMonthlyPayment }) => {
                    const overpaymentAffordable = newMonthlyPayment <= netMonthly * 0.35;
                    return (
                      <div key={label} className={`p-3 rounded-card transition-colors ${overpaymentAffordable ? "bg-green-50/50 border border-green-200" : "bg-amber-50/50 border border-amber-200"}`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-primary">{label}</span>
                          <span className="text-xs text-secondary">{formatGBP(Math.round(amount))}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-[10px]">
                          <div>
                            <span className="text-secondary">Interest saved</span>
                            <p className="font-semibold text-green-700 tabular-nums">{formatGBP(Math.round(interestSaved))}</p>
                          </div>
                          <div>
                            <span className="text-secondary">Time saved</span>
                            <p className="font-semibold text-green-700 tabular-nums">{timeSaved > 0 ? `${Math.round(timeSaved / 12)}y ${timeSaved % 12}m` : '-'}</p>
                          </div>
                          <div>
                            <span className="text-secondary">New payment</span>
                            <p className="font-semibold text-primary tabular-nums">{formatGBP2(newMonthlyPayment)}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
            <p className="text-[10px] text-secondary leading-relaxed">
              Overpayments reduce interest and shorten term. Most UK mortgages allow 10% overpayment/year without penalty.
            </p>
          </div>
        </>
      }
    />
    </>
  );
}
