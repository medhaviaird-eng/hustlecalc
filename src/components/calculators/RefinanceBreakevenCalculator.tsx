"use client";

import { useState, useCallback, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { Button } from "@/components/ui/Button";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

/** Standard PMT function: (pv * r * (1+r)^n) / ((1+r)^n - 1) */
function pmt(rate: number, nper: number, pv: number): number {
  if (rate === 0) return pv / nper;
  const r = Math.pow(1 + rate, nper);
  return (pv * rate * r) / (r - 1);
}

interface Preset {
  label: string;
  currentRate: number;
  newRate: number;
  newTermYears: number;
}

const PRESETS: Preset[] = [
  { label: "Lower rate by 1%", currentRate: 7.0, newRate: 6.0, newTermYears: 30 },
  { label: "Lower rate by 0.5%", currentRate: 7.0, newRate: 6.5, newTermYears: 30 },
  { label: "15-year refinance", currentRate: 7.0, newRate: 6.5, newTermYears: 15 },
];

export function RefinanceBreakevenCalculator() {
  const [currentBalance, setCurrentBalance] = useState(300000);
  const [currentRate, setCurrentRate] = useState(7.0);
  const [remainingYears, setRemainingYears] = useState(25);
  const [newRate, setNewRate] = useState(6.0);
  const [newTermYears, setNewTermYears] = useState(30);
  const [closingCosts, setClosingCosts] = useState(6000);

  const results = useMemo(() => {
    const currentMonthly = pmt(currentRate / 100 / 12, remainingYears * 12, currentBalance);
    const newMonthly = pmt(newRate / 100 / 12, newTermYears * 12, currentBalance);
    const monthlySavings = currentMonthly - newMonthly;

    const breakevenMonths =
      monthlySavings > 0 ? Math.round(closingCosts / monthlySavings) : null;

    const totalCurrentCost = currentMonthly * remainingYears * 12;
    const totalNewCost = newMonthly * newTermYears * 12 + closingCosts;
    const totalSavings = totalCurrentCost - totalNewCost;

    // Is refinancing worth it? Yes if breakeven is reached within new loan term and savings > 0
    const isWorthIt =
      monthlySavings > 0 && breakevenMonths !== null && breakevenMonths <= newTermYears * 12;

    return {
      currentMonthly,
      newMonthly,
      monthlySavings,
      breakevenMonths,
      totalCurrentCost,
      totalNewCost,
      totalSavings,
      isWorthIt,
    };
  }, [currentBalance, currentRate, remainingYears, newRate, newTermYears, closingCosts]);

  const handlePreset = useCallback(
    (preset: Preset) => {
      setCurrentRate(preset.currentRate);
      setNewRate(preset.newRate);
      setNewTermYears(preset.newTermYears);
    },
    []
  );

  const shareUrl = buildShareUrl("/tools/refinance-breakeven", {
    currentBalance,
    currentRate,
    remainingYears,
    newRate,
    newTermYears,
    closingCosts,
  });

  const handleCopyShare = useCallback(async () => {
    const text = `Refinance: ${formatCurrency(currentBalance)} at ${currentRate}% → ${newRate}% | Save ${formatCurrency(results.monthlySavings)}/mo | Breakeven: ${results.breakevenMonths} months (via GrindStack)`;
    await copyToClipboard(text);
  }, [currentBalance, results, currentRate, newRate]);

  const { currentMonthly, newMonthly, monthlySavings, breakevenMonths, totalSavings } = results;
  const paymentIncreases = newMonthly > currentMonthly;
  const notRecommended = monthlySavings <= 0 || !breakevenMonths;

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-teal)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-teal)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-teal)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20 text-white">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3 9.5L12 4l9 5.5v9.5a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1V9.5z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M9 21v-6h6v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Debt</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Refinance Breakeven Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">See when refinancing your loan pays off</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <div className="flex flex-col gap-7">
      {/* Presets */}
      <div>
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium mb-2">
          Quick Presets
        </p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <Button
              key={preset.label}
              variant="secondary"
              size="sm"
              onClick={() => handlePreset(preset)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Loan details */}
      <div className="flex flex-col gap-4">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium">
          Current Loan
        </p>

        <InputField
          label="Current loan balance"
          prefix="$"
          value={currentBalance.toString()}
          onChange={function(val) {
            const raw = val.replace(/[^0-9.]/g, "");
            setCurrentBalance(Number(raw) || 0);
          }}
          helper="Your remaining mortgage balance"
        />

        <SliderInput
          label="Current interest rate"
          value={currentRate}
          onChange={setCurrentRate}
          min={0}
          max={10}
          step={0.125}
          formatValue={(v) => `${v.toFixed(3).replace(/\.?0+$/, "")}%`}
        />

        <SliderInput
          label="Remaining term"
          value={remainingYears}
          onChange={setRemainingYears}
          min={5}
          max={30}
          step={1}
          formatValue={(v) => `${v} yr${v !== 1 ? "s" : ""}`}
          helper="Years left on your current mortgage"
        />
      </div>

      <div className="border-t border-[var(--color-primary)]/10" />

      <div className="flex flex-col gap-4">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium">
          New Loan Terms
        </p>

        <SliderInput
          label="New interest rate"
          value={newRate}
          onChange={setNewRate}
          min={0}
          max={10}
          step={0.125}
          formatValue={(v) => `${v.toFixed(3).replace(/\.?0+$/, "")}%`}
        />

        {/* New loan term dropdown */}
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-[var(--color-text-primary)]" htmlFor="new-term">
            New loan term
          </label>
          <div className="relative flex items-center">
            <select
              id="new-term"
              value={newTermYears}
              onChange={(e) => setNewTermYears(Number(e.target.value))}
              className="w-full h-[52px] rounded-input border border-[var(--color-primary)]/20 bg-[var(--color-surface)] px-4 pr-10 text-base text-[var(--color-text-primary)] appearance-none cursor-pointer focus:outline-none focus:border-[var(--color-primary)] focus:shadow-input transition-colors duration-200"
            >
              <option value={15}>15 years</option>
              <option value={20}>20 years</option>
              <option value={30}>30 years</option>
            </select>
            <span className="absolute right-3.5 text-[var(--color-text-secondary)] pointer-events-none">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
        </div>

        <InputField
          label="Closing costs / fees"
          prefix="$"
          value={closingCosts.toString()}
          onChange={function(val) {
            const raw = val.replace(/[^0-9.]/g, "");
            setClosingCosts(Number(raw) || 0);
          }}
          helper="Typically 1–2% of loan balance"
        />
      </div>

      {/* Share */}
      <div className="pt-2">
        <button type="button"
          onClick={handleCopyShare}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)] border border-[var(--color-primary)]/30 rounded-full px-4 py-2 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/5 transition-all duration-200"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M10 4L6 8M6 8L10 12M6 8H2a1 1 0 01-1-1V3a1 1 0 011-1h9a1 1 0 011 1v4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Share results
        </button>
        {shareUrl && (
          <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">Shares all inputs via URL</p>
        )}
      </div>
    </div>
  );

  const right = (
    <div className="flex flex-col gap-4">
      {/* YES / NO badge */}
      {notRecommended ? (
        <div className="rounded-card border border-[var(--color-error)]/30 bg-[var(--color-error)]/5 p-5 text-center">
          <span className="inline-block text-sm font-semibold px-3 py-1 rounded-full bg-[var(--color-error)]/10 text-[var(--color-error)] mb-2">
            NOT Recommended
          </span>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {paymentIncreases
              ? `New payment would be ${formatCurrency(newMonthly - currentMonthly)} MORE per month`
              : "Refinancing does not appear to save you money with these terms."}
          </p>
        </div>
      ) : (
        <div className="rounded-card border border-[var(--color-success)]/30 bg-[var(--color-success)]/5 p-5 text-center">
          <span className="inline-block text-sm font-semibold px-3 py-1 rounded-full bg-[var(--color-success)]/10 text-[var(--color-success)] mb-2">
            {results.isWorthIt ? "Yes — Refinance" : "No — Wait"}
          </span>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {results.isWorthIt
              ? `Breakeven in ${breakevenMonths} months — refinancing pays off`
              : `Breakeven takes ${breakevenMonths} months — longer than the new loan term`}
          </p>
        </div>
      )}

      {/* Monthly savings */}
      <ResultCard
        label="Monthly Savings"
        value={notRecommended ? "Not recommended" : formatCurrency(monthlySavings) + "/month"}
        sublabel={
          notRecommended
            ? undefined
            : `${formatCurrency(currentBalance)} at ${currentRate}% → ${newRate}%`
        }
        variant={notRecommended ? "neutral" : "primary"}
      />

      {/* Breakeven */}
      {!notRecommended && (
        <ResultCard
          label="Breakeven Point"
          value={`${breakevenMonths} months`}
          sublabel={
            breakevenMonths > 24
              ? "A long time — make sure you plan to stay in the home"
              : "Recoup all closing costs in this many months"
          }
          variant="accent"
        />
      )}

      {/* Payment increase warning */}
      {paymentIncreases && (
        <div className="rounded-card border border-[var(--color-error)]/30 bg-[var(--color-error)]/5 p-5">
          <p className="text-xs uppercase tracking-wider text-[var(--color-error)] font-medium mb-2">
            Payment Warning
          </p>
          <p className="font-serif text-xl text-[var(--color-error)] leading-tight">
            +{formatCurrency(newMonthly - currentMonthly)}/month
          </p>
          <p className="text-xs text-[var(--color-text-secondary)] mt-1">
            New payment would be higher — refinancing is not recommended in this scenario.
          </p>
        </div>
      )}

      {/* 30-year comparison */}
      <ResultCard
        label="30-Year Cost Comparison"
        value={
          notRecommended
            ? "See breakdown"
            : totalSavings >= 0
            ? `Save ${formatCurrency(totalSavings)}`
            : `Cost ${formatCurrency(Math.abs(totalSavings))}`
        }
        sublabel={
          notRecommended
            ? undefined
            : `Current: ${formatCurrency(results.totalCurrentCost)} vs New: ${formatCurrency(results.totalNewCost)}`
        }
        variant="neutral"
      />

      {/* Breakdown */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-4">
          Full Breakdown
        </p>
        <div className="flex flex-col gap-2.5">
          {[
            {
              label: "Current monthly payment",
              value: formatCurrency(currentMonthly),
              highlight: false,
            },
            {
              label: "New monthly payment",
              value: formatCurrency(newMonthly),
              highlight: false,
            },
            {
              label: "Monthly savings",
              value: formatCurrency(monthlySavings),
              highlight: monthlySavings > 0,
              danger: monthlySavings < 0,
            },
            {
              label: "Closing costs",
              value: formatCurrency(closingCosts),
              highlight: false,
            },
            {
              label: "Time to breakeven",
              value: notRecommended ? "N/A" : `${breakevenMonths} months`,
              highlight: !notRecommended && breakevenMonths <= 24,
            },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-text-secondary)]">{row.label}</span>
              <span
                className={`text-sm font-semibold tabular-nums ${
                  row.highlight
                    ? "text-[var(--color-success)]"
                    : row.danger
                    ? "text-[var(--color-error)]"
                    : "text-[var(--color-text-primary)]"
                }`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const resultsSummary = notRecommended
    ? `Refinancing not recommended — ${paymentIncreases ? `payment would increase by ${formatCurrency(newMonthly - currentMonthly)}/mo` : "no monthly savings"}`
    : `Save ${formatCurrency(monthlySavings)}/month · Breakeven in ${breakevenMonths} months`;

  return (
    <>
      <CalculatorActions calculatorName="Refinance Breakeven Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
