"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { Card } from "@/components/ui/Card";
import { ResultCard } from "@/components/ui/ResultCard";
import { formatCurrency, formatPercent, formatYears } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";
import { validateCurrency, validatePercentage, validatePositiveNumber } from "@/lib/validation";

interface BaristaFireInputs {
  currentSavings: number;
  targetFI: number;
  partTimeIncome: number;
  annualReturn: number;
  yearsToRetirement: number;
}

const DEFAULTS: BaristaFireInputs = {
  currentSavings: 80000,
  targetFI: 1000000,
  partTimeIncome: 20000,
  annualReturn: 7,
  yearsToRetirement: 15,
};

function parseFromSearchParams(): Partial<BaristaFireInputs> {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  return {
    currentSavings: params.has("currentSavings")
      ? validateCurrency(Number(params.get("currentSavings")))
      : undefined,
    targetFI: params.has("targetFI")
      ? validateCurrency(Number(params.get("targetFI")))
      : undefined,
    partTimeIncome: params.has("partTimeIncome")
      ? validateCurrency(Number(params.get("partTimeIncome")))
      : undefined,
    annualReturn: params.has("annualReturn")
      ? validatePercentage(Number(params.get("annualReturn")))
      : undefined,
    yearsToRetirement: params.has("yearsToRetirement")
      ? validatePositiveNumber(Number(params.get("yearsToRetirement")))
      : undefined,
  };
}

/** Year-by-year: balance grows at return, no new savings (part-time covers expenses). */
function calcYearsToFIWithPartTime(
  requiredAtFI: number,
  currentSavings: number,
  annualReturn: number,
  maxYears = 100
): number {
  if (currentSavings >= requiredAtFI) return 0;
  let balance = currentSavings;
  for (let n = 1; n <= maxYears; n++) {
    balance = balance * (1 + annualReturn / 100);
    if (balance >= requiredAtFI) return n;
  }
  return -1;
}

/** Year-by-year balance projection for visualization. */
function buildProjection(
  currentSavings: number,
  annualReturn: number,
  years: number
): { year: number; value: number }[] {
  const points: { year: number; value: number }[] = [{ year: 0, value: currentSavings }];
  let balance = currentSavings;
  for (let y = 1; y <= years; y++) {
    balance = balance * (1 + annualReturn / 100);
    points.push({ year: y, value: balance });
  }
  return points;
}

