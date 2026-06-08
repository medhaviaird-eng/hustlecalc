"use client";

import { useState, useCallback } from "react";
import { Card } from "@/components/ui/Card";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatPercent, formatYears, formatNumber } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

interface Match401kState {
  salary: number;
  contributionPct: number;
  matchFormula: string;
  // Custom values shown when "Custom" is selected
  customMatchPct: number;
  customMaxMatchPct: number;
  age: number;
}

const INITIAL: Match401kState = {
  salary: 75000,
  contributionPct: 3,
  matchFormula: "50_6",
  customMatchPct: 50,
  customMaxMatchPct: 6,
  age: 30,
};

const MATCH_FORMULAS = [
  { value: "50_6", label: "50% up to 6% (most common)", matchPct: 50, maxMatchPct: 6 },
  { value: "100_3", label: "100% up to 3%", matchPct: 100, maxMatchPct: 3 },
  { value: "50_4", label: "50% up to 4%", matchPct: 50, maxMatchPct: 4 },
  { value: "100_6", label: "100% up to 6%", matchPct: 100, maxMatchPct: 6 },
  { value: "100_5", label: "Dollar-for-dollar up to 5%", matchPct: 100, maxMatchPct: 5 },
  { value: "custom", label: "Custom", matchPct: 50, maxMatchPct: 6 },
];

function getFormula(formulaKey: string, customMatchPct: number, customMaxMatchPct: number) {
  const preset = MATCH_FORMULAS.find((f) => f.value === formulaKey);
  if (formulaKey === "custom") {
    return { matchPct: customMatchPct, maxMatchPct: customMaxMatchPct };
  }
  return preset ?? { matchPct: 50, maxMatchPct: 6 };
}

