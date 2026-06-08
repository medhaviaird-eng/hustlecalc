"use client";

import { useState, useCallback } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatCurrency, formatPercent, formatYears, formatNumber } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";

interface PslfState {
  loanBalance: number;
  annualIncome: number;
  familySize: number;
  filingStatus: "single" | "married_joint" | "married_separate";
  employmentType: "public_service" | "not_for_profit" | "private";
  repaymentPlan: "standard" | "save" | "paye" | "ibr" | "other";
}

const INITIAL: PslfState = {
  loanBalance: 60000,
  annualIncome: 55000,
  familySize: 2,
  filingStatus: "single",
  employmentType: "public_service",
  repaymentPlan: "save",
};

const FPL = 22500; // 100% FPL for a single adult (2024 approximate)

function calcStandard(loanBalance: number) {
  const r = 0.06 / 12;
  const n = 120;
  const monthly = loanBalance * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPaid = monthly * 120;
  return {
    monthly: Math.round(monthly),
    totalPaid: Math.round(totalPaid),
    forgiven: 0,
    netCost: Math.round(totalPaid),
    debtFreeYears: 10,
    debtFreeLabel: "10 years",
    taxOnForgiven: 0,
  };
}

function calcSAVE(loanBalance: number, annualIncome: number) {
  // SAVE: payment = 10% of income above 225% FPL
  const fplThreshold = FPL;
  const discretionaryIncome = Math.max(0, annualIncome - fplThreshold);
  const monthly = Math.max(0, discretionaryIncome * 0.10 / 12);
  const totalPaid = monthly * 240; // 20 years undergrad
  const forgiven = Math.max(0, loanBalance - totalPaid);
  const taxOnForgiven = forgiven * 0.22; // taxed as income
  return {
    monthly: Math.round(monthly),
    totalPaid: Math.round(totalPaid),
    forgiven: Math.round(forgiven),
    netCost: Math.round(totalPaid),
    debtFreeYears: 20,
    debtFreeLabel: "20 years",
    taxOnForgiven: Math.round(taxOnForgiven),
  };
}

function calcPSLF(loanBalance: number, annualIncome: number) {
  // PSLF: SAVE-style payment for 10 years, then forgive remainder (tax-free)
  const fplThreshold = FPL;
  const discretionaryIncome = Math.max(0, annualIncome - fplThreshold);
  const monthly = Math.max(0, discretionaryIncome * 0.10 / 12);
  const totalPaid = monthly * 120; // 10 years
  const forgiven = Math.max(0, loanBalance - totalPaid);
  return {
    monthly: Math.round(monthly),
    totalPaid: Math.round(totalPaid),
    forgiven: Math.round(forgiven),
    netCost: Math.round(totalPaid),
    debtFreeYears: 10,
    debtFreeLabel: "10 years",
    taxOnForgiven: 0,
  };
}

interface PlanResult {
  key: string;
  name: string;
  monthly: number;
  totalPaid: number;
  forgiven: number;
  netCost: number;
  debtFreeLabel: string;
  taxOnForgiven: number;
  isBest: boolean;
  highlight: "primary" | "accent" | "neutral" | null;
}

