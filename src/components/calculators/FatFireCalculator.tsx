"use client";

import { useState, useCallback, useEffect } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { Card } from "@/components/ui/Card";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent, formatNumber } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";
import { validateCurrency, validatePercentage } from "@/lib/validation";

interface FatFireInputs {
  desiredAnnualSpending: number;
  currentSavings: number;
  annualReturn: number;
  annualIncome: number;
  annualExpenses: number;
  withdrawalRate: number;
}

const DEFAULTS: FatFireInputs = {
  desiredAnnualSpending: 100000,
  currentSavings: 150000,
  annualReturn: 7,
  annualIncome: 95000,
  annualExpenses: 55000,
  withdrawalRate: 4,
};

function parseFromSearchParams(): Partial<FatFireInputs> {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  return {
    desiredAnnualSpending: params.has("desiredAnnualSpending")
      ? validateCurrency(Number(params.get("desiredAnnualSpending")))
      : undefined,
    currentSavings: params.has("currentSavings")
      ? validateCurrency(Number(params.get("currentSavings")))
      : undefined,
    annualReturn: params.has("annualReturn")
      ? validatePercentage(Number(params.get("annualReturn")))
      : undefined,
    annualIncome: params.has("annualIncome")
      ? validateCurrency(Number(params.get("annualIncome")))
      : undefined,
    annualExpenses: params.has("annualExpenses")
      ? validateCurrency(Number(params.get("annualExpenses")))
      : undefined,
    withdrawalRate: params.has("withdrawalRate")
      ? validatePercentage(Number(params.get("withdrawalRate")))
      : undefined,
  };
}

/** Year-by-year compound growth with annual savings until Fat FIRE number reached. */
function calcYearsToFatFire(
  fatFINumber: number,
  currentSavings: number,
  annualSavings: number,
  annualReturn: number,
  maxYears = 100
): number {
  if (currentSavings >= fatFINumber) return 0;
  let balance = currentSavings;
  for (let n = 1; n <= maxYears; n++) {
    balance = balance * (1 + annualReturn / 100) + annualSavings;
    if (balance >= fatFINumber) return n;
  }
  return -1;
}

/** Build year-by-year balance projection for compound growth chart. */
function buildProjection(
  currentSavings: number,
  annualSavings: number,
  annualReturn: number,
  years: number
): { year: number; value: number }[] {
  const points: { year: number; value: number }[] = [{ year: 0, value: currentSavings }];
  let balance = currentSavings;
  for (let y = 1; y <= years; y++) {
    balance = balance * (1 + annualReturn / 100) + annualSavings;
    points.push({ year: y, value: balance });
  }
  return points;
}

