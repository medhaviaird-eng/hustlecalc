"use client";

import { useState, useCallback } from "react";
import { Card } from "@/components/ui/Card";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent, formatYears, formatNumber } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

interface RothVsTraditionalState {
  annualIncome: number;
  currentTaxRate: number;
  retirementTaxRate: number;
  contribution: number;
  yearsUntilWithdrawal: number;
  annualReturn: number;
}

const INITIAL: RothVsTraditionalState = {
  annualIncome: 80000,
  currentTaxRate: 22,
  retirementTaxRate: 15,
  contribution: 7000,
  yearsUntilWithdrawal: 30,
  annualReturn: 7,
};

const FEDERAL_BRACKETS = [
  { max: 11600, rate: 10 },
  { max: 47150, rate: 12 },
  { max: 100525, rate: 22 },
  { max: 191950, rate: 24 },
  { max: 243725, rate: 32 },
  { max: 609350, rate: 35 },
  { max: Infinity, rate: 37 },
];

function getEffectiveFederalRate(income: number): number {
  if (income <= 0) return 0;
  let tax = 0;
  let prevMax = 0;
  for (const bracket of FEDERAL_BRACKETS) {
    const taxable = Math.min(income, bracket.max) - prevMax;
    if (taxable <= 0) break;
    tax += taxable * (bracket.rate / 100);
    prevMax = bracket.max;
  }
  return (tax / income) * 100;
}

