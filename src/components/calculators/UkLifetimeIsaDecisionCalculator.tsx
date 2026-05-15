"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency, clampNumber } from "@/lib/validation";
import { ISA_LIMITS } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

// LISA constants 2024/25
const LISA_ANNUAL_LIMIT = ISA_LIMITS.lifetime;
const LISA_BONUS_RATE = 0.25;
const LISA_WITHDRAWAL_PENALTY = 0.0625;

type Goal = "first_home" | "retirement" | "other";

function calcLisaBalance(
  annualContribution: number,
  growthRate: number,
  years: number,
  includeBonus: boolean
): number {
  const capped = Math.min(annualContribution, LISA_ANNUAL_LIMIT);
  const bonus = includeBonus ? capped * LISA_BONUS_RATE : 0;
  const annualInflow = capped + bonus;
  const r = growthRate / 100;
  if (r === 0) return annualInflow * years;
  return annualInflow * ((Math.pow(1 + r, years) - 1) / r);
}

function calcWithdrawalPenalty(balance: number, goal: Goal): { penalty: number; netProceeds: number } {
  if (goal === "first_home") {
    return { penalty: 0, netProceeds: balance };
  }
  const penalty = balance * LISA_WITHDRAWAL_PENALTY;
  return { penalty, netProceeds: balance - penalty };
}

