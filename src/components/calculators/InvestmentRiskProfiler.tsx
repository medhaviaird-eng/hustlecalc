"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card } from "@/components/ui/Card";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent, formatYears, formatNumber } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";
import {
  classifyRiskProfile,
  getPortfolioRecommendation,
  comparePortfolioOptions,
  getSavingsRateSignal,
  getMarketSignal,
  getAccountPriority,
  getAffiliateLink,
  type RiskProfile,
} from "@/lib/investment-rules";

const FUND_DESCRIPTIONS: Record<string, string> = {
  VTI: "Total US stock market — broad, low-cost, everywhere",
  VXUS: "International stocks — diversify outside the US",
  BND: "Total bond market — stability and income",
  VEA: "Developed international markets — global exposure",
  AVUV: "Small-cap value — higher risk, higher potential return",
  VTIP: "Inflation-protected bonds — protects purchasing power",
};

// Account priority explanations
const ACCOUNT_EXPLANATIONS: Record<string, string> = {
  "401k": "Pre-tax contributions reduce taxable income now. Always capture the full match first.",
  "Roth IRA": "Tax-free growth and withdrawals in retirement. Best if you expect higher taxes later.",
  "HSA": "Triple tax advantage — contributions, growth, and qualified withdrawals all tax-free.",
  Taxable: "After maxing tax-advantaged accounts, invest remaining here in low-cost index funds.",
};

interface ProfileInputs {
  currentAge: number;
  targetRetirementAge: number;
  currentSavings: number;
  monthlyContribution: number;
  annualIncome: number;
  annualExpenses: number;
  comfortWithVolatility: number;
  emergencyFundStatus: string;
}

const INITIAL: ProfileInputs = {
  currentAge: 30,
  targetRetirementAge: 55,
  currentSavings: 30000,
  monthlyContribution: 800,
  annualIncome: 80000,
  annualExpenses: 55000,
  comfortWithVolatility: 3,
  emergencyFundStatus: "Fully funded (6+ months)",
};

const EMERGENCY_OPTIONS = [
  "Fully funded (6+ months)",
  "Partially funded (1-6 months)",
  "None",
];

function getBenchmarkData(currentSavings: number, monthlyContribution: number, yearsToRetirement: number, recommendedProfile: RiskProfile) {
  return comparePortfolioOptions({
    currentSavings,
    monthlyContribution,
    years: yearsToRetirement,
    recommendedProfile,
  });
}

function getPercentileRank(value: number, median: number, p75: number): number {
  if (value <= median) {
    const p25 = median * 0.32; // approximate p25 from median
    return value <= p25 ? 5 + (value / p25) * 20 : 25 + ((value - p25) / (median - p25)) * 25;
  } else {
    return 50 + ((value - median) / (p75 - median)) * 50;
  }
}

// Dynamic chart wrapper to avoid SSR issues with Recharts
function ComparisonChart({
  data,
  maxYears,
}: {
  data: { year: number; conservative: number; recommended: number; aggressive: number }[];
  maxYears: number;
}) {
  return (
    <div className="rounded-card border border-primary/20 bg-surface p-6">
      <p className="text-xs uppercase tracking-wider text-primary font-medium mb-4">
        30-Year Portfolio Projection
      </p>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-primary)" strokeOpacity={0.08} />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 12, fill: "var(--color-secondary)" }}
              tickLine={false}
              axisLine={{ stroke: "var(--color-primary)", strokeOpacity: 0.15 }}
              label={{
                value: "Years",
                position: "insideBottomRight",
                offset: -5,
                fontSize: 11,
                fill: "var(--color-secondary)",
              }}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "var(--color-secondary)" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) =>
                v >= 1_000_000
                  ? `$${(v / 1_000_000).toFixed(1)}M`
                  : v >= 1000
                  ? `$${(v / 1000).toFixed(0)}K`
                  : `$${v}`
              }
              width={58}
            />
            <Tooltip
              contentStyle={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-primary)",
                borderRadius: "8px",
                fontSize: 12,
                color: "var(--color-primary)",
              }}
              formatter={(value: number, name: string) => [
                formatCurrency(value),
                name.charAt(0).toUpperCase() + name.slice(1),
              ]}
              labelFormatter={(year: number) => `Year ${year}`}
            />
            <Legend
              wrapperStyle={{ fontSize: 12, color: "var(--color-secondary)" }}
            />
            <Line
              type="monotone"
              dataKey="conservative"
              stroke="#94a3b8"
              strokeWidth={2}
              dot={false}
              name="Conservative (40/60)"
              activeDot={{ r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="recommended"
              stroke="#2d6a4f"
              strokeWidth={2.5}
              dot={false}
              name="Recommended"
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="aggressive"
              stroke="#c0392b"
              strokeWidth={2}
              strokeDasharray="5 3"
              dot={false}
              name="Aggressive (85/15)"
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-secondary text-center mt-3">
        Projected at 7% annual return. Does not account for inflation or taxes.
      </p>
    </div>
  );
}