export function RothVsTraditionalCalculator() {
  const [inputs, setInputs] = useState<RothVsTraditionalState>(INITIAL);

  const update = useCallback(<K extends keyof RothVsTraditionalState>(
    key: K,
    value: RothVsTraditionalState[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  const {
    annualIncome,
    currentTaxRate,
    retirementTaxRate,
    contribution,
    yearsUntilWithdrawal,
    annualReturn,
  } = inputs;

  const r = annualReturn / 100;
  const n = yearsUntilWithdrawal;
  const growthFactor = Math.pow(1 + r, n);

  // Traditional: contribute pre-tax, full balance taxed at retirement
  // To spend $contribution after-tax NOW, you need gross = contribution / (1 - currentTaxRate)
  // That gross amount goes in Traditional pre-tax
  const taxFactor = Math.max(0.01, 1 - currentTaxRate / 100); // Guard against 100% rate
  const traditionalGross = contribution / taxFactor;
  const traditionalGrossValue = traditionalGross * growthFactor;
  const traditionalNet = traditionalGrossValue * (1 - retirementTaxRate / 100);

  // Roth: you pay current tax, then contribute after-tax dollars
  // $contribution after-tax = $contribution / (1 - currentTaxRate) gross cost
  // But the contribution itself is after-tax dollars already in the account
  const rothContribution = contribution;
  const rothValue = rothContribution * growthFactor; // tax-free withdrawal

  // Tax paid under each strategy
  const traditionalTaxPaidAtRetirement = traditionalGrossValue * (retirementTaxRate / 100);
  const rothTaxPaidNow = (contribution / (1 - currentTaxRate / 100)) * (currentTaxRate / 100);

  const difference = Math.abs(traditionalNet - rothValue);
  const traditionalWins = currentTaxRate > retirementTaxRate;
  const rothWins = currentTaxRate < retirementTaxRate;
  const tie = Math.abs(currentTaxRate - retirementTaxRate) < 0.1;

  // Breakeven: retirement tax rate at which both produce the same net
  const breakevenRate = currentTaxRate;

  // Tax bracket visualization: which federal bracket does income fall in?
  const effectiveFederal = getEffectiveFederalRate(annualIncome);
  const bracketMaxRate = (() => {
    let prevMax = 0;
    for (const b of FEDERAL_BRACKETS) {
      if (annualIncome > prevMax && annualIncome <= b.max) return b.rate;
      prevMax = b.max;
    }
    return 37;
  })();

  const effectiveLabel =
    currentTaxRate <= 12 ? "Low bracket" :
    currentTaxRate <= 22 ? "22% federal (single ~$47K)" :
    currentTaxRate <= 24 ? "24% federal (single ~$100K)" :
    currentTaxRate <= 32 ? "32% federal (single ~$190K)" :
    "35–37% federal (high income)";

  const shareUrl = buildShareUrl("/tools/roth-vs-traditional", {
    annualIncome: inputs.annualIncome,
    currentTaxRate: inputs.currentTaxRate,
    retirementTaxRate: inputs.retirementTaxRate,
    contribution: inputs.contribution,
    yearsUntilWithdrawal: inputs.yearsUntilWithdrawal,
    annualReturn: inputs.annualReturn,
  });

  const handleCopyShare = useCallback(async () => {
    const winner = traditionalWins ? "Traditional" : rothWins ? "Roth" : "Either";
    await copyToClipboard(
      `${winner} IRA wins for someone in the ${currentTaxRate}% bracket — via GrindStack`
    );
  }, [traditionalWins, rothWins, currentTaxRate]);

  // ── Render ──────────────────────────────────────────────────────────────────
  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-success)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-success)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-success)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white" aria-hidden="true">
            <path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/>
            <path d="M2 9v1c0 1.1.9 2 2 2h1"/>
            <path d="M16 11h.01"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Retirement</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Roth vs Traditional Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Compare Roth and Traditional IRA contributions</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <Card className="space-y-6">
      <h2 className="font-serif text-xl text-[var(--color-text-primary)]">Your Tax Situation</h2>
      <InputField
        label="Current annual income"
        prefix="$"
        value={annualIncome.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("annualIncome", Number(raw) || 0);
        }}
        helper={`Federal effective rate: ~${effectiveFederal.toFixed(0)}% at this income`}
      />

      <SliderInput
        label="Current marginal tax rate (now)"
        value={currentTaxRate}
        onChange={(v) => update("currentTaxRate", v)}
        min={10}
        max={40}
        step={1}
        formatValue={(v) => `${v}%`}
        helper={effectiveLabel}
      />

      {/* Tax bracket visualization */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-4">
        <p className="text-xs text-[var(--color-text-secondary)] mb-2 font-medium">Tax bracket position</p>
        <div className="relative h-3 bg-[var(--color-primary)]/10 rounded-full overflow-hidden">
          <div
            className="absolute top-0 left-0 h-full bg-[var(--color-accent)] rounded-full transition-all duration-300"
            style={{ width: `${((currentTaxRate - 10) / 30) * 100}%` }}
          />
          <div
            className="absolute top-0 w-0.5 h-full bg-[var(--color-primary)]/60"
            style={{ left: `${((bracketMaxRate - 10) / 30) * 100}%` }}
            title={`Federal bracket: ${bracketMaxRate}%`}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-xs text-[var(--color-text-secondary)]">10%</span>
          <span className="text-xs text-[var(--color-text-secondary)]">40%</span>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">
          You&apos;re at <span className="font-semibold text-[var(--color-text-primary)]">{currentTaxRate}%</span> marginal rate
          {bracketMaxRate !== currentTaxRate && (
            <> — federal bracket tops out at {bracketMaxRate}%</>
          )}
        </p>
      </div>

      <SliderInput
        label="Expected tax rate in retirement"
        value={retirementTaxRate}
        onChange={(v) => update("retirementTaxRate", v)}
        min={5}
        max={40}
        step={1}
        formatValue={(v) => `${v}%`}
        helper="Account for potential changes in tax law, Social Security, state taxes"
      />

      <h2 className="font-serif text-xl text-[var(--color-text-primary)] pt-2">Contribution Details</h2>

      <InputField
        label="Annual contribution amount"
        prefix="$"
        value={contribution.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("contribution", Number(raw) || 0);
        }}
        helper="IRA contribution limit: $7,500 in 2025 ($8,500 if 50+)"
      />

      <SliderInput
        label="Years until withdrawal"
        value={yearsUntilWithdrawal}
        onChange={(v) => update("yearsUntilWithdrawal", v)}
        min={10}
        max={50}
        step={1}
        formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
      />

      <SliderInput
        label="Expected annual return"
        value={annualReturn}
        onChange={(v) => update("annualReturn", v)}
        min={4}
        max={10}
        step={0.5}
        formatValue={(v) => `${v}%`}
        helper="Historically S&P 500 ~10% nominal, ~7% inflation-adjusted"
      />

      {/* Share button */}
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
          <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">
            Shares all inputs via URL
          </p>
        )}
      </div>
    </Card>
  );

  const right = (
    <>
      {/* Winner — primary */}
      <ResultCard
        label={tie ? "Either Account Works" : traditionalWins ? "Traditional IRA Wins" : "Roth IRA Wins"}
        value={
          tie
            ? "They're Equal"
            : traditionalWins
            ? `+${formatCurrency(difference)}`
            : `+${formatCurrency(difference)}`
        }
        sublabel={
          tie
            ? "At equal tax rates, both produce the same after-tax result"
            : traditionalWins
            ? `Traditional nets you ${formatCurrency(traditionalNet)} after-tax vs ${formatCurrency(rothValue)} from Roth`
            : `Roth nets you ${formatCurrency(rothValue)} tax-free vs ${formatCurrency(traditionalNet)} after-tax from Traditional`
        }
        variant="primary"
      />

      {/* Breakeven rate */}
      <ResultCard
        label="Breakeven Tax Rate"
        value={`${breakevenRate.toFixed(0)}%`}
        sublabel={
          retirementTaxRate < breakevenRate
            ? `Traditional wins — your ${retirementTaxRate}% expected rate is below the ${breakevenRate}% breakeven`
            : retirementTaxRate > breakevenRate
            ? `Roth wins — your ${retirementTaxRate}% expected rate is above the ${breakevenRate}% breakeven`
            : `Your ${retirementTaxRate}% expected rate is exactly at breakeven`
        }
        variant="accent"
      />

      {/* After-tax value comparison */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          After-Tax Value at Year {yearsUntilWithdrawal}
        </p>

        <div className="flex flex-col gap-3">
          {/* Roth */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-[var(--color-text-secondary)]">Roth IRA</span>
              <span className={`text-sm font-bold tabular-nums ${rothWins ? "text-[var(--color-success)]" : "text-[var(--color-text-primary)]"}`}>
                {formatCurrency(rothValue)}
              </span>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] pl-0">
              {formatCurrency(contribution)} × {growthFactor.toFixed(2)} growth, tax-free
            </p>
          </div>

          <div className="border-t border-[var(--color-primary)]/10" />

          {/* Traditional */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-[var(--color-text-secondary)]">Traditional IRA</span>
              <span className={`text-sm font-bold tabular-nums ${traditionalWins ? "text-[var(--color-success)]" : "text-[var(--color-text-primary)]"}`}>
                {formatCurrency(traditionalNet)}
              </span>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)]">
              {formatCurrency(traditionalGross)} gross × {growthFactor.toFixed(2)} growth, taxed at {retirementTaxRate}%
            </p>
          </div>
        </div>

        {difference > 0 && (
          <>
            <div className="border-t border-[var(--color-primary)]/10" />
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-[var(--color-text-primary)]">
                {traditionalWins ? "Traditional advantage" : "Roth advantage"}
              </span>
              <span className={`text-sm font-bold tabular-nums ${traditionalWins ? "text-[var(--color-success)]" : "text-[var(--color-success)]"}`}>
                +{formatCurrency(difference)}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Annual tax comparison */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Tax Paid Comparison
        </p>

        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Traditional — paid at retirement</span>
          <span className="text-sm font-semibold text-[var(--color-error)] tabular-nums">
            {formatCurrency(traditionalTaxPaidAtRetirement)}
          </span>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] pl-0 -mt-1">
          On {formatCurrency(traditionalGrossValue)} gross value at {retirementTaxRate}%
        </p>

        <div className="border-t border-[var(--color-primary)]/10" />

        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-[var(--color-text-secondary)]">Roth — paid now</span>
          <span className="text-sm font-semibold text-[var(--color-warning)] tabular-nums">
            {formatCurrency(rothTaxPaidNow)}
          </span>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] pl-0 -mt-1">
          On equivalent gross contribution at {currentTaxRate}% now
        </p>
      </div>

      {/* Practical note */}
      <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-4 flex flex-col gap-2">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Key Insight</p>
        <p className="text-sm text-[var(--color-text-primary)] leading-relaxed">
          {traditionalWins ? (
            <>
              Your <span className="font-semibold">{currentTaxRate}%</span> current rate is higher than
              your expected <span className="font-semibold">{retirementTaxRate}%</span> retirement rate.
              Traditional lets you defer tax at {currentTaxRate}% and pay at the lower{" "}
              {retirementTaxRate}% rate — saving{" "}
              <span className="font-semibold">{formatCurrency(difference)}</span>.
            </>
          ) : (
            <>
              Your <span className="font-semibold">{currentTaxRate}%</span> current rate is lower than
              your expected <span className="font-semibold">{retirementTaxRate}%</span> retirement rate.
              Roth locks in the lower rate now — growth is completely tax-free, saving you{" "}
              <span className="font-semibold">{formatCurrency(difference)}</span>.
            </>
          )}
        </p>
      </div>
    </>
  );

  const resultsSummary = `${tie ? "Either account works" : traditionalWins ? "Traditional IRA wins" : "Roth IRA wins"} — ${formatCurrency(difference)} advantage at ${currentTaxRate}% current / ${retirementTaxRate}% retirement tax rates`;

  return (
    <>
      <CalculatorActions calculatorName="Roth vs Traditional Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