export function Match401kCalculator() {
  const [inputs, setInputs] = useState<Match401kState>(INITIAL);

  const update = useCallback(<K extends keyof Match401kState>(
    key: K,
    value: Match401kState[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  const { matchPct, maxMatchPct } = getFormula(
    inputs.matchFormula,
    inputs.customMatchPct,
    inputs.customMaxMatchPct
  );

  const salary = inputs.salary;
  const contribPct = inputs.contributionPct;

  // Employee contribution rate as decimal
  const employeeContribRate = contribPct / 100;
  const employeeContribDollars = salary * employeeContribRate;

  // Employer match cap (max employer dollars per year)
  const matchCap = salary * (maxMatchPct / 100);

  // Actual employer contribution based on what employee is contributing
  // The "up to X%" means: employer matches X% of salary, but only on contributions UP TO Y%
  // Formula: employerContrib = min(employee_contrib_rate, max_match_pct) * match_pct
  const effectiveEmployeeRate = Math.min(employeeContribRate, maxMatchPct / 100);
  const employerContrib = effectiveEmployeeRate * (matchPct / 100) * salary;

  // Percent of salary that the match represents
  const matchPercentOfSalary = (employerContrib / salary) * 100;

  // What's being left on the table
  const matchCapUncaptured = Math.max(0, matchCap - employerContrib);

  // Threshold contribution % needed to capture full match
  const fullMatchContribPct = maxMatchPct; // contribute at least maxMatchPct% to get full match

  // 30-year value of employer match at 7% growth
  const yearsToRetirement = Math.max(0, 65 - inputs.age);
  const matchFutureValue = employerContrib * Math.pow(1.07, yearsToRetirement);
  const fullMatchFutureValue = matchCap * Math.pow(1.07, yearsToRetirement);

  const shareUrl = buildShareUrl("/tools/401k-match-maximizer", {
    salary: inputs.salary,
    contributionPct: inputs.contributionPct,
    matchFormula: inputs.matchFormula,
    customMatchPct: inputs.customMatchPct,
    customMaxMatchPct: inputs.customMaxMatchPct,
    age: inputs.age,
  });

  const handleCopyShare = useCallback(async () => {
    const text = matchCapUncaptured > 0
      ? `I'm leaving ${formatCurrency(matchCapUncaptured)}/yr in 401k match on the table. Fix: contribute ${fullMatchContribPct}% — via GrindStack 401k Match Maximizer`
      : `I'm capturing my full employer 401k match. My employer's ${formatCurrency(employerContrib)}/yr contribution will be worth ${formatCurrency(matchFutureValue)} by retirement — via GrindStack`;
    await copyToClipboard(text);
  }, [employerContrib, matchCapUncaptured, fullMatchContribPct, matchFutureValue]);

  const isMissingMatch = matchCapUncaptured > 0;

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-success)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-success)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-success)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Retirement</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">401k Match Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">See how employer 401k matching grows your retirement savings</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <Card className="space-y-6">
      <InputField
        label="Annual salary"
        prefix="$"
        value={inputs.salary.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("salary", Number(raw) || 0);
        }}
        helper="Your gross annual salary"
      />

      <SliderInput
        label="Current 401k contribution"
        value={inputs.contributionPct}
        onChange={(v) => update("contributionPct", v)}
        min={0}
        max={20}
        step={0.5}
        formatValue={(v) => `${v}%`}
        helper={`${formatCurrency(employeeContribDollars)}/yr`}
      />

      <SelectField
        label="Employer match formula"
        value={inputs.matchFormula}
        onChange={(e) => update("matchFormula", e.target.value)}
        options={MATCH_FORMULAS.map((f) => ({
          value: f.value,
          label: f.label,
        }))}
        helper={
          matchPct === 100
            ? "Dollar-for-dollar — each dollar you contribute is matched"
            : `${matchPct}% match on contributions up to ${maxMatchPct}% of salary`
        }
      />

      {inputs.matchFormula === "custom" && (
        <>
          <SliderInput
            label="Employer match %"
            value={inputs.customMatchPct}
            onChange={(v) => update("customMatchPct", v)}
            min={0}
            max={100}
            step={5}
            formatValue={(v) => `${v}%`}
            helper="What percent of your contributions does your employer match?"
          />
          <SliderInput
            label="Max match % (match cap)"
            value={inputs.customMaxMatchPct}
            onChange={(v) => update("customMaxMatchPct", v)}
            min={1}
            max={15}
            step={0.5}
            formatValue={(v) => `up to ${v}% of salary`}
            helper="Maximum employer match as a percent of your salary"
          />
        </>
      )}

      <SliderInput
        label="Your age"
        value={inputs.age}
        onChange={(v) => update("age", v)}
        min={18}
        max={60}
        step={1}
        formatValue={(v) => `${v} year${v !== 1 ? "s" : ""} old`}
        helper={yearsToRetirement > 0 ? `${yearsToRetirement} years to age 65` : "At or past age 65"}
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
      {/* Primary: what you're getting */}
      <ResultCard
        label="Employer match you're getting"
        value={`${formatCurrency(employerContrib)}/yr`}
        sublabel={
          matchPercentOfSalary > 0
            ? `That's ${formatPercent(matchPercentOfSalary / 100, 2)} of your salary — free money`
            : "You're not contributing enough to earn any match"
        }
        variant={isMissingMatch ? "neutral" : "primary"}
      />

      {/* Warning: what's being left on the table */}
      {isMissingMatch && (
        <div className="rounded-card border border-[var(--color-error)]/30 bg-[var(--color-error)]/5 px-5 py-4">
          <div className="flex items-start gap-3">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0 mt-0.5 text-[var(--color-error)]" aria-hidden="true">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 4v5M8 10.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-[var(--color-error)] mb-0.5">
                Leaving {formatCurrency(matchCapUncaptured)}/yr on the table
              </p>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                At your current {contribPct}% contribution, your employer only matches up to {maxMatchPct}% of your salary. Contribute at least{" "}
                <span className="font-semibold text-[var(--color-error)]">{fullMatchContribPct}%</span> to capture the full match.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Full match threshold */}
      <ResultCard
        label="Full match threshold"
        value={`${fullMatchContribPct}%`}
        sublabel={`Contribute at least ${fullMatchContribPct}% of your salary to capture the full ${formatCurrency(matchCap)}/yr employer match`}
        variant={isMissingMatch ? "accent" : "neutral"}
      />

      {/* 30-year value of employer match */}
      {yearsToRetirement > 0 ? (
        <ResultCard
          label="30-year value of employer match"
          value={formatCurrency(matchFutureValue)}
          sublabel={`Your employer's ${formatCurrency(employerContrib)}/yr grows to ${formatCurrency(matchFutureValue)} at 7% annual growth by age 65`}
          variant={isMissingMatch ? "neutral" : "accent"}
        />
      ) : (
        <ResultCard
          label="30-year value of employer match"
          value={formatCurrency(employerContrib)}
          sublabel="You're at or past age 65 — employer match no longer grows"
          variant="neutral"
        />
      )}

      {/* Visual: contribution level vs full match */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Your Contribution Level
        </p>

        {/* Current vs full match bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-[var(--color-text-secondary)] mb-1">
            <span>Your contribution</span>
            <span className="font-medium text-[var(--color-text-primary)]">{contribPct}%</span>
          </div>
          <div className="w-full bg-[var(--color-primary)]/10 rounded-full h-3 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, (contribPct / Math.max(maxMatchPct, contribPct)) * 100)}%`,
                backgroundColor: isMissingMatch ? "var(--color-stretch)" : "var(--color-safe)",
              }}
            />
          </div>
          <div className="flex justify-between text-xs text-[var(--color-text-secondary)] mt-1">
            <span>Full match capture</span>
            <span className="font-medium text-[var(--color-text-primary)]">
              {isMissingMatch
                ? `${Math.round((contribPct / maxMatchPct) * 100)}% of match`
                : "100% — full match!"}
            </span>
          </div>
        </div>

        <div className="border-t border-[var(--color-primary)]/10 pt-3 flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm text-[var(--color-text-secondary)]">Employer contributes</span>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
              {formatCurrency(employerContrib)}/yr
            </span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm text-[var(--color-text-secondary)]">Full match cap</span>
            <span className="text-sm font-semibold text-[var(--color-text-secondary)] tabular-nums">
              {formatCurrency(matchCap)}/yr
            </span>
          </div>
          {isMissingMatch && (
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-[var(--color-error)] font-medium">Missing out on</span>
              <span className="text-sm font-bold text-[var(--color-error)] tabular-nums">
                {formatCurrency(matchCapUncaptured)}/yr
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Info */}
      {!isMissingMatch && (
        <div className="rounded-card border border-[var(--color-success)]/30 bg-[var(--color-success)]/5 px-5 py-4">
          <div className="flex items-start gap-3">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0 mt-0.5 text-[var(--color-success)]" aria-hidden="true">
              <path d="M2 8.5l4 4 8-8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              You're capturing the full employer match — that's the most important financial
              decision you can make before maxing out other accounts.
            </p>
          </div>
        </div>
      )}
    </>
  );

  const resultsSummary = isMissingMatch
    ? `Leaving ${formatCurrency(matchCapUncaptured)}/yr on the table — contribute ${fullMatchContribPct}% to capture full match`
    : `Capturing full employer match: ${formatCurrency(employerContrib)}/yr (${formatPercent(matchPercentOfSalary / 100, 2)} of salary)`;

  return (
    <>
      <CalculatorActions calculatorName="401k Match Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
