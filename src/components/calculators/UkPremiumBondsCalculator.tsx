"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { clampNumber } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";
import { MISC_RATES } from "@/lib/uk-tax-data";
const MONTHLY_WIN_ODDS_PER_POUND = 1 / MISC_RATES.premiumBondsMonthlyOddsDivisor;

const PRIZE_TIERS = [
  { name: "£1,000,000", probability: 0.0000000033, rate: 1000000 },
  { name: "£100,000", probability: 0.000000066, rate: 100000 },
  { name: "£50,000", probability: 0.000000132, rate: 50000 },
  { name: "£25,000", probability: 0.000000264, rate: 25000 },
  { name: "£10,000", probability: 0.00000066, rate: 10000 },
  { name: "£5,000", probability: 0.00000132, rate: 5000 },
  { name: "£1,000", probability: 0.000099, rate: 1000 },
  { name: "£500", probability: 0.000297, rate: 500 },
  { name: "£100", probability: 0.00495, rate: 100 },
  { name: "£50", probability: 0.00495, rate: 50 },
  { name: "£25", probability: 0.0396, rate: 25 },
];

function calcMonthlyWinProbability(totalBonds: number): number {
  if (totalBonds <= 0) return 0;
  const probNoWin = Math.pow(1 - MONTHLY_WIN_ODDS_PER_POUND, totalBonds);
  return 1 - probNoWin;
}

function calcExpectedAnnualPrize(totalBonds: number): number {
  return totalBonds * MISC_RATES.premiumBondsPrizeRate;
}

function calcProbabilityOfNoWin(totalBonds: number, months: number): number {
  if (totalBonds <= 0) return 1;
  const monthlyProb = calcMonthlyWinProbability(totalBonds);
  return Math.pow(1 - monthlyProb, months);
}

