"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { clampNumber } from "@/lib/validation";

// NS&I Premium Bonds rates and prize structure (approx. as of late 2024/early 2025)
// The prize rate (4.00%) is the overall expected return per year.
// Each £1 bond has approximately a 1 in 21,000 chance of winning any prize in a given month.
const OVERALL_PRIZE_RATE = 0.0400; // 4.00% annual prize rate (tax-free)
const MONTHLY_WIN_ODDS_PER_POUND = 1 / 21000; // approx monthly odds per £1

// Approximate prize distribution (NS&I publishes these annually)
// These are approximate monthly probabilities for the main prize tiers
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

// Approximate monthly probability of winning *anything* with £1
// Derived from the 4% overall prize rate: rate / 12 / 21,000 ≈ 1-in-63,000 monthly per £1
const MONTHLY_ANY_PRIZE_PROBABILITY = OVERALL_PRIZE_RATE / 12 / 21000 * 21000; // ≈ 1 in 21,000 per £1 per month

// For £25 bond minimum, odds scale differently. NS&I works in units of £1.
function calcMonthlyWinProbability(totalBonds: number): number {
  if (totalBonds <= 0) return 0;
  // Each £1 has 1-in-21,000 monthly chance. Probability of NOT winning = (1 - 1/21000)^bonds
  // Probability of winning = 1 - (1 - 1/21000)^bonds
  const probNoWin = Math.pow(1 - 1 / 21000, totalBonds);
  return 1 - probNoWin;
}

