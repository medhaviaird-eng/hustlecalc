"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { Card } from "@/components/ui/Card";
import { ResultCard } from "@/components/ui/ResultCard";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent, formatYears, formatNumber } from "@/lib/numberFormat";
import {
  classifyRiskProfile,
  getPortfolioRecommendation,
  getSavingsRateSignal,
  comparePortfolioOptions,
  getMarketSignal,
  getAffiliateLink,
  type RiskProfile,
} from "@/lib/investment-rules";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

interface FireInputs {
  currentAge: number;
  annualIncome: number;
  annualExpenses: number;
  currentSavings: number;
  monthlyContribution: number;
  targetRetirementAge: number;
}

/** Year-by-year simulation: solve for years to reach FI number. */
function calcYearsToFI(
  fiNumber: number,
  currentSavings: number,
  monthlyContribution: number,
  annualReturn = 0.07,
  maxYears = 100
): number {
  if (currentSavings >= fiNumber) return 0;
  if (monthlyContribution <= 0) return -1;

  let balance = currentSavings;
  for (let n = 1; n <= maxYears; n++) {
    balance = balance + monthlyContribution * 12 + balance * annualReturn;
    if (balance >= fiNumber) return n;
  }
  return -1;
}

const DEFAULTS: FireInputs = {
  currentAge: 30,
  annualIncome: 75000,
  annualExpenses: 45000,
  currentSavings: 25000,
  monthlyContribution: 1000,
  targetRetirementAge: 55,
};

function parseFromSearchParams(): Partial<FireInputs> {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  return {
    currentAge: params.has("currentAge") ? Number(params.get("currentAge")) : undefined,
    annualIncome: params.has("annualIncome") ? Number(params.get("annualIncome")) : undefined,
    annualExpenses: params.has("annualExpenses") ? Number(params.get("annualExpenses")) : undefined,
    currentSavings: params.has("currentSavings") ? Number(params.get("currentSavings")) : undefined,
    monthlyContribution: params.has("monthlyContribution")
      ? Number(params.get("monthlyContribution"))
      : undefined,
    targetRetirementAge: params.has("targetRetirementAge")
      ? Number(params.get("targetRetirementAge"))
      : undefined,
  };
}

