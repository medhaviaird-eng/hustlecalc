"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { UK_INFLATION_DATA } from "@/lib/uk-tax-data";
import { validateCurrency, clampNumber } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";

const LazyInflationChart = dynamic(
  () => import("./charts/InflationChart").then((m) => m.InflationChart),
  { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-xl bg-[var(--color-primary)]/5" /> }
);

function calcInflationAdjusted(
  amount: number,
  inflationRate: number,
  years: number
): number {
  // Guard against zero/negative inflation (deflation) — use 0.01% floor for realistic modelling
  const effectiveRate = Math.max(0.01, inflationRate);
  return amount / Math.pow(1 + effectiveRate / 100, years);
}

function calcHistoricalPurchasingPower(
  amount: number,
  yearsAgo: number
): number {
  if (yearsAgo <= 0) return amount;
  let result = amount;
  const currentYear = 2026; // fixed reference year for consistency
  const startYear = currentYear - yearsAgo;
  for (let i = 0; i < yearsAgo; i++) {
    const dataPoint = UK_INFLATION_DATA.find((d) => d.year === startYear + i);
    if (dataPoint) {
      result = result / (1 + dataPoint.rate / 100);
    } else {
      // Fall back to average rate if year not in dataset
      result = result / (1 + 2.5 / 100);
    }
  }
  return result;
}

export function UkInflationCalculator() {
  const [amount, setAmount] = useState(50000);
  const [years, setYears] = useState(10);
  const [customInflation, setCustomInflation] = useState<number | null>(null);
  const [compareMode, setCompareMode] = useState(false);

  const inflationRate = customInflation ?? 2.5;

  // Project future value with deflation (purchasing power decreases)
  const futurePurchasingPower = calcInflationAdjusted(amount, inflationRate, years);
  const lostPurchasingPower = Math.max(0, amount - futurePurchasingPower);
  const percentageLost = amount > 0 ? Math.max(0, (lostPurchasingPower / amount) * 100) : 0;

  const resultsSummary = `Amount: ${formatGBP(amount)} | Years: ${years} | Inflation: ${inflationRate}% | Future value: ${formatGBP(Math.round(futurePurchasingPower))}`;

  // Chart data - purchasing power over time
  const chartData = Array.from({ length: years + 1 }, (_, i) => {
    const yr = i;
    const purchasingPower = calcInflationAdjusted(amount, inflationRate, yr);
    return {
      year: yr,
      purchasingPower: Math.round(purchasingPower),
      original: amount,
    };
  });

  // Historical comparison (5, 10, 20 years ago)
  const historicalData = [5, 10, 20].map((yrs) => ({
    yearsAgo: yrs,
    purchasingPower: Math.round(calcHistoricalPurchasingPower(amount, yrs)),
    year: 2026 - yrs,
  }));

  // Common goods price comparison (illustrative)
  const commonGoods = [
    { name: "Loaf of bread", price2010: 1.36, priceNow: 1.65 },
    { name: "Pint of milk", price2010: 0.46, priceNow: 0.74 },
    { name: "Cinema ticket", price2010: 7.50, priceNow: 12.50 },
    { name: "Pint of beer", price2010: 3.20, priceNow: 5.50 },
    { name: "Coffee (cafe)", price2010: 2.80, priceNow: 4.50 },
  ];

  return (
    <div className="flex flex-col gap-10">
      <CalculatorActions calculatorName="UK Inflation Calculator" resultsSummary={resultsSummary} />

      <div
        className="flex items-center gap-3 animate-slide-up"
        style={{ animationDelay: '0ms' }}
      >
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-accent)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-primary)]/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-accent)]/10 rounded-full blur-2xl" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
              <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-[var(--color-text-primary)]">Inflation Impact Calculator</h2>
              <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">See how inflation erodes your money&apos;s purchasing power over time</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Amount to calculate purchasing power"
            prefix="£"
            value={amount.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAmount(validateCurrency(Number(raw) || 0, 100_000_000));
            }}
          />
          <SliderInput
            label="Time period"
            value={years}
            onChange={(v) => setYears(clampNumber(Math.round(v), 1, 50))}
            min={1}
            max={50}
            step={1}
            formatValue={(v) => `${v} year${v !== 1 ? 's' : ''}`}
          />
          <SliderInput
            label="Expected inflation rate"
            value={inflationRate}
            onChange={(v) => setCustomInflation(v)}
            min={0}
            max={15}
            step={0.5}
            formatValue={(v) => `${v}%`}
            helper="Bank of England target: 2%. UK average (2010-2026): ~2.8%"
          />
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="compareMode"
              checked={compareMode}
              onChange={(e) => setCompareMode(e.target.checked)}
              className="w-4 h-4 rounded border-[var(--color-primary)]/30 text-[var(--color-text-primary)] focus-visible:ring-[var(--color-primary)]"
            />
            <label htmlFor="compareMode" className="text-sm text-[var(--color-text-primary)] font-medium">
              Show historical comparison
            </label>
          </div>
          <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4 hover:bg-[var(--color-warning)]/20 transition-colors">
            <p className="text-xs text-[var(--color-warning)] leading-relaxed">
              <strong>Understanding inflation:</strong> Inflation measures how quickly prices rise over time. At 3% inflation, something costing £100 today will cost £103 next year. This means your money buys less in the future.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label={`Future Purchasing Power (${years}yr)`}
              value={formatGBP(Math.round(futurePurchasingPower))}
              sublabel={`At ${inflationRate}% annual inflation`}
              variant="primary"
            />
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 border border-[var(--color-primary)]/15 p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)]/10 flex items-center justify-center">
                <svg className="w-4 h-4 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Purchasing Power Impact</p>
            </div>
            {[
              { label: "Today's value", value: formatGBP(amount) },
              { label: `In ${years} years`, value: formatGBP(Math.round(futurePurchasingPower)) },
              { label: "Purchasing power lost", value: `-${formatGBP(Math.round(lostPurchasingPower))}`, color: "text-[var(--color-error)]" },
              { label: "Value lost", value: `${percentageLost.toFixed(1)}%`, color: "text-[var(--color-error)]" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className={`text-sm font-semibold tabular-nums ${color || 'text-[var(--color-text-primary)]'}`}>{value}</span>
              </div>
            ))}
          </div>

          {!compareMode && (
            <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/30 hover:shadow-md transition-all">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)]/10 flex items-center justify-center">
                  <svg className="w-4 h-4 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                  </svg>
                </div>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Historical Context</p>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                How much would <strong>{formatGBP(amount)}</strong> have bought in the past?
              </p>
              {historicalData.map(({ yearsAgo, purchasingPower, year }) => (
                <div key={yearsAgo} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                  <span className="text-sm text-[var(--color-text-secondary)]">{yearsAgo === 1 ? '1 year' : `${yearsAgo} years`} ago ({year})</span>
                  <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(purchasingPower)}</span>
                </div>
              ))}
            </div>
          )}

          {compareMode && (
            <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/30 hover:shadow-md transition-all">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)]/10 flex items-center justify-center">
                  <svg className="w-4 h-4 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    <line x1="3" y1="9" x2="21" y2="9"/>
                    <line x1="9" y1="21" x2="9" y2="9"/>
                  </svg>
                </div>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Everyday Prices Then vs Now</p>
              </div>
              {commonGoods.map(({ name, price2010, priceNow }) => (
                <div key={name} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                  <span className="text-sm text-[var(--color-text-secondary)]">{name}</span>
                  <span className="text-xs font-semibold text-[var(--color-text-primary)] tabular-nums">
                    {formatGBP2(price2010)} → {formatGBP2(priceNow)}
                  </span>
                </div>
              ))}
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed mt-2">
                Source: ONS historical price data. Individual items may vary.
              </p>
            </div>
          )}

          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-surface)] via-[var(--color-surface)] to-[var(--color-primary)]/5 border border-[var(--color-primary)]/15 p-6 flex flex-col gap-4 hover:border-[var(--color-primary)]/25 hover:shadow-xl hover:shadow-[var(--color-primary)]/10 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/80 flex items-center justify-center shadow-md shadow-[var(--color-primary)]/20">
                  <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="20" x2="18" y2="10"/>
                    <line x1="12" y1="20" x2="12" y2="4"/>
                    <line x1="6" y1="20" x2="6" y2="14"/>
                  </svg>
                </div>
                <p className="text-sm font-bold text-[var(--color-text-primary)]">Purchasing Power Over Time</p>
              </div>
              <div className="flex gap-4 text-xs">
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 bg-[var(--color-primary)] rounded" />
                  Your money&apos;s value
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 bg-[var(--color-accent)]/50 rounded" />
                  Original amount
                </span>
              </div>
            </div>
            <LazyInflationChart
              chartData={chartData}
              inflationRate={inflationRate}
              amount={amount}
              futurePurchasingPower={futurePurchasingPower}
              years={years}
            />
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-surface)] via-[var(--color-surface)] to-[var(--color-accent)]/5 border border-[var(--color-primary)]/15 p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-accent)]/10 transition-all duration-300">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)]/10 flex items-center justify-center">
                <svg className="w-4 h-4 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Protecting Your Purchasing Power</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { title: "ISAs & Pensions", body: "Cash ISA rates typically track inflation. Stocks & Shares ISAs historically outpace inflation long-term." },
                { title: "Real Returns", body: "A savings account paying 4% with 3% inflation gives a real return of just 1%. Check the \"real interest rate.\"" },
                { title: "State Pension", body: "The State Pension increases by the higher of CPI inflation, average earnings growth, or 2.5% (the \"triple lock\")." },
                { title: "Fixed vs Variable", body: "Fixed-rate mortgages protect against rate rises but lose out if rates fall. Variable rates move with inflation." },
              ].map(({ title, body }) => (
                <div key={title} className="bg-[var(--color-primary)]/5 rounded-lg p-3 hover:bg-[var(--color-primary)]/10 transition-colors cursor-default">
                  <p className="text-xs font-semibold text-[var(--color-text-primary)] mb-1">{title}</p>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
