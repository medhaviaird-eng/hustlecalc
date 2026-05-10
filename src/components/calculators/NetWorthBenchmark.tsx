"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency } from "@/lib/numberFormat";
import { validateCurrency, clampNumber } from "@/lib/validation";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

// Benchmark data: [minAge, median, p50, p75]
const BENCHMARK_DATA: Record<string, { p25: number; median: number; p75: number }> = {
  "25-29": { p25: 8000, median: 25000, p75: 50000 },
  "30-34": { p25: 27000, median: 60000, p75: 120000 },
  "35-39": { p25: 55000, median: 120000, p75: 240000 },
  "40-44": { p25: 80000, median: 180000, p75: 380000 },
  "45-49": { p25: 100000, median: 230000, p75: 500000 },
  "50-54": { p25: 120000, median: 280000, p75: 600000 },
  "55+":   { p25: 150000, median: 350000, p75: 750000 },
};

function getAgeBucket(age: number): string {
  if (age < 25) return "25-29"; // Under-25s map to youngest benchmark bracket (no "20-24" data exists)
  if (age < 30) return "25-29";
  if (age < 35) return "30-34";
  if (age < 40) return "35-39";
  if (age < 45) return "40-44";
  if (age < 50) return "45-49";
  if (age < 55) return "50-54";
  return "55+";
}

function computePercentile(netWorth: number, benchmark: { p25: number; median: number; p75: number }): number {
  // Handle zero or negative net worth: clamp to 0 for percentile calc
  const clampedNetWorth = Math.max(0, netWorth);
  if (clampedNetWorth <= benchmark.p25) {
    // Linear between 0 and 25
    const ratio = clampedNetWorth / benchmark.p25;
    return Math.round(ratio * 25);
  } else if (clampedNetWorth <= benchmark.median) {
    // Linear between 25 and 50
    const ratio = (clampedNetWorth - benchmark.p25) / (benchmark.median - benchmark.p25);
    return Math.round(25 + ratio * 25);
  } else if (clampedNetWorth <= benchmark.p75) {
    // Linear between 50 and 75
    const ratio = (clampedNetWorth - benchmark.median) / (benchmark.p75 - benchmark.median);
    return Math.round(50 + ratio * 25);
  } else {
    // Above p75 — give realistic ceiling
    const ratio = (clampedNetWorth - benchmark.p75) / benchmark.p75;
    const bonus = Math.min(24, Math.round(ratio * 50));
    return Math.min(99, 75 + bonus);
  }
}

interface NetWorthInputs {
  currentAge: number;
  annualIncome: number;
  investments: number;
  homeEquity: number;
  cash: number;
  mortgage: number;
  otherDebt: number;
}

const INITIAL: NetWorthInputs = {
  currentAge: 32,
  annualIncome: 80000,
  investments: 45000,
  homeEquity: 80000,
  cash: 10000,
  mortgage: 200000,
  otherDebt: 15000,
};