export function FatFireCalculator() {
  const [inputs, setInputs] = useState<FatFireInputs>(() => {
    return { ...DEFAULTS, ...parseFromSearchParams() };
  });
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
    const url = buildShareUrl("/tools/fat-fire", inputs as any);
    window.history.replaceState(null, "", url);
  }, [inputs]);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const set = useCallback(
    <K extends keyof FatFireInputs>(key: K, value: FatFireInputs[K]) => {
      setInputs((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // -- Core calculations -------------------------------------------------------
  const withdrawalMultiplier = inputs.withdrawalRate > 0 ? 100 / inputs.withdrawalRate : 25;
  const fatFINumber = inputs.desiredAnnualSpending * withdrawalMultiplier;
  const annualSavings = Math.max(0, inputs.annualIncome - inputs.annualExpenses);
  const currentSavingsRate =
    inputs.annualIncome > 0 ? annualSavings / inputs.annualIncome : 0;

  const yearsToFatFire = calcYearsToFatFire(
    fatFINumber,
    inputs.currentSavings,
    annualSavings,
    inputs.annualReturn / 100
  );

  // -- Withdrawal rate sensitivity ----------------------------------------------
  const withdrawalRates = [
    { rate: 3, label: "Conservative (3%)", description: "Safer, ~30-year sustainability" },
    { rate: 4, label: "Standard (4%)", description: "The classic Trinity/FIRE rule" },
    { rate: 5, label: "Moderate (5%)", description: "Higher spending, 20-25yr sustainability" },
  ];

  const sensitivityResults = withdrawalRates.map((wr) => {
    const fiNumber = Math.round(inputs.desiredAnnualSpending * (100 / wr.rate));
    const years = calcYearsToFatFire(fiNumber, inputs.currentSavings, annualSavings, inputs.annualReturn / 100);
    return { ...wr, fiNumber, years };
  });

  // Progress percentage
  const progressPercent = Math.min(100, Math.max(0, (inputs.currentSavings / fatFINumber) * 100));

  // Savings rate needed to reach Fat FIRE in 20 years
  const savingsRateNeededFor20yrs = (() => {
    if (inputs.annualReturn <= 0) return null;
    const r = inputs.annualReturn / 100;
    const n = 20;
    const factor = Math.pow(1 + r, n);
    const neededSavings = (fatFINumber - inputs.currentSavings * factor) * r / (factor - 1);
    if (neededSavings <= 0) return 0;
    return inputs.annualIncome > 0 ? neededSavings / inputs.annualIncome : null;
  })();

  // Monthly investment needed to reach Fat FIRE in 20 years
  const monthlyInvestmentNeeded20yrs = (() => {
    if (!savingsRateNeededFor20yrs) return null;
    const needed = savingsRateNeededFor20yrs * inputs.annualIncome;
    return needed > 0 ? needed / 12 : null;
  })();

  // Projection for chart — 30 years max
  const projectionYears = 30;
  const projection = buildProjection(
    inputs.currentSavings,
    annualSavings,
    inputs.annualReturn / 100,
    projectionYears
  );

  const maxChartValue = Math.max(fatFINumber, projection[projection.length - 1].value);
  const fiYearInProjection = projection.find((p) => p.value >= fatFINumber)?.year ?? null;

  // -- Share -------------------------------------------------------------------
  async function handleShare() {
    const url = buildShareUrl("/tools/fat-fire", inputs);
    await copyToClipboard(url);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  }

  // -- Render -----------------------------------------------------------------

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <line x1="12" y1="1" x2="12" y2="23"/>
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Retirement</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Fat FIRE Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate your Fat FIRE number for an early retirement with a higher spending target</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <>
      <Card className="space-y-6">
        <h2 className="font-serif text-xl text-[var(--color-text-primary)]">Your Financial Goals</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <InputField
            label="Desired annual spending in retirement"
            prefix="$"
            value={inputs.desiredAnnualSpending}
            onChange={(v) => set("desiredAnnualSpending", Number(v))}
            max={100000000}
            helper={`Your target lifestyle spending — sets your Fat FIRE number (× ${withdrawalMultiplier.toFixed(1)})`}
          />
          <InputField
            label="Current savings / investments"
            prefix="$"
            value={inputs.currentSavings}
            onChange={(v) => set("currentSavings", Number(v))}
            max={100000000}
          />
          <SliderInput
            label="Expected investment return"
            value={inputs.annualReturn}
            onChange={(v) => set("annualReturn", v)}
            min={4}
            max={10}
            step={0.5}
            formatValue={(v) => `${v}%`}
            helper="Historically, S&P 500 averages ~10% nominal, ~7% inflation-adjusted"
          />
          <SliderInput
            label="Withdrawal rate"
            value={inputs.withdrawalRate}
            onChange={(v) => set("withdrawalRate", v)}
            min={2}
            max={6}
            step={0.25}
            formatValue={(v) => `${v}%`}
            helper="4% is the '4% rule'; 3.5% is more conservative for early retirement"
          />
          <InputField
            label="Current annual income"
            prefix="$"
            value={inputs.annualIncome}
            onChange={(v) => set("annualIncome", Number(v))}
            max={100000000}
          />
          <InputField
            label="Current annual expenses"
            prefix="$"
            value={inputs.annualExpenses}
            onChange={(v) => set("annualExpenses", Number(v))}
            max={100000000}
            helper={`Savings rate: ${formatPercent(currentSavingsRate)} (${formatCurrency(annualSavings)}/yr)`}
          />
        </div>
      </Card>
    </>
  );

  const right = (
    <>
      <ResultCard
        label="Fat FIRE Number"
        value={formatCurrency(fatFINumber)}
        sublabel={`Based on ${formatCurrency(inputs.desiredAnnualSpending)}/yr at ${inputs.withdrawalRate}% withdrawal rate`}
        variant="primary"
        valueSize="lg"
        className="w-full"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
        <ResultCard
          label="Years to Fat FIRE"
          value={
            yearsToFatFire < 0
              ? "Adjust inputs"
              : yearsToFatFire === 0
              ? "Already there!"
              : formatNumber(yearsToFatFire, 0)
          }
          sublabel={
            yearsToFatFire > 0
              ? `${formatCurrency(annualSavings)}/yr savings at ${inputs.annualReturn}% return`
              : "Your savings exceed your Fat FIRE number"
          }
          variant="accent"
          className="flex flex-col"
        />
        <ResultCard
          label="Savings Rate"
          value={formatPercent(currentSavingsRate)}
          sublabel={`${formatCurrency(annualSavings)}/yr savings rate`}
          variant="neutral"
          className="flex flex-col"
        />
      </div>

      <Card className="space-y-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h3 className="font-serif text-xl text-[var(--color-text-primary)]">Compound Growth Projection</h3>
            </div>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Your {formatCurrency(inputs.currentSavings)} growing at {inputs.annualReturn}% with{" "}
              {formatCurrency(annualSavings)}/yr in new savings
            </p>
          </div>

          <button type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)] border border-[var(--color-primary)]/30 rounded-full px-4 py-2 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/5 transition-all duration-200"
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

        {/* Bar chart */}
        <div className="relative h-48">
          {/* Y-axis label */}
          <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between text-xs text-[var(--color-text-secondary)] pr-2">
            <span>{formatCurrency(maxChartValue)}</span>
            <span>{formatCurrency(maxChartValue * 0.5)}</span>
            <span>{formatCurrency(maxChartValue * 0.25)}</span>
            <span>$0</span>
          </div>

          {/* Chart area */}
          <div className="absolute left-14 right-0 top-0 bottom-6 flex items-end gap-1">
            {projection.map((point, i) => {
              const barPercent = (point.value / maxChartValue) * 100;
              const isFI = point.value >= fatFINumber;
              return (
                <div
                  key={i}
                  className="flex-1 flex flex-col items-center justify-end group relative"
                  title={`Year ${point.year}: ${formatCurrency(point.value)}`}
                >
                  <div className="w-full flex flex-col justify-end h-full">
                    <div
                      className={`w-full rounded-t transition-all duration-300 ${
                        isFI ? "bg-[var(--color-accent)]" : i === 0 ? "bg-[var(--color-primary)]/40" : "bg-[var(--color-primary)]"
                      }`}
                      style={{
                        height: `${barPercent}%`,
                        minHeight: i === 0 ? "4px" : "2px",
                      }}
                    />
                  </div>
                  {i % 5 === 0 && (
                    <span className="text-xs text-[var(--color-text-secondary)] absolute -bottom-5">{point.year}y</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 text-xs text-[var(--color-text-secondary)]">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 bg-[var(--color-primary)] rounded-sm" />
            <span>Portfolio growth</span>
          </div>
          {fiYearInProjection !== null && (
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-[var(--color-accent)] rounded-sm" />
              <span>
                Fat FIRE in ~{fiYearInProjection} {fiYearInProjection === 1 ? "year" : "years"}
              </span>
            </div>
          )}
        </div>
      </Card>

      {/* -- Monthly investment needed -- */}
      {monthlyInvestmentNeeded20yrs !== null && (
        <ResultCard
          label="Monthly Investment Needed"
          value={
            monthlyInvestmentNeeded20yrs > 0
              ? formatCurrency(monthlyInvestmentNeeded20yrs)
              : "Already there!"
          }
          sublabel={`Per month for Fat FIRE in 20 years at ${inputs.annualReturn}% return`}
          variant="accent"
        />
      )}

      {/* -- Withdrawal rate sensitivity -- */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-[var(--color-text-primary)] flex-shrink-0">
            <path d="M10 2L12.5 7.5H18L13.5 11L15.5 17L10 13.5L4.5 17L6.5 11L2 7.5H7.5L10 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <h3 className="font-serif text-xl text-[var(--color-text-primary)]">Withdrawal Rate Sensitivity</h3>
        </div>
        <p className="text-sm text-[var(--color-text-secondary)]">
          See how your Fat FIRE number and timeline change at different safe withdrawal rates.
          Higher withdrawal rates offer more flexibility but may require a larger buffer.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {sensitivityResults.map((result) => (
            <div
              key={result.rate}
              className={`rounded-[10px] border p-4 text-center transition-all hover:bg-[var(--color-primary)]/5 ${
                result.rate === 4
                  ? "border-[var(--color-primary)]/40 bg-[var(--color-primary)]/5"
                  : "border-[var(--color-primary)]/10 bg-[var(--color-surface)]"
              }`}
            >
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] mb-2">{result.label}</p>
              <p className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">
                {formatCurrency(result.fiNumber)}
              </p>
              <p className="text-xs text-[var(--color-text-secondary)] mb-2">{result.description}</p>
              <div className="border-t border-[var(--color-primary)]/10 pt-2">
                <p className="text-xs text-[var(--color-text-secondary)]">Years to Fat FIRE</p>
                <p className="font-semibold text-[var(--color-text-primary)]">
                  {result.years < 0
                    ? "Adjust inputs"
                    : result.years === 0
                    ? "Already there!"
                    : `${result.years} yrs`}
                </p>
              </div>
            </div>
          ))}
        </div>
        {sensitivityResults[1].years !== sensitivityResults[0].years && (
          <p className="text-xs text-[var(--color-text-secondary)]">
            A 1% lower withdrawal rate ({sensitivityResults[0].rate}% vs {sensitivityResults[1].rate}%) requires{" "}
            <strong>{formatCurrency(sensitivityResults[1].fiNumber - sensitivityResults[0].fiNumber)}</strong>{" "}
            more in savings but extends sustainability.
          </p>
        )}
      </Card>
    </>
  );

  const resultsSummary = `Fat FIRE Number: ${formatCurrency(fatFINumber)}, Years to Fat FIRE: ${yearsToFatFire < 0 ? "Adjust inputs" : yearsToFatFire === 0 ? "Already there!" : formatNumber(yearsToFatFire, 0)}, Savings Rate: ${formatPercent(currentSavingsRate)}`;

  return (
    <>
      <CalculatorActions calculatorName="Fat FIRE Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
