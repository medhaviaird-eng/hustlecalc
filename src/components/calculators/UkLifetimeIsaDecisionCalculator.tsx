"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency, clampNumber } from "@/lib/validation";
import { ISA_LIMITS } from "@/lib/uk-tax-data";

// LISA constants 2024/25
const LISA_ANNUAL_LIMIT = ISA_LIMITS.lifetime; // £4,000
const LISA_BONUS_RATE = 0.25; // 25% government bonus
const LISA_WITHDRAWAL_PENALTY = 0.0625; // 6.25% — LISA closure charge + government bonus clawback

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

function calcWithdrawalPenalty(balance: number, goal: Goal): { penalty: number; netProceeds: number; penaltyRate: number } {
  if (goal === "first_home") {
    return { penalty: 0, netProceeds: balance, penaltyRate: 0 };
  }
  // Penalty on withdrawal for non-qualifying purpose:
  // HMRC charges 5% of the withdrawal + you lose the government bonus (25% of contributions)
  // The effective penalty is approximately 6.25% of the total balance withdrawn.
  const penalty = balance * LISA_WITHDRAWAL_PENALTY;
  return { penalty, netProceeds: balance - penalty, penaltyRate: LISA_WITHDRAWAL_PENALTY };
}

export function UkLifetimeIsaDecisionCalculator() {
  const [annualContribution, setAnnualContribution] = useState(4000);
  const [years, setYears] = useState(25);
  const [growthRate, setGrowthRate] = useState(5.0);
  const [goal, setGoal] = useState<Goal>("first_home");
  const [alreadyContributed, setAlreadyContributed] = useState(0);

  // Total annual LISA contribution (from all sources)
  const cappedAnnual = Math.min(annualContribution, LISA_ANNUAL_LIMIT);
  const annualBonus = cappedAnnual * LISA_BONUS_RATE;
  const yearsRemaining = Math.max(0, 40 - years); // assuming user is under 40
  const totalYears = years;

  // Balance without LISA (plain savings at same rate)
  const balanceWithoutLISA = calcLisaBalance(annualContribution, growthRate, totalYears, false);
  // Balance with LISA (including government bonus)
  const balanceWithLISA = calcLisaBalance(annualContribution, growthRate, totalYears, true);

  // Bonus accumulated
  const totalBonusReceived = balanceWithLISA - balanceWithoutLISA;

  // Penalty scenario (non-qualifying withdrawal)
  const { penalty, netProceeds, penaltyRate } = calcWithdrawalPenalty(balanceWithLISA, goal);

  // Comparison: pension vs LISA
  // Pension: 20%/40%/45% tax relief + employer match (assumed 5%) vs LISA: 25% bonus but locked until 60 or property
  const pensionGrossRate = 0.20; // assume basic rate for comparison
  const pensionNetCost = annualContribution * (1 - pensionGrossRate);
  const pensionEmployerMatch = annualContribution * 0.05;
  const pensionTotalAnnual = annualContribution + pensionEmployerMatch;

  // LISA advantage: immediate 25% bonus vs pension tax relief delayed to retirement
  const lisaImmediateBonus = annualContribution * LISA_BONUS_RATE;

  // House purchase calculation
  const propertyPriceAssumption = 300000;
  const isFirstTimeBuyer = true;

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-emerald-500/10 p-6 animate-slide-up">
        <div className="absolute top-0 right-0 w-28 h-28 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-emerald-500/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shadow-sm border border-primary/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-0.5">Savings & Investments</p>
            <h2 className="font-serif text-2xl text-primary">Lifetime ISA (LISA) Decision Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Compare house purchase vs retirement savings, see the 25% government bonus and withdrawal penalties</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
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
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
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
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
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
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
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
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '250ms' }}>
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
          </div>

          <div className="bg-emerald-50/80 border border-emerald-200/60 rounded-card p-4 animate-slide-up hover:bg-emerald-100 hover:border-emerald-400 hover:shadow-md transition-all duration-300" style={{ animationDelay: '300ms' }}>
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
            <div className="bg-red-50/80 border border-red-200/60 rounded-card p-4 animate-slide-up hover:bg-red-100 hover:border-red-400 hover:shadow-md transition-all duration-300">
              <div className="flex items-start gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-600 mt-0.5 flex-shrink-0">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="15" y1="9" x2="9" y2="15"/>
                  <line x1="9" y1="9" x2="15" y2="15"/>
                </svg>
                <p className="text-xs text-red-800 leading-relaxed">
                  <strong>Withdrawal penalty warning:</strong> A non-qualifying withdrawal will cost you {formatGBP(Math.round(penalty))} on a balance of {formatGBP(Math.round(balanceWithLISA))}. This is the 6.25% charge applied by NS&I.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label="LISA Balance"
              value={formatGBP(Math.round(balanceWithLISA))}
              sublabel={`after ${years} years with 25% bonus`}
              variant="primary"
            />
          </div>

          {goal !== "other" ? (
            <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
              <ResultCard
                label="Net Withdrawal (Qualifying)"
                value={formatGBP(Math.round(balanceWithLISA))}
                sublabel="No penalty — you keep everything"
                variant="accent"
              />
            </div>
          ) : (
            <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
              <ResultCard
                label="Net After Penalty"
                value={formatGBP(Math.round(netProceeds))}
                sublabel={`-${formatGBP(Math.round(penalty))} penalty (6.25%)`}
                variant="primary"
              />
            </div>
          )}

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
            <ResultCard
              label="Government Bonus"
              value={formatGBP(Math.round(totalBonusReceived))}
              sublabel="Free money from HMRC"
              variant="accent"
            />
          </div>

          {/* Bonus breakdown */}
          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-emerald-500/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Balance Breakdown</p>
            </div>
            {[
              { label: "Your contributions", value: Math.round(cappedAnnual * years), color: "text-primary" },
              { label: "Government bonuses received", value: Math.round(totalBonusReceived), color: "text-green-700" },
              { label: "Investment growth", value: Math.round(balanceWithLISA - cappedAnnual * years - totalBonusReceived), color: "text-primary" },
              { label: "Without LISA (plain savings)", value: Math.round(balanceWithoutLISA), color: "text-secondary" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${color}`}>{formatGBP(value)}</span>
              </div>
            ))}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">LISA advantage over plain savings</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">+{formatGBP(Math.round(totalBonusReceived))}</span>
            </div>
          </div>

          {/* LISA vs Pension comparison */}
          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">LISA vs Pension Comparison</p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-1">
              <p className="text-xs text-blue-800">
                <strong>Your LISA contribution:</strong> {formatGBP(cappedAnnual)}/yr + {formatGBP(Math.round(annualBonus))} bonus (25%) = <strong>{formatGBP(cappedAnnual + annualBonus)}</strong>/yr into LISA
              </p>
              <p className="text-xs text-blue-800 mt-1">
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

          {/* Penalty scenario */}
          {goal === "other" && (
            <div className="rounded-card border border-red-200 bg-red-50/80 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-md transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-600">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="15" y1="9" x2="9" y2="15"/>
                  <line x1="9" y1="9" x2="15" y2="15"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-red-600 font-medium">Non-Qualifying Withdrawal</p>
              </div>
              {[
                { label: "Gross LISA balance", value: formatGBP(Math.round(balanceWithLISA)) },
                { label: "Withdrawal penalty (6.25%)", value: `-${formatGBP(Math.round(penalty))}` },
                { label: "Net proceeds to you", value: formatGBP(Math.round(netProceeds)) },
                { label: "What you'd keep", value: `${((netProceeds / balanceWithLISA) * 100).toFixed(1)}% of your balance` },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-red-800">{label}</span>
                  <span className="text-sm font-bold text-red-700 tabular-nums">{value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Qualifying goal info */}
          {goal === "first_home" && (
            <div className="rounded-card border border-emerald-200 bg-emerald-50/80 p-5 flex flex-col gap-2 animate-slide-up hover:shadow-md transition-all duration-300">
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
            <div className="rounded-card border border-emerald-200 bg-emerald-50/80 p-5 flex flex-col gap-2 animate-slide-up hover:shadow-md transition-all duration-300">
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
        </div>
      </div>
    </div>
  );
}