export function NetWorthBenchmark() {
  const [inputs, setInputs] = useState<NetWorthInputs>(INITIAL);

  const update = useCallback(<K extends keyof NetWorthInputs>(
    key: K,
    value: NetWorthInputs[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  const netWorth = inputs.investments + inputs.homeEquity + inputs.cash - inputs.mortgage - inputs.otherDebt;
  const wealthMultiplier = inputs.annualIncome > 0 ? netWorth / inputs.annualIncome : 0;

  const ageBucket = getAgeBucket(inputs.currentAge);
  const benchmark = BENCHMARK_DATA[ageBucket] ?? BENCHMARK_DATA["30-34"];
  const percentile = computePercentile(netWorth, benchmark);
  const topPercent = Math.max(1, 100 - percentile);

  // Chart data: 3 bars + your net worth reference line
  const chartData = [
    { label: "25th %ile", value: benchmark.p25, bucket: "p25" },
    { label: "Median", value: benchmark.median, bucket: "median" },
    { label: "75th %ile", value: benchmark.p75, bucket: "p75" },
  ];

  const shareUrl = buildShareUrl("/tools/net-worth-benchmark", {
    currentAge: inputs.currentAge,
    annualIncome: inputs.annualIncome,
    investments: inputs.investments,
    homeEquity: inputs.homeEquity,
    cash: inputs.cash,
    mortgage: inputs.mortgage,
    otherDebt: inputs.otherDebt,
  });

  const handleShareResult = useCallback(async () => {
    await copyToClipboard(
      `My net worth is ${formatCurrency(netWorth)} — top ${topPercent}% for my age group. Calculate yours: ${shareUrl}`
    );
  }, [netWorth, topPercent, shareUrl]);

  const totalAssets = inputs.investments + inputs.homeEquity + inputs.cash;
  const totalLiabilities = inputs.mortgage + inputs.otherDebt;

  const resultsSummary = `Net Worth: ${formatCurrency(netWorth)} — Top ${topPercent}% for age group ${ageBucket}`;

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-emerald-500/10 border border-primary/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-emerald-600 flex items-center justify-center shadow-lg shadow-primary/20">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white" aria-hidden="true">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="M2 10h20" />
            <path d="M12 4v6" />
            <path d="M7 15h10" />
            <path d="M7 18h6" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-secondary mb-1">Wealth</p>
          <h2 className="font-serif text-2xl text-primary mb-1">Net Worth Benchmark</h2>
          <p className="text-sm text-secondary leading-relaxed">See how your net worth compares by age</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <div className="flex flex-col gap-5">
      <InputField
        label="Current age"
        suffix="years old"
        value={inputs.currentAge.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("currentAge", clampNumber(Number(raw) || 18, 18, 80));
        }}
        helper={`Benchmark peer group: ages ${ageBucket}`}
      />

      <InputField
        label="Annual income"
        prefix="$"
        value={inputs.annualIncome.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("annualIncome", validateCurrency(Number(raw) || 0));
        }}
        helper="Gross income before taxes"
      />

      <div className="border-t border-primary/10 pt-2">
        <p className="text-xs uppercase tracking-wider text-secondary font-medium mb-4">
          Assets
        </p>
        <div className="flex flex-col gap-4">
          <InputField
            label="Investments"
            prefix="$"
            value={inputs.investments.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9.]/g, "");
              update("investments", validateCurrency(Number(raw) || 0));
            }}
            helper="401k, IRA, brokerage accounts"
          />
          <InputField
            label="Home equity"
            prefix="$"
            value={inputs.homeEquity.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9.]/g, "");
              update("homeEquity", validateCurrency(Number(raw) || 0));
            }}
            helper="Home value minus remaining mortgage"
          />
          <InputField
            label="Cash & savings"
            prefix="$"
            value={inputs.cash.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9.]/g, "");
              update("cash", validateCurrency(Number(raw) || 0));
            }}
            helper="Checking, savings, CDs"
          />
        </div>
      </div>

      <div className="border-t border-primary/10 pt-2">
        <p className="text-xs uppercase tracking-wider text-secondary font-medium mb-4">
          Liabilities
        </p>
        <div className="flex flex-col gap-4">
          <InputField
            label="Mortgage balance"
            prefix="$"
            value={inputs.mortgage.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9.]/g, "");
              update("mortgage", validateCurrency(Number(raw) || 0));
            }}
            helper="Remaining mortgage principal"
          />
          <InputField
            label="Other debt"
            prefix="$"
            value={inputs.otherDebt.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9.]/g, "");
              update("otherDebt", validateCurrency(Number(raw) || 0));
            }}
            helper="Car loans, student loans, credit cards"
          />
        </div>
      </div>

      {/* Share button */}
      <div className="pt-2 flex flex-col gap-2">
        <button
          onClick={handleShareResult}
          className="inline-flex items-center gap-2 text-sm font-medium text-primary border border-primary/30 rounded-full px-4 py-2 hover:border-primary/60 hover:bg-primary/5 transition-all duration-200 w-fit"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M10 4L6 8M6 8L10 12M6 8H2a1 1 0 01-1-1V3a1 1 0 011-1h9a1 1 0 011 1v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Share result
        </button>
        {shareUrl && (
          <p className="text-xs text-secondary">Shares all inputs via URL</p>
        )}
      </div>
    </div>
  );

  const right = (
    <div className="flex flex-col gap-4">
      {/* 1. Net Worth — hero number */}
      <ResultCard
        label="Net Worth"
        value={formatCurrency(netWorth)}
        sublabel={
          netWorth >= 0
            ? "Total assets minus total liabilities"
            : "Negative net worth — focus on reducing high-interest debt"
        }
        variant="primary"
      />

      {/* 2. Wealth Multiplier */}
      <ResultCard
        label="Wealth Multiplier"
        value={`${wealthMultiplier.toFixed(1)}x`}
        sublabel={`Your annual income — a measure of financial independence`}
        variant="neutral"
      />

      {/* 3. Peer Comparison — the shareable result */}
      <div className="rounded-card border border-accent/40 bg-accent/5 p-6 text-center">
        <p className="text-xs uppercase tracking-wider text-primary mb-2">
          Peer Comparison
        </p>
        <p className="font-serif text-4xl md:text-5xl text-accent leading-tight mb-2">
          Top {topPercent}%
        </p>
        <p className="text-sm text-secondary">
          for your age group ({ageBucket})
        </p>
        <p className="text-xs text-secondary mt-3 leading-relaxed">
          {percentile >= 75
            ? "You're in the top quartile. Strong asset-building trajectory."
            : percentile >= 50
            ? "You're above median. Keep pushing — the next quartile is within reach."
            : percentile >= 25
            ? "You're building momentum. Focus on increasing assets and reducing liabilities."
            : "You're early in your journey. Consistent investing will close the gap over time."}
        </p>
      </div>

      {/* 4. Benchmark Chart */}
      <div className="rounded-card border border-primary/20 bg-surface p-5">
        <p className="text-xs uppercase tracking-wider text-primary font-medium mb-4">
          Benchmark: Ages {ageBucket}
        </p>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              barCategoryGap="30%"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-primary)" strokeOpacity={0.08} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--color-secondary)" }}
                tickLine={false}
                axisLine={{ stroke: "var(--color-primary)", strokeOpacity: 0.15 }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--color-secondary)" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) =>
                  v >= 1_000_000
                    ? `$${(v / 1_000_000).toFixed(0)}M`
                    : v >= 1000
                    ? `$${(v / 1000).toFixed(0)}K`
                    : `$${v}`
                }
                width={55}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-primary)",
                  borderRadius: "8px",
                  fontSize: 12,
                  color: "var(--color-primary)",
                }}
                formatter={(value: number) => [formatCurrency(value), "Net Worth"]}
              />
              <ReferenceLine
                y={netWorth}
                stroke="var(--color-accent)"
                strokeWidth={2}
                strokeDasharray="5 3"
                label={{
                  value: "You",
                  position: "right",
                  fontSize: 11,
                  fill: "var(--color-accent)",
                }}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.bucket}
                    fill={
                      entry.bucket === "median"
                        ? "var(--color-primary)"
                        : "var(--color-primary)"
                    }
                    fillOpacity={entry.bucket === "median" ? 1 : 0.5}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-secondary text-center mt-2">
          Dashed line = your net worth
        </p>
      </div>

      {/* 5. Assets vs Liabilities breakdown */}
      <div className="rounded-card border border-primary/20 bg-surface p-5">
        <p className="text-xs uppercase tracking-wider text-primary font-medium mb-4">
          Net Worth Breakdown
        </p>

        {/* Assets */}
        <p className="text-xs text-secondary mb-2">Assets</p>
        <div className="flex flex-col gap-1.5 mb-3">
          {[
            { label: "Investments", value: inputs.investments },
            { label: "Home equity", value: inputs.homeEquity },
            { label: "Cash & savings", value: inputs.cash },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between">
              <span className="text-sm text-secondary">{item.label}</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatCurrency(item.value)}
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-primary/15 pt-1.5 mt-1">
            <span className="text-sm font-semibold text-primary">Total Assets</span>
            <span className="text-sm font-bold text-primary tabular-nums">
              {formatCurrency(totalAssets)}
            </span>
          </div>
        </div>

        {/* Liabilities */}
        <p className="text-xs text-secondary mb-2">Liabilities</p>
        <div className="flex flex-col gap-1.5 mb-3">
          {[
            { label: "Mortgage", value: inputs.mortgage },
            { label: "Other debt", value: inputs.otherDebt },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between">
              <span className="text-sm text-secondary">{item.label}</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatCurrency(item.value)}
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-primary/15 pt-1.5 mt-1">
            <span className="text-sm font-semibold text-primary">Total Liabilities</span>
            <span className="text-sm font-bold text-primary tabular-nums">
              {formatCurrency(totalLiabilities)}
            </span>
          </div>
        </div>

        {/* Net Worth */}
        <div className="border-t-2 border-accent/40 pt-3 mt-1 flex items-center justify-between">
          <span className="text-base font-bold text-primary">Net Worth</span>
          <span className="text-base font-bold text-accent tabular-nums">
            {formatCurrency(netWorth)}
          </span>
        </div>
      </div>

      {/* Related Guide */}
      <div className="bg-primary/5 border border-primary/20 rounded-card p-4">
        <p className="font-sans font-semibold text-primary text-sm mb-1">
          Net Worth Benchmarks Guide
        </p>
        <p className="text-xs text-secondary mb-3 leading-relaxed">
          Learn how net worth benchmarks work by age, and the strategies to increase yours.
        </p>
        <Link
          href="/guides/net-worth-benchmarks-2026"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-accent transition-colors"
        >
          Read Guide →
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <CalculatorActions calculatorName="Net Worth Benchmark Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} calculatorSlug="net-worth-benchmark" />
    </>
  );
}