function calcExpectedAnnualPrize(totalBonds: number): number {
  return totalBonds * OVERALL_PRIZE_RATE;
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

  const totalBonds = Math.floor(holding); // NS&I counts in whole £1 units
  const expectedAnnualPrize = calcExpectedAnnualPrize(totalBonds);
  const expectedMonthlyPrize = expectedAnnualPrize / 12;

  const monthlyProb = calcMonthlyWinProbability(totalBonds);
  const annualProb = 1 - Math.pow(1 - monthlyProb, 12);
  const fiveYearProb = 1 - Math.pow(1 - monthlyProb, 60);
  const noWin10Years = calcProbabilityOfNoWin(totalBonds, 120);

  // Compare with savings account
  const savingsInterestAnnual = holding * (savingsRate / 100);
  const savingsInterest5yr = holding * (Math.pow(1 + savingsRate / 100, 5) - 1);
  const pbInterest5yr = totalBonds * OVERALL_PRIZE_RATE * 5;

  // Effective rate comparison (tax-free PB vs gross savings)
  // Basic rate taxpayer: savings interest taxable at 20%
  // Higher rate: 40%, additional: 45%
  // PB prizes are always tax-free
  const effectiveSavingsRate = savingsRate; // gross rate for comparison

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-accent/10 p-6 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-28 h-28 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-primary/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shadow-sm border border-primary/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <circle cx="12" cy="12" r="10"/>
              <path d="M12 8v4l3 3"/>
              <path d="M9 2.5h6M9 21.5h6"/>
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-0.5">Savings</p>
            <h2 className="font-serif text-2xl text-primary">Premium Bonds Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Calculate your odds of winning and expected returns from NS&I Premium Bonds</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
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
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <SliderInput
              label="Years to hold"
              value={years}
              onChange={(v) => setYears(clampNumber(v, 1, 25))}
              min={1}
              max={25}
              step={1}
              formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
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
          </div>

          <div className="bg-blue-50/80 border border-blue-200/60 rounded-card p-4 animate-slide-up hover:bg-blue-100 hover:border-blue-400 hover:shadow-md transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-600 mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
              <p className="text-xs text-blue-800 leading-relaxed">
                <strong>How Premium Bonds work:</strong> NS&I holds a monthly prize draw. Each £1 bond has roughly a 1 in 21,000 chance of winning any prize that month. Prizes are tax-free. The overall prize rate is currently around 4.00% — but this is an average, not a guaranteed return. You could win nothing, or win the £1 million jackpot.
              </p>
            </div>
          </div>

          <div className="bg-amber-50/80 border border-amber-200/60 rounded-card p-4 animate-slide-up hover:bg-amber-100 hover:border-amber-400 hover:shadow-md transition-all duration-300" style={{ animationDelay: '250ms' }}>
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>No-win risk:</strong> With {formatGBP(holding)} invested, there is a {((1 - annualProb) * 100).toFixed(1)}% chance of winning nothing in any given year. Over {years} year{years > 1 ? "s" : ""}, the chance of at least one win is {(fiveYearProb * 100).toFixed(1)}%.
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label="Expected Annual Prize"
              value={formatGBP(Math.round(expectedAnnualPrize))}
              sublabel="Tax-free (equiv. to 4.0% gross)"
              variant="primary"
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <ResultCard
              label="Monthly Win Probability"
              value={`1 in ${totalBonds > 0 ? Math.round(1 / monthlyProb).toLocaleString() : "—"}`}
              sublabel={`${(monthlyProb * 100).toFixed(3)}% per month`}
              variant="accent"
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
            <ResultCard
              label="Expected vs Savings"
              value={savingsRate > 0 ? `+${formatGBP(Math.round(expectedAnnualPrize - savingsInterestAnnual))}` : "N/A"}
              sublabel="Tax-free advantage per year"
              variant={expectedAnnualPrize > savingsInterestAnnual ? "primary" : "neutral"}
            />
          </div>

          {/* Win probability card */}
          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Win Probability</p>
            </div>
            {[
              { label: `Chance of any win this month`, value: `${(monthlyProb * 100).toFixed(2)}%` },
              { label: `Chance of any win this year`, value: `${(annualProb * 100).toFixed(1)}%` },
              { label: `Chance of any win in ${years} year${years > 1 ? "s" : ""}`, value: `${(fiveYearProb * 100).toFixed(1)}%` },
              { label: `Chance of no win in 10 years`, value: `${(noWin10Years * 100).toFixed(1)}%` },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">{label}</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{value}</span>
              </div>
            ))}
          </div>

          {/* Comparison card */}
          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">vs Regular Savings ({savingsRate}% gross)</p>
            </div>
            {[
              { label: "Savings interest/year (gross)", value: formatGBP(Math.round(savingsInterestAnnual)), color: "text-secondary" },
              { label: "PB expected prize (tax-free)", value: formatGBP(Math.round(expectedAnnualPrize)), color: "text-green-700" },
              { label: "Tax-free advantage/year", value: savingsRate > 0 ? formatGBP(Math.round(expectedAnnualPrize - savingsInterestAnnual)) : "N/A", color: expectedAnnualPrize > savingsInterestAnnual ? "text-green-700" : "text-secondary" },
              { label: `5-year total savings interest`, value: formatGBP(Math.round(savingsInterest5yr)), color: "text-secondary" },
              { label: `5-year total PB prizes (est.)`, value: formatGBP(Math.round(pbInterest5yr)), color: "text-green-700" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${color}`}>{value}</span>
              </div>
            ))}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net 5-year advantage (PB)</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                {savingsRate > 0 ? formatGBP(Math.round(pbInterest5yr - savingsInterest5yr)) : "—"}
              </span>
            </div>
          </div>

          {/* Prize breakdown */}
          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-2 animate-slide-up hover:shadow-md hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '300ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Approximate Monthly Odds</p>
            </div>
            {[
              { tier: "£1,000,000 jackpot", odds: "1 in ~303 million" },
              { tier: "£1,000", odds: "1 in ~10,101" },
              { tier: "£500", odds: "1 in ~3,367" },
              { tier: "£100", odds: "1 in ~202" },
              { tier: "£25", odds: "1 in ~25" },
            ].map(({ tier, odds }) => (
              <div key={tier} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-1.5 -mx-2 rounded transition-colors">
                <span className="text-xs text-secondary">{tier}</span>
                <span className="text-xs font-semibold text-primary tabular-nums">{odds}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