export function InvestmentRiskProfiler() {
  const [inputs, setInputs] = useState<ProfileInputs>(INITIAL);
  const chartRef = useRef<HTMLDivElement>(null);
  const [chartVisible, setChartVisible] = useState(false);

  const update = useCallback(<K extends keyof ProfileInputs>(
    key: K,
    value: ProfileInputs[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  // Compute values
  const yearsToRetirement = Math.max(1, inputs.targetRetirementAge - inputs.currentAge);
  const savingsRate = (inputs.annualIncome - inputs.annualExpenses) / inputs.annualIncome;
  const netWorthMultiple = inputs.annualExpenses > 0 ? inputs.currentSavings / inputs.annualExpenses : 0;

  const profile = useMemo(
    () =>
      classifyRiskProfile({
        age: inputs.currentAge,
        savingsRate,
        yearsToRetirement,
        netWorthMultiple,
      }),
    [inputs.currentAge, savingsRate, yearsToRetirement, netWorthMultiple]
  );

  const portfolio = useMemo(
    () => getPortfolioRecommendation(profile),
    [profile]
  );

  const signal = useMemo(() => getMarketSignal(), []);
  const accountPriority = useMemo(() => getAccountPriority(), []);
  const savingsRateMsg = useMemo(() => getSavingsRateSignal(savingsRate), [savingsRate]);
  const chartData = useMemo(() => {
    const comparison = getBenchmarkData(
      inputs.currentSavings,
      inputs.monthlyContribution,
      Math.min(yearsToRetirement, 30),
      profile
    );
    const maxLen = Math.max(
      comparison.conservative.length,
      comparison.recommended.length,
      comparison.aggressive.length
    );
    return Array.from({ length: maxLen }, (_, i) => ({
      year: i,
      conservative: comparison.conservative[i]?.value ?? 0,
      recommended: comparison.recommended[i]?.value ?? 0,
      aggressive: comparison.aggressive[i]?.value ?? 0,
    }));
  }, [inputs.currentSavings, inputs.monthlyContribution, yearsToRetirement, profile]);

  // Intersection Observer for chart animation
  useEffect(() => {
    if (!chartRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setChartVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(chartRef.current);
    return () => observer.disconnect();
  }, []);

  const shareUrl = buildShareUrl("/tools/investment-risk-profiler", {
    currentAge: inputs.currentAge,
    targetRetirementAge: inputs.targetRetirementAge,
    currentSavings: inputs.currentSavings,
    monthlyContribution: inputs.monthlyContribution,
    annualIncome: inputs.annualIncome,
    annualExpenses: inputs.annualExpenses,
    comfortWithVolatility: inputs.comfortWithVolatility,
    emergencyFundStatus: inputs.emergencyFundStatus,
  });

  const handleShareResult = useCallback(async () => {
    const profileLabel = profile.charAt(0).toUpperCase() + profile.slice(1);
    await copyToClipboard(
      `My investment risk profile is ${profileLabel}. My recommended portfolio is ${portfolio.stocks}% stocks / ${portfolio.bonds}% bonds — via GrindStack Investment Risk Profiler`
    );
  }, [profile, portfolio]);

  const profileDescriptions: Record<RiskProfile, string> = {
    aggressive:
      "You're comfortable with market swings and focused on long-term growth. With time on your side, a heavily equity-weighted portfolio is appropriate.",
    growth:
      "You want meaningful growth while maintaining some stability. A growth-oriented mix captures market upside while keeping bonds as a buffer.",
    moderate:
      "You balance growth and stability. A 60/40 split is the classic 'all-weather' portfolio — designed to perform reasonably well in most market conditions.",
    conservative:
      "You prioritise capital preservation. With a shorter time horizon or lower risk tolerance, a bond-heavy allocation protects what you've built.",
    preservation:
      "You're in wealth-protection mode. Your portfolio is designed to guard purchasing power and provide steady income rather than grow further.",
  };

  // Projected values for key years
  const projectedYears = [10, 20, Math.min(yearsToRetirement, 30)].filter(
    (y, i, arr) => arr.indexOf(y) === i
  );

  const projectedRows = projectedYears.map((year) => {
    const conservativeVal =
      chartData[year]?.conservative ?? inputs.currentSavings;
    const recommendedVal = chartData[year]?.recommended ?? inputs.currentSavings;
    const aggressiveVal = chartData[year]?.aggressive ?? inputs.currentSavings;
    return {
      year,
      conservative: conservativeVal,
      recommended: recommendedVal,
      aggressive: aggressiveVal,
    };
  });

  // ── Render ──────────────────────────────────────────────────────────────────
  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-orange-500/10 border border-primary/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-orange-500/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center shadow-lg shadow-primary/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-secondary mb-1">Investing</p>
          <h2 className="font-serif text-2xl text-primary mb-1">Investment Risk Profiler</h2>
          <p className="text-sm text-secondary leading-relaxed">Assess your investment risk tolerance</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <Card className="space-y-6">
      <h2 className="font-serif text-xl text-primary">Your Financial Profile</h2>

      <SliderInput
        label="Current age"
        value={inputs.currentAge}
        onChange={(v) => update("currentAge", v)}
        min={18}
        max={80}
        step={1}
        formatValue={(v) => `${v} years old`}
      />

      <SliderInput
        label="Target retirement age"
        value={inputs.targetRetirementAge}
        onChange={(v) => update("targetRetirementAge", v)}
        min={30}
        max={80}
        step={1}
        formatValue={(v) => `${v} years old`}
        helper={`${yearsToRetirement} years to grow`}
      />

      <InputField
        label="Current liquid savings"
        prefix="$"
        value={inputs.currentSavings.toString()}
        onChange={function(val) {
          const raw = val.replace(/[^0-9.]/g, "");
          update("currentSavings", Number(raw) || 0);
        }}
        helper="Investable assets only — not counting home equity"
      />

      <InputField
        label="Monthly investment contribution"
        prefix="$"
        value={inputs.monthlyContribution.toString()}
        onChange={function(val) {
          const raw = val.replace(/[^0-9.]/g, "");
          update("monthlyContribution", Number(raw) || 0);
        }}
        helper="How much you invest each month"
      />

      <InputField
        label="Annual income"
        prefix="$"
        value={inputs.annualIncome.toString()}
        onChange={function(val) {
          const raw = val.replace(/[^0-9.]/g, "");
          update("annualIncome", Number(raw) || 0);
        }}
        helper="Gross income before taxes"
      />

      <InputField
        label="Annual expenses"
        prefix="$"
        value={inputs.annualExpenses.toString()}
        onChange={function(val) {
          const raw = val.replace(/[^0-9.]/g, "");
          update("annualExpenses", Number(raw) || 0);
        }}
        helper="Total yearly spending"
      />

      <SliderInput
        label="Comfort with market volatility"
        value={inputs.comfortWithVolatility}
        onChange={(v) => update("comfortWithVolatility", v)}
        min={1}
        max={5}
        step={1}
        formatValue={(v) =>
          ["Very uncomfortable", "Somewhat uncomfortable", "Neutral", "Somewhat comfortable", "Very comfortable"][v - 1]
        }
        helper="How did you feel during the 2020 market crash?"
      />

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-primary">
          Emergency fund status
        </label>
        <div className="relative">
          <select
            value={inputs.emergencyFundStatus}
            onChange={(e) => update("emergencyFundStatus", e.target.value)}
            className="w-full h-[52px] rounded-input border border-primary/20 bg-surface px-4 text-base text-primary appearance-none cursor-pointer focus:outline-none focus:border-primary focus:shadow-input pr-10"
          >
            {EMERGENCY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-secondary">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        <span className="text-xs text-secondary">
          Fully funded = 6+ months of expenses saved
        </span>
      </div>

      <div className="pt-2 flex flex-col gap-2">
        <button
          onClick={handleShareResult}
          className="inline-flex items-center gap-2 text-sm font-medium text-primary border border-primary/30 rounded-full px-4 py-2 hover:border-primary/60 hover:bg-primary/5 transition-all duration-200 w-fit"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M10 4L6 8M6 8L10 12M6 8H2a1 1 0 01-1-1V3a1 1 0 011-1h9a1 1 0 011 1v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Share results
        </button>
        {shareUrl && (
          <p className="text-xs text-secondary">Shares all inputs via URL</p>
        )}
      </div>
    </Card>
  );

  const right = (
    <>
      {/* 1. Risk Profile */}
      <ResultCard
        label="Your Risk Profile"
        value={profile.charAt(0).toUpperCase() + profile.slice(1)}
        sublabel={profileDescriptions[profile]}
        variant="primary"
      />

      {/* 2. Portfolio */}
      <ResultCard
        label="Your Recommended Portfolio"
        value={`${portfolio.stocks}% stocks / ${portfolio.bonds}% bonds${portfolio.cash > 0 ? ` / ${portfolio.cash}% cash` : ""}`}
        sublabel={`Rebalance ${portfolio.rebalanceFrequency}`}
        variant="accent"
      />

      {/* 3. Recommended Funds */}
      <div className="rounded-card border border-accent/30 bg-accent/5 p-5">
        <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">
          Recommended Funds
        </p>
        <div className="flex flex-col gap-2.5">
          {portfolio.funds.map((ticker) => {
            const link = getAffiliateLink(ticker);
            return (
              <div key={ticker} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded">
                    {ticker}
                  </span>
                  <span className="text-xs text-secondary leading-relaxed">
                    {FUND_DESCRIPTIONS[ticker] ?? "Broad-market index fund"}
                  </span>
                </div>
                {link && (
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-accent font-medium hover:underline flex-shrink-0"
                  >
                    Learn more →
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Account Priority */}
      <div className="rounded-card border border-primary/20 bg-surface p-5">
        <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">
          Account Priority
        </p>
        <ol className="flex flex-col gap-3">
          {accountPriority.map((account, i) => (
            <li key={account} className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary text-white text-xs font-semibold flex items-center justify-center leading-none mt-0.5">
                {i + 1}
              </span>
              <div>
                <span className="text-sm font-semibold text-primary">{account}</span>
                <span className="text-xs text-secondary block mt-0.5 leading-relaxed">
                  {ACCOUNT_EXPLANATIONS[account]}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* 5. Savings Rate Signal */}
      <div
        className={`rounded-card border p-5 ${
          savingsRate >= 0.2
            ? "border-green-400/30 bg-green-50/50"
            : savingsRate >= 0.1
            ? "border-yellow-400/30 bg-yellow-50/50"
            : "border-red-400/30 bg-red-50/50"
        }`}
      >
        <p className="text-xs uppercase tracking-wider text-primary font-medium mb-1.5">
          Savings Rate Signal
        </p>
        <p className="text-sm text-primary leading-relaxed">
          {formatPercent(savingsRate, 0)} savings rate — {savingsRateMsg}
        </p>
      </div>

      {/* 6. Market Note */}
      <div className="rounded-card border border-primary/20 bg-surface p-5">
        <p className="text-xs uppercase tracking-wider text-primary font-medium mb-1.5">
          Current Market Note
        </p>
        <p className="text-sm text-secondary leading-relaxed">
          {signal.signal.charAt(0).toUpperCase() + signal.signal.slice(1)}: {signal.advice}
        </p>
      </div>

      {/* 7. Comparison Chart */}
      <div ref={chartRef}>
        {chartVisible && <ComparisonChart data={chartData} maxYears={yearsToRetirement} />}
      </div>

      {/* 8. Projected Values Table */}
      <div className="rounded-card border border-primary/20 bg-surface p-5">
        <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">
          Portfolio Projection
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-primary/10">
                <th className="text-left pb-2 text-xs text-secondary font-medium">Year</th>
                <th className="text-right pb-2 text-xs text-secondary font-medium">Conservative</th>
                <th className="text-right pb-2 text-xs text-secondary font-medium">Recommended</th>
                <th className="text-right pb-2 text-xs text-secondary font-medium">Aggressive</th>
              </tr>
            </thead>
            <tbody>
              {projectedRows.map((row) => (
                <tr key={row.year} className="border-b border-primary/5 last:border-0">
                  <td className="py-2.5 text-primary font-medium">{row.year}</td>
                  <td className="py-2.5 text-right text-secondary tabular-nums">
                    {formatCurrency(row.conservative)}
                  </td>
                  <td className="py-2.5 text-right text-accent font-semibold tabular-nums">
                    {formatCurrency(row.recommended)}
                  </td>
                  <td className="py-2.5 text-right text-secondary tabular-nums">
                    {formatCurrency(row.aggressive)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-secondary mt-3 leading-relaxed">
          Projections use 7% annual return. Past performance does not guarantee future results.
        </p>
      </div>

      {/* Related Guide */}
      <div className="bg-primary/5 border border-primary/20 rounded-card p-4">
        <p className="font-sans font-semibold text-primary text-sm mb-1">
          Read the Investing Guide
        </p>
        <p className="text-xs text-secondary mb-3 leading-relaxed">
          Understand the fundamentals behind risk profiles, portfolio construction, and tax-advantaged investing.
        </p>
        <a
          href="/guides/investing"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-accent transition-colors"
        >
          Read Guide →
        </a>
      </div>
    </>
  );

  const resultsSummary = `Risk Profile: ${profile.charAt(0).toUpperCase() + profile.slice(1)}, Portfolio: ${portfolio.stocks}% stocks / ${portfolio.bonds}% bonds`;

  return (
    <>
      <CalculatorActions calculatorName="Investment Risk Profiler" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}