export function PslfCalculator() {
  const [inputs, setInputs] = useState<PslfState>(INITIAL);

  const update = useCallback(<K extends keyof PslfState>(
    key: K,
    value: PslfState[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  const standard = calcStandard(inputs.loanBalance);
  const save = calcSAVE(inputs.loanBalance, inputs.annualIncome);
  const pslf = calcPSLF(inputs.loanBalance, inputs.annualIncome);

  const plans: PlanResult[] = [
    {
      key: "standard",
      name: "Standard Repayment",
      ...standard,
      isBest: false,
      highlight: null,
    },
    {
      key: "save",
      name: "SAVE Plan",
      ...save,
      isBest: false,
      highlight: null,
    },
    {
      key: "pslf",
      name: inputs.employmentType === "public_service" || inputs.employmentType === "not_for_profit"
        ? "PSLF"
        : "PSLF (if eligible)",
      ...pslf,
      isBest: false,
      highlight: null,
    },
  ];

  // Mark best: lowest net cost wins
  const bestPlan = plans.reduce((a, b) => (a.netCost < b.netCost ? a : b));
  plans.forEach((p) => {
    p.isBest = p.key === bestPlan.key;
    p.highlight = p.isBest ? "primary" : "neutral";
  });

  const shareUrl = buildShareUrl("/tools/pslf-calculator", {
    loanBalance: inputs.loanBalance,
    annualIncome: inputs.annualIncome,
    familySize: inputs.familySize,
    filingStatus: inputs.filingStatus,
    employmentType: inputs.employmentType,
    repaymentPlan: inputs.repaymentPlan,
  });

  const handleCopyShare = useCallback(async () => {
    const best = bestPlan.name;
    await copyToClipboard(
      `${best} is the cheapest option for my ${formatCurrency(inputs.loanBalance)} student loans — via GrindStack PSLF Calculator`
    );
  }, [bestPlan, inputs.loanBalance]);

  const pslfAdvantage = pslf.netCost < save.netCost
    ? pslf.netCost - save.netCost
    : 0;

  // Results summary for CalculatorActions
  const resultsSummary = `Best plan: ${bestPlan.name} with net cost of ${formatCurrency(bestPlan.netCost, 0)}. ` +
    `Loan balance: ${formatCurrency(inputs.loanBalance)}. ` +
    `Annual income: ${formatCurrency(inputs.annualIncome)}.`;

  // Gradient header
  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-info)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-info)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-info)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20 text-white">
          {/* Graduation cap / loan icon */}
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 4L2 9l10 5 10-5-10-5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M2 9v6c0 1.1 4.5 2 10 2s10-.9 10-2V9" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M17 13v4c0 1.1-2.2 2-5 2s-5-.9-5-2v-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="17" cy="15" r="2" fill="currentColor" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Debt</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">PSLF Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate Public Service Loan Forgiveness savings</p>
        </div>
      </div>
    </div>
  );

  // Left: Inputs card
  const left = (
    <div className="flex flex-col gap-7">
      <InputField
        label="Total loan balance"
        prefix="$"
        value={inputs.loanBalance.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("loanBalance", Number(raw) || 0);
        }}
        helper="Your total federal student loan balance"
      />

      <InputField
        label="Annual income"
        prefix="$"
        value={inputs.annualIncome.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("annualIncome", Number(raw) || 0);
        }}
        helper="Your gross annual income"
      />

      <SliderInput
        label="Family size"
        value={inputs.familySize}
        onChange={(v) => update("familySize", v)}
        min={1}
        max={10}
        step={1}
        formatValue={(v) => `${v} ${v === 1 ? "person" : "people"}`}
        helper="Used to determine your FPL threshold for SAVE plan payments"
      />

      <SelectField
        label="Filing status"
        value={inputs.filingStatus}
        onChange={(e) =>
          update(
            "filingStatus",
            e.target.value as PslfState["filingStatus"]
          )
        }
        options={[
          { value: "single", label: "Single" },
          { value: "married_joint", label: "Married Filing Jointly" },
          { value: "married_separate", label: "Married Filing Separately" },
        ]}
        helper="Filing separately can lower SAVE payments"
      />

      <SelectField
        label="Employment type"
        value={inputs.employmentType}
        onChange={(e) =>
          update(
            "employmentType",
            e.target.value as PslfState["employmentType"]
          )
        }
        options={[
          { value: "public_service", label: "Public Service (PSLF-eligible)" },
          { value: "not_for_profit", label: "Not-for-profit" },
          { value: "private", label: "Private sector" },
        ]}
        helper="PSLF requires 120 payments while employed at a qualifying employer"
      />

      <SelectField
        label="Current repayment plan"
        value={inputs.repaymentPlan}
        onChange={(e) =>
          update(
            "repaymentPlan",
            e.target.value as PslfState["repaymentPlan"]
          )
        }
        options={[
          { value: "standard", label: "Standard (10-year)" },
          { value: "save", label: "SAVE (income-driven)" },
          { value: "paye", label: "PAYE" },
          { value: "ibr", label: "IBR" },
          { value: "other", label: "Other" },
        ]}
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
    </div>
  );

  // Right: Results
  const right = (
    <div className="flex flex-col gap-4">
      <p className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)] font-medium mb-1">
        Side-by-Side Comparison
      </p>

      {/* Best plan badge */}
      {bestPlan && (
        <div className="rounded-card border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/5 px-5 py-3 flex items-center gap-3">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="flex-shrink-0 text-[var(--color-accent)]" aria-hidden="true">
            <path d="M9 1l2.09 4.26L16 6.14l-3.5 3.41.83 4.81L9 12.25l-4.33 2.11.83-4.81L2 6.14l4.91-.88L9 1z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">Best plan: {bestPlan.name}</p>
            <p className="text-xs text-[var(--color-text-secondary)]">Lowest net cost after forgiveness</p>
          </div>
        </div>
      )}

      {/* PSLF advantage callout */}
      {pslfAdvantage > 0 && inputs.employmentType !== "private" && (
        <div className="rounded-card border border-[var(--color-success)]/30 bg-[var(--color-success)]/5 px-5 py-3">
          <p className="text-sm font-semibold text-[var(--color-success)] mb-0.5">PSLF Advantage</p>
          <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
            PSLF saves you <span className="font-semibold text-[var(--color-success)]">{formatCurrency(pslfAdvantage)}</span> vs SAVE — because PSLF forgiveness is tax-free while SAVE forgiveness is taxed as income.
          </p>
        </div>
      )}

      {plans.map((plan) => (
        <ResultCard
          key={plan.key}
          label={plan.name}
          value={formatCurrency(plan.netCost, 0)}
          sublabel={`Net cost after forgiveness`}
          variant={plan.highlight as "primary" | "accent" | "neutral"}
        />
      ))}

      {/* Detailed breakdown */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Detailed Comparison
        </p>

        {/* Header row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-[var(--color-text-secondary)] font-medium border-b border-[var(--color-primary)]/10 pb-2">
          <span>Plan</span>
          <span className="text-right">Monthly</span>
          <span className="text-right">Forgiven</span>
          <span className="text-right">Debt-free</span>
        </div>

        {plans.map((plan) => (
          <div key={plan.key} className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs items-start">
            <span className={`font-medium ${plan.isBest ? "text-[var(--color-accent)]" : "text-[var(--color-text-primary)]"}`}>
              {plan.name}
              {plan.isBest && " ★"}
            </span>
            <span className="text-right text-[var(--color-text-primary)] tabular-nums">
              {plan.monthly === 0 ? "$0" : formatCurrency(plan.monthly, 0)}
            </span>
            <span className="text-right text-[var(--color-warning)] tabular-nums">
              {plan.forgiven === 0 ? "—"
                : plan.taxOnForgiven > 0
                ? `${formatCurrency(plan.forgiven, 0)}*`
                : formatCurrency(plan.forgiven, 0)}
            </span>
            <span className="text-right text-[var(--color-text-secondary)]">
              {plan.debtFreeLabel}
            </span>
          </div>
        ))}

        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          * SAVE forgiveness is taxed as income (~22% tax). PSLF forgiveness is tax-free.
        </p>
      </div>

      {/* Warning */}
      <div className="rounded-card border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/5 px-5 py-4">
        <div className="flex items-start gap-3">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0 mt-0.5 text-[var(--color-warning)]" aria-hidden="true">
            <path d="M8 1L1 14h14L8 1z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M8 6v4M8 11.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
            These are estimates. Consult your student loan servicer for your actual numbers. PSLF requires 120 qualifying payments while employed at a qualifying employer.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <CalculatorActions calculatorName="PSLF Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} calculatorSlug="pslf-calculator" />
    </>
  );
}