export function UkPremiumBondsCalculator() {
  const [holding, setHolding] = useState(10000);
  const [years, setYears] = useState(5);
  const [savingsRate, setSavingsRate] = useState(4.5);

  const totalBonds = Math.floor(holding);
  const expectedAnnualPrize = calcExpectedAnnualPrize(totalBonds);

  const monthlyProb = calcMonthlyWinProbability(totalBonds);
  const annualProb = 1 - Math.pow(1 - monthlyProb, 12);
  const fiveYearProb = 1 - Math.pow(1 - monthlyProb, 60);
  const noWin10Years = calcProbabilityOfNoWin(totalBonds, 120);

  const savingsInterestAnnual = holding * (savingsRate / 100);
  const savingsInterest5yr = holding * (Math.pow(1 + savingsRate / 100, 5) - 1);
  const pbInterest5yr = totalBonds * MISC_RATES.premiumBondsPrizeRate * 5;

  const effectiveSavingsRate = savingsRate;

  const resultsSummary = `Holding: ${formatGBP(holding)} | Expected annual prize: ${formatGBP(Math.round(expectedAnnualPrize))} | Monthly odds: 1 in ${totalBonds > 0 ? Math.round(1 / monthlyProb).toLocaleString() : "—"}`;

  return (
    <>
      <CalculatorActions calculatorName="UK Premium Bonds Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-warning)]/10 border border-[var(--color-primary)]/15 p-6">
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
            <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
            <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-warning)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white" aria-hidden="true">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 8v4l3 3"/>
                  <path d="M9 2.5h6M9 21.5h6"/>
                </svg>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Savings</p>
                <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Premium Bonds Calculator</h2>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate your odds of winning and expected returns from NS&I Premium Bonds</p>
              </div>
            </div>
          </div>
        }
      left={
        <>
          <InputField
            label="Total holding"
            prefix="£"
            value={holding.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setHolding(clampNumber(Number(raw) || 0, 50000));
            }}
            helper="Minimum £25, maximum £50,000 per person. NS&I counts in whole £1 bonds."
          />
          <SliderInput
            label="Years to hold"
            value={years}
            onChange={(v) => setYears(clampNumber(v, 1, 25))}
            min={1}
            max={25}
            step={1}
            formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
          />
          <SliderInput
            label="Comparable savings rate (gross)"
            value={savingsRate}
            onChange={(v) => setSavingsRate(clampNumber(v, 0, 15))}
            min={0}
            max={10}
            step={0.1}
            formatValue={(v) => `${v.toFixed(1)}%`}
            helper="Compare with a regular savings account at the same rate"
          />
          <div className="bg-[var(--color-info)]/10 border border-[var(--color-info)]/40 rounded-card p-4 hover:bg-[var(--color-info)]/20 hover:border-[var(--color-info)]/60 hover:shadow-md transition-all duration-300">
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-info)] mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
              <p className="text-xs text-[var(--color-info)] leading-relaxed">
                <strong>How Premium Bonds work:</strong> NS&I holds a monthly prize draw. Each £1 bond has roughly a 1 in {MISC_RATES.premiumBondsMonthlyOddsDivisor.toLocaleString()} chance of winning any prize that month. Prizes are tax-free. The overall prize rate is currently around {(MISC_RATES.premiumBondsPrizeRate * 100).toFixed(2)}% — but this is an average, not a guaranteed return. You could win nothing, or win the £1 million jackpot.
              </p>
            </div>
          </div>
          <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/40 rounded-card p-4 hover:bg-[var(--color-warning)]/20 hover:border-[var(--color-warning)]/60 hover:shadow-md transition-all duration-300">
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)] mt-0.5 flex-shrink-0">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                <strong>No-win risk:</strong> With {formatGBP(holding)} invested, there is a {((1 - annualProb) * 100).toFixed(1)}% chance of winning nothing in any given year. Over {years} year{years > 1 ? "s" : ""}, the chance of at least one win is {(fiveYearProb * 100).toFixed(1)}%.
              </p>
            </div>
          </div>
        </>
      }
      right={
        <>
          <ResultCard
            label="Expected Annual Prize"
            value={formatGBP(Math.round(expectedAnnualPrize))}
            sublabel={`Tax-free (equiv. to ${(MISC_RATES.premiumBondsPrizeRate * 100).toFixed(1)}% gross)`}
            variant="primary"
          />
          <ResultCard
            label="Monthly Win Probability"
            value={`1 in ${totalBonds > 0 ? Math.round(1 / monthlyProb).toLocaleString() : "—"}`}
            sublabel={`${(monthlyProb * 100).toFixed(3)}% per month`}
            variant="accent"
          />
          <ResultCard
            label="Expected vs Savings"
            value={savingsRate > 0 ? `+${formatGBP(Math.round(expectedAnnualPrize - savingsInterestAnnual))}` : "N/A"}
            sublabel="Tax-free advantage per year"
            variant={expectedAnnualPrize > savingsInterestAnnual ? "primary" : "neutral"}
          />
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/40 transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Win Probability</p>
            </div>
            {[
              { label: `Chance of any win this month`, value: `${(monthlyProb * 100).toFixed(2)}%` },
              { label: `Chance of any win this year`, value: `${(annualProb * 100).toFixed(1)}%` },
              { label: `Chance of any win in ${years} year${years > 1 ? "s" : ""}`, value: `${(fiveYearProb * 100).toFixed(1)}%` },
              { label: `Chance of no win in 10 years`, value: `${(noWin10Years * 100).toFixed(1)}%` },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
              </div>
            ))}
          </div>
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/40 transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">vs Regular Savings ({savingsRate}% gross)</p>
            </div>
            {[
              { label: "Savings interest/year (gross)", value: formatGBP(Math.round(savingsInterestAnnual)), color: "text-[var(--color-text-secondary)]" },
              { label: "PB expected prize (tax-free)", value: formatGBP(Math.round(expectedAnnualPrize)), color: "text-[var(--color-success)]" },
              { label: "Tax-free advantage/year", value: savingsRate > 0 ? formatGBP(Math.round(expectedAnnualPrize - savingsInterestAnnual)) : "N/A", color: expectedAnnualPrize > savingsInterestAnnual ? "text-[var(--color-success)]" : "text-[var(--color-text-secondary)]" },
              { label: `5-year total savings interest`, value: formatGBP(Math.round(savingsInterest5yr)), color: "text-[var(--color-text-secondary)]" },
              { label: `5-year total PB prizes (est.)`, value: formatGBP(Math.round(pbInterest5yr)), color: "text-[var(--color-success)]" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${color}`}>{value}</span>
              </div>
            ))}
            <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Net 5-year advantage (PB)</span>
              <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
                {savingsRate > 0 ? formatGBP(Math.round(pbInterest5yr - savingsInterest5yr)) : "—"}
              </span>
            </div>
          </div>
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-2 hover:shadow-md hover:border-[var(--color-primary)]/30 transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Approximate Monthly Odds</p>
            </div>
            {[
              { tier: "£1,000,000 jackpot", odds: "1 in ~303 million" },
              { tier: "£1,000", odds: "1 in ~10,101" },
              { tier: "£500", odds: "1 in ~3,367" },
              { tier: "£100", odds: "1 in ~202" },
              { tier: "£25", odds: "1 in ~25" },
            ].map(({ tier, odds }) => (
              <div key={tier} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-1.5 -mx-2 rounded transition-colors">
                <span className="text-xs text-[var(--color-text-secondary)]">{tier}</span>
                <span className="text-xs font-semibold text-[var(--color-text-primary)] tabular-nums">{odds}</span>
              </div>
            ))}
          </div>
        </>
      }
    />
    </>
  );
}