export function FireCalculator() {
  const [inputs, setInputs] = useState<FireInputs>(DEFAULTS);

  const [shareCopied, setShareCopied] = useState(false);

  // Read URL params only AFTER mount to prevent SSR/hydration mismatch
  useEffect(() => {
    const url = parseFromSearchParams();
    if (Object.keys(url).length > 0) {
      setInputs((prev) => ({ ...prev, ...url }));
    }
  }, []);

  // Sync URL params on input change
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const url = buildShareUrl("/tools/fire-calculator", inputs as any);
    window.history.replaceState(null, "", url);
  }, [inputs]);

  const set = useCallback(
    <K extends keyof FireInputs>(key: K, value: FireInputs[K]) => {
      setInputs((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // ── Core calculations ───────────────────────────────────────────────────────

  const annualSavings = inputs.annualIncome - inputs.annualExpenses;
  const savingsRate = inputs.annualIncome > 0 ? annualSavings / inputs.annualIncome : 0;
  const fiNumber = inputs.annualExpenses * 25;
  const yearsToRetirement = inputs.targetRetirementAge - inputs.currentAge;
  const yearsToFI = calcYearsToFI(fiNumber, inputs.currentSavings, inputs.monthlyContribution);

  const profileInputs = {
    age: inputs.currentAge,
    savingsRate,
    yearsToRetirement: Math.max(yearsToRetirement, 1),
  };
  const profile: RiskProfile = classifyRiskProfile(profileInputs);
  const portfolio = getPortfolioRecommendation(profile);
  const signal = getSavingsRateSignal(savingsRate);
  const marketSignal = getMarketSignal();

  const comparison = comparePortfolioOptions({
    currentSavings: inputs.currentSavings,
    monthlyContribution: inputs.monthlyContribution,
    years: 30,
    recommendedProfile: profile,
  });

  // ── Profile badge colour ─────────────────────────────────────────────────────
  const profileLabel: Record<RiskProfile, string> = {
    aggressive: "Aggressive",
    growth: "Growth",
    moderate: "Moderate",
    conservative: "Conservative",
    preservation: "Preservation",
  };

  const profileColour: Record<RiskProfile, string> = {
    aggressive: "bg-[var(--color-error)]/10 text-[var(--color-error)]",
    growth: "bg-[var(--color-orange-50)] text-[var(--color-orange)]",
    moderate: "bg-[var(--color-warning)]/10 text-[var(--color-warning)]",
    conservative: "bg-[var(--color-blue-50)] text-[var(--color-blue)]",
    preservation: "bg-[var(--color-text-secondary)]/10 text-[var(--color-text-secondary)]",
  };

  // ── Comparison helper ────────────────────────────────────────────────────────
  function projectionValue(
    arr: { year: number; value: number }[],
    atYear: number
  ): string {
    const entry = arr.find((p) => p.year === atYear);
    return entry ? formatCurrency(entry.value) : "—";
  }

  const profileStocksLabel = portfolio.stocks;
  const profileBondsLabel = portfolio.bonds;
  const profileCashLabel = portfolio.cash;

  const fundsList = portfolio.funds;

  // ── Share ───────────────────────────────────────────────────────────────────
  async function handleShare() {
    const url = buildShareUrl("/tools/fire-calculator", inputs);
    await copyToClipboard(url);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-amber-500/10 border border-primary/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-amber-500/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center shadow-lg shadow-primary/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83"/>
            <circle cx="12" cy="12" r="4"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-secondary mb-1">Retirement</p>
          <h2 className="font-serif text-2xl text-primary mb-1">FIRE Calculator</h2>
          <p className="text-sm text-secondary leading-relaxed">Calculate your Financial Independence, Retire Early number and savings trajectory</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <>
      <Card className="space-y-6">
        <h2 className="font-serif text-xl text-primary">Your Numbers</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <InputField
            label="Current age"
            suffix="yrs"
            value={inputs.currentAge}
            onChange={(v) => set("currentAge", Number(v))}
            min={18}
            max={80}
          />
          <InputField
            label="Annual income"
            prefix="$"
            value={inputs.annualIncome}
            onChange={(v) => set("annualIncome", Number(v))}
          />
          <InputField
            label="Annual expenses"
            prefix="$"
            value={inputs.annualExpenses}
            onChange={(v) => set("annualExpenses", Number(v))}
          />
          <InputField
            label="Current savings"
            prefix="$"
            value={inputs.currentSavings}
            onChange={(v) => set("currentSavings", Number(v))}
          />
          <InputField
            label="Monthly investment contribution"
            prefix="$"
            value={inputs.monthlyContribution}
            onChange={(v) => set("monthlyContribution", Number(v))}
          />
          <InputField
            label="Target retirement age"
            suffix="yrs"
            value={inputs.targetRetirementAge}
            onChange={(v) => set("targetRetirementAge", Number(v))}
            min={30}
            max={80}
          />
        </div>
      </Card>
    </>
  );

  const right = (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <ResultCard
          label="FI Number"
          value={formatCurrency(fiNumber)}
          sublabel={`Based on ${formatCurrency(inputs.annualExpenses)}/yr expenses × 25 (4% rule)`}
          variant="primary"
        />
        <ResultCard
          label="Years to FI"
          value={yearsToFI < 0 ? "100+" : formatYears(yearsToFI)}
          sublabel={
            yearsToFI < 0
              ? "Increase your monthly contribution"
              : fiNumber > 0
              ? `${formatCurrency(inputs.currentSavings)} growing at 7% annual return`
              : "Already FI!"
          }
          variant="accent"
        />
        <ResultCard
          label="Savings Rate"
          value={formatPercent(savingsRate)}
          sublabel={signal}
          variant="neutral"
        />
      </div>

      <Card className="space-y-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h3 className="font-serif text-xl text-primary">Your Recommended Portfolio</h3>
              <span
                className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${profileColour[profile]}`}
              >
                {profileLabel[profile]}
              </span>
            </div>
            <p className="text-sm text-secondary">
              Based on age {inputs.currentAge}, {formatPercent(savingsRate)} savings rate, and{" "}
              {yearsToRetirement > 0 ? `${yearsToRetirement} years` : "< 1 year"} to retirement
            </p>
          </div>

          <Button
            onClick={handleShare}
            size="sm"
            variant={shareCopied ? "accent" : "secondary"}
          >
            {shareCopied ? (
              <>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Copied!
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M9.333 4.667a2.917 2.917 0 1 1-5.833.001M9.333 4.667H12a1.167 1.167 0 0 1 1.167 1.166V12" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
                </svg>
                Share Results
              </>
            )}
          </Button>
        </div>

        <div className="space-y-3">
          {[
            { label: "Stocks", value: portfolio.stocks, colour: "bg-primary" },
            { label: "Bonds", value: portfolio.bonds, colour: "bg-accent" },
            { label: "Cash", value: portfolio.cash, colour: "bg-secondary/30", secondary: true },
          ].map(({ label, value, colour }) => (
            <div key={label} className="flex items-center gap-3">
              <span className="text-xs font-medium text-primary w-12">{label}</span>
              <div className="flex-1 h-3 bg-primary/10 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${colour}`} style={{ width: `${value}%` }} />
              </div>
              <span className="text-xs font-semibold text-primary w-10 text-right">{value}%</span>
            </div>
          ))}
        </div>

        {fundsList.length > 0 && (
          <div>
            <p className="text-xs font-medium text-secondary uppercase tracking-widest mb-2">Suggested Funds</p>
            <div className="flex flex-wrap gap-2">
              {fundsList.map((fund) => (
                <span key={fund} className="text-xs font-medium px-2.5 py-1.5 rounded-full bg-surface border border-primary/20 text-primary">
                  {fund}
                </span>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(["VTI", "Wealthfront", "Betterment", "M1 Finance"] as const)
                .filter((p) => fundsList.some((f) => f.toLowerCase().includes(p.toLowerCase())) || fundsList.length > 0)
                .slice(0, 3)
                .map((platform) => {
                  const url = getAffiliateLink(platform);
                  if (!url) return null;
                  return (
                    <a key={platform} href={url} target="_blank" rel="noopener noreferrer sponsored" className="text-xs text-accent hover:underline">
                      Open account: {platform}
                    </a>
                  );
                })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-primary/10">
          <div>
            <p className="text-xs font-medium text-secondary mb-1">Rebalance Frequency</p>
            <p className="text-sm font-semibold text-primary">{portfolio.rebalanceFrequency}</p>
          </div>
        </div>
      </Card>

      <Card className="space-y-5">
        <div>
          <h3 className="font-serif text-xl text-primary mb-1">30-Year Portfolio Comparison</h3>
          <p className="text-sm text-secondary">
            See how three stock/bond allocations grow over time. Based on{" "}
            {formatCurrency(inputs.currentSavings)} starting balance +{" "}
            {formatCurrency(inputs.monthlyContribution)}/month contributions at 7% annual return.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-primary/10">
                <th className="text-left pb-3 pr-4 font-semibold text-primary">Portfolio</th>
                <th className="text-right pb-3 px-2 font-semibold text-primary">Allocation</th>
                <th className="text-right pb-3 px-2 font-semibold text-primary">Year 10</th>
                <th className="text-right pb-3 px-2 font-semibold text-primary">Year 20</th>
                <th className="text-right pb-3 pl-2 font-semibold text-primary">Year 30</th>
              </tr>
            </thead>
            <tbody className="space-y-3">
              {[
                { key: "conservative", label: "Conservative", desc: "40% stocks / 60% bonds", arr: comparison.conservative, highlight: false },
                { key: "recommended", label: "Recommended", desc: `${profileStocksLabel}% stocks / ${profileBondsLabel}% bonds`, arr: comparison.recommended, highlight: true },
                { key: "aggressive", label: "Aggressive", desc: "85% stocks / 15% bonds", arr: comparison.aggressive, highlight: false },
              ].map(({ key, label, desc, arr, highlight }) => (
                <tr key={key} className={`border-b border-primary/5 ${highlight ? "bg-primary/5 rounded-lg" : ""}`}>
                  <td className="py-3 pr-4">
                    <span className="font-semibold text-primary">{label}</span>
                    <br />
                    <span className="text-xs text-secondary">{desc}</span>
                  </td>
                  <td className="text-right px-2 text-secondary font-medium tabular-nums">{desc}</td>
                  <td className="text-right px-2 font-semibold text-primary tabular-nums">{projectionValue(arr, 10)}</td>
                  <td className="text-right px-2 font-semibold text-primary tabular-nums">{projectionValue(arr, 20)}</td>
                  <td className="text-right pl-2 font-semibold text-primary tabular-nums">{projectionValue(arr, 30)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {marketSignal.signal && (
        <Card className="border-l-4 border-l-accent bg-accent/5">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent mb-1">Current Market Note</p>
          <p className="text-sm font-medium text-primary mb-1">{marketSignal.signal}</p>
          <p className="text-sm text-secondary">{marketSignal.advice}</p>
        </Card>
      )}
    </>
  );

  const resultsSummary = `FI Number: ${formatCurrency(fiNumber)}, Years to FI: ${yearsToFI < 0 ? "100+" : formatYears(yearsToFI)}, Savings Rate: ${formatPercent(savingsRate)}`;

  return (
    <>
      <CalculatorActions calculatorName="FIRE Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}