export function UkLifetimeIsaDecisionCalculator() {
  const [annualContribution, setAnnualContribution] = useState(4000);
  const [years, setYears] = useState(25);
  const [growthRate, setGrowthRate] = useState(5.0);
  const [goal, setGoal] = useState<Goal>("first_home");
  const [alreadyContributed, setAlreadyContributed] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // API result state
  const [apiResult, setApiResult] = useState<{
    balanceWithoutLISA: number; balanceWithLISA: number; totalBonusReceived: number;
    annualBonus: number; withdrawalPenalty: number; withdrawalNetProceeds: number;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const cappedAnnual = Math.min(annualContribution, LISA_ANNUAL_LIMIT);
  const annualBonus = cappedAnnual * LISA_BONUS_RATE;

  const clientBalanceWithoutLISA = calcLisaBalance(annualContribution, growthRate, years, false);
  const clientBalanceWithLISA = calcLisaBalance(annualContribution, growthRate, years, true);
  const clientTotalBonusReceived = clientBalanceWithLISA - clientBalanceWithoutLISA;
  const clientPenalty = calcWithdrawalPenalty(clientBalanceWithLISA, goal).penalty;
  const clientNetProceeds = calcWithdrawalPenalty(clientBalanceWithLISA, goal).netProceeds;

  // API call for server-side computation and rate limiting
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/lifetime-isa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ annualContribution, years, growthRate, goal, alreadyContributed }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (!controller.signal.aborted) setApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; }).finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [annualContribution, years, growthRate, goal, alreadyContributed]);

  // Use API result when available, fall back to client computation
  const displayBalanceWithLISA = apiResult?.balanceWithLISA ?? clientBalanceWithLISA;
  const displayTotalBonusReceived = apiResult?.totalBonusReceived ?? clientTotalBonusReceived;
  const displayPenalty = apiResult?.withdrawalPenalty ?? clientPenalty;
  const displayNetProceeds = apiResult?.withdrawalNetProceeds ?? clientNetProceeds;

  const pensionGrossRate = 0.20;
  const pensionEmployerMatch = annualContribution * 0.05;
  const pensionTotalAnnual = annualContribution + pensionEmployerMatch;
  const lisaImmediateBonus = annualContribution * LISA_BONUS_RATE;

  const resultsSummary = `Contribution: ${formatGBP(annualContribution)}/yr | Goal: ${goal} | Years: ${years} | LISA balance: ${formatGBP(Math.round(displayBalanceWithLISA))} | Bonus: ${formatGBP(Math.round(displayTotalBonusReceived))}`;

  return (
    <>
      <CalculatorActions calculatorName="Lifetime ISA Decision" resultsSummary={resultsSummary} />
      <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-emerald-500/10 border border-primary/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-emerald-500/30 rounded-full" />
          <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-emerald-600 flex items-center justify-center shadow-lg shadow-primary/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-secondary mb-1">Savings & Investments</p>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl text-primary mb-1">Lifetime ISA (LISA) Decision Calculator</h2>
                {isLoading && (
                  <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                    syncing
                  </span>
                )}
              </div>
              <p className="text-sm text-secondary leading-relaxed">Compare house purchase vs retirement savings, see the 25% government bonus and withdrawal penalties</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <SelectField
            label="LISA goal"
            value={goal}
            onChange={(e) => setGoal(e.target.value as Goal)}
            options={[
              { value: "first_home", label: "First home purchase (qualifying — no penalty)" },
              { value: "retirement", label: "Retirement at 60+ (qualifying — no penalty)" },
              { value: "other", label: "Other withdrawal (penalty applies: 6.25%)" },
            ]}
          />
          <SliderInput
            label="Annual LISA contribution"
            value={annualContribution}
            onChange={(v) => setAnnualContribution(clampNumber(v, 0, 4000))}
            min={0}
            max={4000}
            step={100}
            formatValue={(v) => `£${v.toLocaleString()}/yr`}
            helper={`Annual limit: £${LISA_ANNUAL_LIMIT.toLocaleString()} (includes the 25% bonus)`}
          />
          <SliderInput
            label="Investment growth rate"
            value={growthRate}
            onChange={(v) => setGrowthRate(clampNumber(v, 0, 15))}
            min={0}
            max={12}
            step={0.5}
            formatValue={(v) => `${v.toFixed(1)}%`}
            helper="Stocks & Shares ISA historical average ~7% before inflation"
          />
          <SliderInput
            label="Years to grow"
            value={years}
            onChange={(v) => setYears(clampNumber(v, 1, 40))}
            min={1}
            max={40}
            step={1}
            formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
            helper="You must be under 40 to open a LISA. Funds can be accessed from 60 for retirement."
          />
          <InputField
            label="Already contributed to LISA"
            prefix="£"
            value={alreadyContributed.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAlreadyContributed(validateCurrency(Number(raw) || 0));
            }}
            helper="Total amount already saved in your LISA (not including bonuses)"
          />
          <div className="bg-emerald-50/80 border border-emerald-200/60 rounded-card p-4 hover:bg-emerald-100 hover:border-emerald-400 hover:shadow-md transition-all duration-300">
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald-600 mt-0.5 flex-shrink-0">
                <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              <p className="text-xs text-emerald-800 leading-relaxed">
                <strong>2024-25 LISA rules:</strong> You get a 25% government bonus on contributions up to £4,000/year. Withdrawals for a first home (up to £450k) or retirement (60+) are penalty-free. All other withdrawals incur a 6.25% charge — you lose the bonus and pay an additional penalty.
              </p>
            </div>
          </div>
          {goal === "other" && (
            <div className="bg-red-50/80 border border-red-200/60 rounded-card p-4 hover:bg-red-100 hover:border-red-400 hover:shadow-md transition-all duration-300">
              <div className="flex items-start gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-600 mt-0.5 flex-shrink-0">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="15" y1="9" x2="9" y2="15"/>
                  <line x1="9" y1="9" x2="15" y2="15"/>
                </svg>
                <p className="text-xs text-red-800 leading-relaxed">
                  <strong>Withdrawal penalty warning:</strong> A non-qualifying withdrawal will cost you {formatGBP(Math.round(displayPenalty))} on a balance of {formatGBP(Math.round(displayBalanceWithLISA))}. This is the 6.25% charge applied by NS&I.
                </p>
              </div>
            </div>
          )}
        </>
      }
      right={
        <>
          <ResultCard
            label="LISA Balance"
            value={formatGBP(Math.round(displayBalanceWithLISA))}
            sublabel={`after ${years} years with 25% bonus`}
            variant="primary"
          />

          {goal !== "other" ? (
            <ResultCard
              label="Net Withdrawal (Qualifying)"
              value={formatGBP(Math.round(displayBalanceWithLISA))}
              sublabel="No penalty — you keep everything"
              variant="accent"
            />
          ) : (
            <ResultCard
              label="Net After Penalty"
              value={formatGBP(Math.round(displayNetProceeds))}
              sublabel={`-${formatGBP(Math.round(displayPenalty))} penalty (6.25%)`}
              variant="primary"
            />
          )}

          <ResultCard
            label="Government Bonus"
            value={formatGBP(Math.round(displayTotalBonusReceived))}
            sublabel="Free money from HMRC"
            variant="accent"
          />

          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-emerald-500/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/40 transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Balance Breakdown</p>
            </div>
            {[
              { label: "Your contributions", value: formatGBP(Math.round(cappedAnnual * years)), color: "text-primary" },
              { label: "Government bonuses received", value: formatGBP(Math.round(displayTotalBonusReceived)), color: "text-green-700" },
              { label: "Investment growth", value: formatGBP(Math.round(displayBalanceWithLISA - cappedAnnual * years - displayTotalBonusReceived)), color: "text-primary" },
              { label: "Without LISA (plain savings)", value: formatGBP(Math.round(apiResult?.balanceWithoutLISA ?? clientBalanceWithoutLISA)), color: "text-secondary" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${color}`}>{value}</span>
              </div>
            ))}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">LISA advantage over plain savings</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">+{formatGBP(Math.round(displayTotalBonusReceived))}</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/40 transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">LISA vs Pension Comparison</p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-1">
              <p className="text-xs text-blue-900">
                <strong>Your LISA contribution:</strong> {formatGBP(cappedAnnual)}/yr + {formatGBP(Math.round(annualBonus))} bonus (25%) = <strong>{formatGBP(cappedAnnual + annualBonus)}</strong>/yr into LISA
              </p>
              <p className="text-xs text-blue-900 mt-1">
                <strong>Pension equivalent (basic rate):</strong> {formatGBP(annualContribution)} gross = {formatGBP(Math.round(annualContribution * 0.80))} net cost + {formatGBP(Math.round(pensionEmployerMatch))} employer match = <strong>{formatGBP(pensionTotalAnnual)}</strong>/yr total contribution
              </p>
            </div>
            {[
              { label: "LISA annual inflow (you + bonus)", value: formatGBP(Math.round(cappedAnnual + annualBonus)), color: "text-green-700" },
              { label: "Pension annual inflow (you + employer)", value: formatGBP(Math.round(pensionTotalAnnual)), color: "text-primary" },
              { label: "LISA immediate return", value: `+${formatGBP(Math.round(lisaImmediateBonus))} (${((lisaImmediateBonus / annualContribution) * 100).toFixed(0)}%)` },
              { label: "LISA withdrawal age", value: "60 (or first home)" },
              { label: "Pension withdrawal age", value: "55–57 (currently)" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${color}`}>{value}</span>
              </div>
            ))}
          </div>

          {goal === "first_home" && (
            <div className="rounded-card border border-emerald-200 bg-emerald-50/80 p-5 flex flex-col gap-2 hover:shadow-md transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald-600">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-emerald-600 font-medium">Qualifying First Home Purchase</p>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed">
                The property must be under £450,000, you must be a first-time buyer, and you must use a mortgage. The LISA must be at least 12 months old. You can use up to the Lifetime ISA limit toward your purchase.
              </p>
            </div>
          )}

          {goal === "retirement" && (
            <div className="rounded-card border border-emerald-200 bg-emerald-50/80 p-5 flex flex-col gap-2 hover:shadow-md transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald-600">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-emerald-600 font-medium">Qualifying Retirement Withdrawal (60+)</p>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed">
                From age 60, you can withdraw your LISA savings tax-free — including the government bonus. There is no requirement to buy an annuity or drawdown. It functions like a tax-free pension wrapper.
              </p>
            </div>
          )}
        </>
      }
    />
    </>
  );
}