export function BaristaFireCalculator() {
  const [inputs, setInputs] = useState<BaristaFireInputs>(() => {
    return { ...DEFAULTS, ...parseFromSearchParams() };
  });
  const [shareCopied, setShareCopied] = useState(false);

  // Sync URL params on input change
  useEffect(() => {
    // inputs is already typed as BaristaFireInputs which extends object
    const url = buildShareUrl("/tools/barista-fire", inputs);
    window.history.replaceState(null, "", url);
  }, [inputs]);

  const set = useCallback(
    <K extends keyof BaristaFireInputs>(key: K, value: BaristaFireInputs[K]) => {
      setInputs((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // -- Core calculations -------------------------------------------------------
  const annualExpenses = inputs.targetFI / 25;
  const requiredAtFI = (annualExpenses - inputs.partTimeIncome) * 25;
  const supportedExpenses = inputs.currentSavings * 0.04 + inputs.partTimeIncome;
  const investmentCoverage = inputs.currentSavings * 0.04;
  const savingsNeeded = requiredAtFI - inputs.currentSavings;
  const savingsReduction = inputs.targetFI - requiredAtFI;

  const yearsToFI = calcYearsToFIWithPartTime(
    requiredAtFI,
    inputs.currentSavings,
    inputs.annualReturn
  );

  // Progress bar percentage
  const progressPercent = Math.min(
    100,
    Math.max(0, (inputs.currentSavings / requiredAtFI) * 100)
  );

  // Projection for visualization — up to inputs.yearsToRetirement or when balance exceeds requiredAtFI
  const projectionYears = Math.min(inputs.yearsToRetirement + 5, 60);
  const projection = useMemo(
    () => buildProjection(inputs.currentSavings, inputs.annualReturn, projectionYears),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [inputs.currentSavings, inputs.annualReturn, projectionYears]
  );

  // Find year when requiredAtFI is reached in projection
  const fiYearInProjection = projection.find((p) => p.value >= requiredAtFI)?.year ?? null;

  // -- Share -------------------------------------------------------------------
  async function handleShare() {
    const url = buildShareUrl("/tools/barista-fire", inputs);
    await copyToClipboard(url);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  }

  // Find max value for chart scaling
  const maxChartValue = Math.max(
    requiredAtFI,
    projection[projection.length - 1].value
  );

  return (
    <div className="space-y-8">
      {/* -- Input section -- */}
      <Card className="animate-slide-up space-y-6" style={{ animationDelay: '0ms' }}>
        <div className="flex items-center gap-2">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-primary flex-shrink-0">
            <path d="M17 21H3a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14 3v5h5M7 13l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <h2 className="font-serif text-2xl text-primary">Your Numbers</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <InputField
            label="Current savings / investments"
            prefix="$"
            value={inputs.currentSavings}
            onChange={(v) => set("currentSavings", Number(v))}
          />
          <InputField
            label="Target FI number"
            prefix="$"
            value={inputs.targetFI}
            onChange={(v) => set("targetFI", Number(v))}
            helper="From your FIRE Calculator (25 × annual expenses)"
          />
          <InputField
            label="Expected annual part-time income in retirement"
            prefix="$"
            value={inputs.partTimeIncome}
            onChange={(v) => set("partTimeIncome", Number(v))}
            helper="Covered by part-time work — not drawn from investments"
          />
          <SliderInput
            label="Expected investment return"
            value={inputs.annualReturn}
            onChange={(v) => set("annualReturn", v)}
            min={4}
            max={10}
            step={0.5}
            formatValue={(v) => `${v}%`}
          />
          <InputField
            label="Years until retirement"
            suffix="yrs"
            value={inputs.yearsToRetirement}
            onChange={(v) => set("yearsToRetirement", Number(v))}
          />
        </div>
      </Card>

      {/* -- Primary results -- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="animate-slide-up" style={{ animationDelay: '0ms' }}>
          <ResultCard
            label="Part-Time Income Offset"
            value={formatCurrency(inputs.partTimeIncome)}
            sublabel="Annual expenses covered by your part-time work"
            variant="primary"
          />
        </div>
        <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <ResultCard
            label="Amount Needed at FIRE"
            value={formatCurrency(Math.max(0, requiredAtFI))}
            sublabel={`vs ${formatCurrency(inputs.targetFI)} traditional FI`}
            variant="accent"
          />
        </div>
        <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
          <ResultCard
            label="Years to Full FI"
            value={
              yearsToFI < 0
                ? "Adjust inputs"
                : yearsToFI === 0
                ? "Already there!"
                : formatYears(yearsToFI)
            }
            sublabel={
              yearsToFI > 0
                ? `With ${formatCurrency(inputs.partTimeIncome)}/yr part-time income`
                : "Your investments cover all expenses"
            }
            variant="neutral"
          />
        </div>
      </div>

      {/* -- Comparison / progress section -- */}
      <Card className="animate-slide-up space-y-5" style={{ animationDelay: '300ms' }}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-primary flex-shrink-0">
              <path d="M3 14v-8l4-2 4 2 4-2v8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="17" cy="6" r="2" fill="currentColor"/>
            </svg>
            <h3 className="font-serif text-xl text-primary mb-1">Savings Reduction</h3>
          </div>
            <p className="text-sm text-secondary">
              Barista FIRE reduces how much you need invested at retirement
            </p>
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-2 text-sm font-medium text-primary border border-primary/30 rounded-full px-4 py-2 hover:border-primary/60 hover:bg-primary/5 transition-all duration-200"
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
                  <path d="M10 4L6 8M6 8L10 12M6 8H2a1 1 0 01-1-1V3a1 1 0 011-1h9a1 1 0 011 1v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Share results
              </>
            )}
          </button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="flex flex-col gap-1 p-3 rounded-lg hover:bg-primary/5 transition-colors">
            <p className="text-xs text-secondary uppercase tracking-wider">Traditional FI</p>
            <p className="text-lg font-bold text-secondary line-through tabular-nums">
              {formatCurrency(inputs.targetFI)}
            </p>
          </div>
          <div className="flex flex-col gap-1 p-3 rounded-lg hover:bg-primary/5 transition-colors">
            <p className="text-xs text-secondary uppercase tracking-wider">Barista FI</p>
            <p className="text-lg font-bold text-primary tabular-nums">
              {formatCurrency(Math.max(0, requiredAtFI))}
            </p>
          </div>
          <div className="flex flex-col gap-1 p-3 rounded-lg hover:bg-primary/5 transition-colors">
            <p className="text-xs text-secondary uppercase tracking-wider">Savings Reduction</p>
            <p className="text-lg font-bold text-accent tabular-nums">
              {formatCurrency(Math.max(0, savingsReduction))}
            </p>
          </div>
          <div className="flex flex-col gap-1 p-3 rounded-lg hover:bg-primary/5 transition-colors">
            <p className="text-xs text-secondary uppercase tracking-wider">Supported Expenses</p>
            <p className="text-lg font-bold text-primary tabular-nums">
              {formatCurrency(supportedExpenses)}
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex justify-between text-xs text-secondary mb-1.5">
            <span>Progress to Barista FI</span>
            <span>{formatPercent(progressPercent / 100, 1)}</span>
          </div>
          <div className="w-full bg-primary/10 rounded-full h-3 overflow-hidden">
            <div
              className="bg-primary h-3 rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-xs text-secondary mt-1">
            {formatCurrency(inputs.currentSavings)} saved of{" "}
            {formatCurrency(Math.max(0, requiredAtFI))} needed
            {savingsNeeded > 0 ? ` — ${formatCurrency(savingsNeeded)} more to go` : ""}
          </p>
        </div>
      </Card>

      {/* -- Part-Time Income Effect visualization -- */}
      <Card className="animate-slide-up space-y-5" style={{ animationDelay: '400ms' }}>
        <div className="flex items-center gap-2">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-primary flex-shrink-0">
            <path d="M2 17l5-5 4 3 4-6 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <h3 className="font-serif text-xl text-primary mb-1">Part-Time Income Effect</h3>
        </div>
          <p className="text-sm text-secondary">
            How your investments grow toward your reduced Barista FI number over{" "}
            {inputs.yearsToRetirement} years
          </p>

        {/* Simple bar chart */}
        <div className="relative">
          <div className="flex items-end gap-2 h-48">
            {projection.map((point, i) => {
              const barPercent = (point.value / maxChartValue) * 100;
              const isFI = point.value >= requiredAtFI;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                  <div className="w-full flex flex-col justify-end h-full">
                    <div
                      className={`w-full rounded-t transition-all duration-300 ${
                        isFI ? "bg-accent" : "bg-primary"
                      }`}
                      style={{ height: `${barPercent}%`, minHeight: i % 5 === 0 ? "4px" : "0" }}
                      title={`Year ${point.year}: ${formatCurrency(point.value)}`}
                    />
                  </div>
                  {i % 5 === 0 && (
                    <span className="text-xs text-secondary">{point.year}y</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* FI line annotation */}
          <div className="absolute right-0 top-0 bottom-0 flex flex-col justify-center">
            <div
              className="absolute border-l-2 border-dashed border-accent pointer-events-none"
              style={{
                left: 0,
                height: `${(requiredAtFI / maxChartValue) * 100}%`,
              }}
            />
          </div>
        </div>

        <p className="text-xs text-secondary text-center">
          Year-by-year growth at {inputs.annualReturn}% return — no additional contributions (part-time covers living expenses)
        </p>

        {/* Key milestones */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1 p-4 bg-primary/5 rounded-card border border-primary/10 hover:bg-primary/10 transition-colors cursor-default">
            <p className="text-xs text-secondary uppercase tracking-wider">Investment Coverage</p>
            <p className="text-xl font-bold text-primary tabular-nums">
              {formatCurrency(investmentCoverage)}
            </p>
            <p className="text-xs text-secondary">Annual expenses your investments alone cover (4% rule)</p>
          </div>
          <div className="flex flex-col gap-1 p-4 bg-primary/5 rounded-card border border-primary/10 hover:bg-primary/10 transition-colors cursor-default">
            <p className="text-xs text-secondary uppercase tracking-wider">Gap Reduction</p>
            <p className="text-xl font-bold text-accent tabular-nums">
              {formatCurrency(Math.max(0, savingsReduction))}
            </p>
            <p className="text-xs text-secondary">How much less you need vs. traditional FIRE</p>
          </div>
          <div className="flex flex-col gap-1 p-4 bg-primary/5 rounded-card border border-primary/10 hover:bg-primary/10 transition-colors cursor-default">
            <p className="text-xs text-secondary uppercase tracking-wider">FI Reached In</p>
            <p className="text-xl font-bold text-primary tabular-nums">
              {fiYearInProjection !== null ? `~${fiYearInProjection} yrs` : "Adjust inputs"}
            </p>
            <p className="text-xs text-secondary">Part-time income factored in</p>
          </div>
        </div>
      </Card>
    </div>
  );
}