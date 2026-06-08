// src/components/calculators/UkTaxCodeChecker.tsx
"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { formatGBP, formatGBP2, getPersonalAllowance, computeIncomeTax, computeTaxBands } from "@/lib/uk-tax-engine";
import { UK_INCOME_TAX_BANDS, MARRIAGE_ALLOWANCE } from "@/lib/uk-tax-data";
import { TaxBandsChart } from "@/components/ui/TaxBandsChart";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";

// --- Types --------------------------------------------------------------------

interface TaxCodeDef {
  code: string;
  label: string;
  personalAllowance: number;
  rate: string;
  description: string;
}

// --- Code definitions ---------------------------------------------------------

const SPECIAL_CODES: Record<string, TaxCodeDef> = {
  BR: {
    code: "BR",
    label: "Basic Rate",
    personalAllowance: 0,
    rate: `${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}%`,
    description:
      "All your income is taxed at the basic rate (20%). No personal allowance is being used — likely because you're already using your full allowance with another job or pension.",
  },
  D0: {
    code: "D0",
    label: "Higher Rate",
    personalAllowance: 0,
    rate: `${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}%`,
    description:
      "All your income is taxed at the higher rate (40%). No personal allowance is applied — you have another job or source using up your full allowance.",
  },
  D1: {
    code: "D1",
    label: "Additional Rate",
    personalAllowance: 0,
    rate: `${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}%`,
    description:
      "All your income is taxed at the additional rate (45%). No personal allowance is applied.",
  },
  NT: {
    code: "NT",
    label: "No Tax",
    personalAllowance: 0,
    rate: "0%",
    description:
      "No tax is taken from this income. Typically used for company benefits, redundancy above threshold, or when HMRC has instructed no tax.",
  },
  OT: {
    code: "0T",
    label: "No Tax-Free Allowance",
    personalAllowance: 0,
    rate: "varies",
    description:
      "Your full tax-free personal allowance has been used up elsewhere (e.g., another job or pension). Tax is charged on all income from this source.",
  },
  "0T": {
    code: "0T",
    label: "No Tax-Free Allowance",
    personalAllowance: 0,
    rate: "varies",
    description:
      "Your full tax-free personal allowance has been used up elsewhere (e.g., another job or pension). Tax is charged on all income from this source.",
  },
  M: {
    code: "M",
    label: "Marriage Allowance Received",
    personalAllowance: UK_INCOME_TAX_BANDS.personalAllowance + MARRIAGE_ALLOWANCE.transferAmount,
    rate: `${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}%`,
    description:
      `You received 10% of your partner's unused personal allowance (£${MARRIAGE_ALLOWANCE.transferAmount.toLocaleString()}). Your total PA is £${(UK_INCOME_TAX_BANDS.personalAllowance + MARRIAGE_ALLOWANCE.transferAmount).toLocaleString()} instead of £${UK_INCOME_TAX_BANDS.personalAllowance.toLocaleString()}. You pay 20% tax on income above that.`,
  },
  N: {
    code: "N",
    label: "Marriage Allowance Transferred",
    personalAllowance: UK_INCOME_TAX_BANDS.personalAllowance - MARRIAGE_ALLOWANCE.transferAmount,
    rate: `${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}%`,
    description:
      `You transferred 10% of your unused personal allowance to your spouse/civil partner. Your PA is reduced by £${MARRIAGE_ALLOWANCE.transferAmount.toLocaleString()} to £${(UK_INCOME_TAX_BANDS.personalAllowance - MARRIAGE_ALLOWANCE.transferAmount).toLocaleString()}. They get a tax credit.`,
  },
  T: {
    code: "T",
    label: "Review Code",
    personalAllowance: 0,
    rate: "tbc",
    description:
      `HMRC is reviewing your allowance — usually because your income is over ${UK_INCOME_TAX_BANDS.paTaperThreshold.toLocaleString()}, you have complex reliefs, or they've manually overridden your code. The full PA amount is withheld pending review.`,
  },
  L: {
    code: "L",
    label: "Standard Personal Allowance",
    personalAllowance: UK_INCOME_TAX_BANDS.personalAllowance,
    rate: `${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}%/${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}%/${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}%`,
    description:
      `Standard 1257L code: £${UK_INCOME_TAX_BANDS.personalAllowance.toLocaleString()} tax-free. You pay ${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}% tax on the next £${UK_INCOME_TAX_BANDS.basicRate.threshold.toLocaleString()}, ${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}% up to £${UK_INCOME_TAX_BANDS.higherRate.threshold.toLocaleString()}, then ${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}% above that (2026-27 rates).`,
  },
};

// --- Parse a tax code string like "1257L" into base + suffix ------------------

function parseTaxCode(raw: string): { base: number; suffix: string; isEmergency: boolean } {
  const clean = raw.trim().toUpperCase();
  const suffixMatch = clean.match(/[LMNT]$/);
  if (suffixMatch) {
    return { base: (parseInt(clean.slice(0, -1), 10) || 0) * 10, suffix: suffixMatch[0], isEmergency: false };
  }
  if (/^D\d$/.test(clean)) {
    return { base: 0, suffix: clean, isEmergency: false };
  }
  if (clean === "BR" || clean === "NT" || clean === "OT") {
    return { base: 0, suffix: clean, isEmergency: false };
  }
  if (/^\d{3,4}$/.test(clean)) {
    return { base: parseInt(clean, 10) * 10, suffix: "", isEmergency: false };
  }
  return { base: 0, suffix: "", isEmergency: true };
}

// --- Monthly tax estimate ------------------------------------------------------

function estimateMonthlyTax(grossMonthly: number, personalAllowance: number): number {
  const taxable = Math.max(0, grossMonthly - personalAllowance / 12);
  const monthlyBasic = UK_INCOME_TAX_BANDS.basicRate.threshold / 12;
  const monthlyHigher = (UK_INCOME_TAX_BANDS.higherRate.threshold - UK_INCOME_TAX_BANDS.basicRate.threshold) / 12;
  const basicBand = Math.min(taxable, monthlyBasic);
  const higherBand = Math.max(0, Math.min(taxable - monthlyBasic, monthlyHigher));
  const additionalBand = Math.max(0, taxable - monthlyBasic - monthlyHigher);
  return basicBand * UK_INCOME_TAX_BANDS.basicRate.rate
    + higherBand * UK_INCOME_TAX_BANDS.higherRate.rate
    + additionalBand * UK_INCOME_TAX_BANDS.additionalRate.rate;
}

// --- Main component ------------------------------------------------------------

export function UkTaxCodeChecker() {
  const [taxCodeInput, setTaxCodeInput] = useState("1257L");
  const [grossAnnual, setGrossAnnual] = useState(35000);

  const parsed = parseTaxCode(taxCodeInput);
  const suffixUpper = parsed.suffix.toUpperCase();

  let personalAllowance = 0;
  let codeDef: TaxCodeDef | null = null;
  let isEmergency = parsed.isEmergency;

  if (parsed.suffix === "BR" || parsed.suffix === "D0" || parsed.suffix === "D1") {
    codeDef = SPECIAL_CODES[parsed.suffix];
    personalAllowance = codeDef!.personalAllowance;
  } else if (suffixUpper === "NT" || suffixUpper === "OT") {
    codeDef = SPECIAL_CODES[suffixUpper];
    personalAllowance = 0;
  } else if (suffixUpper === "M" || suffixUpper === "N") {
    codeDef = SPECIAL_CODES[suffixUpper];
    personalAllowance = codeDef!.personalAllowance;
  } else if (suffixUpper === "T") {
    codeDef = SPECIAL_CODES["T"];
    personalAllowance = 0;
  } else if (suffixUpper === "L") {
    codeDef = SPECIAL_CODES["L"];
    personalAllowance = parsed.base || UK_INCOME_TAX_BANDS.personalAllowance;
  } else if (parsed.base > 0) {
    personalAllowance = parsed.base;
    codeDef = null;
  } else {
    isEmergency = true;
  }

  const enginePA = getPersonalAllowance(grossAnnual);
  const usedPA = personalAllowance > 0 ? Math.min(personalAllowance, enginePA) : 0;
  const effectivePA = parsed.base > 0 ? parsed.base : usedPA;

  const taxableIncome = Math.max(0, grossAnnual - effectivePA);
  const annualTax = computeIncomeTax(taxableIncome, "england");
  const monthlyTax = annualTax / 12;
  const weeklyTax = annualTax / 52;

  const engineTax = computeIncomeTax(grossAnnual, "england");
  const paShortfall = Math.max(0, enginePA - effectivePA);
  const taxDifference = annualTax - engineTax;

  const resultsSummary = `Tax Code: ${taxCodeInput} | Gross Annual: £${grossAnnual.toLocaleString()} | Personal Allowance: ${formatGBP(effectivePA)} | Annual Tax: ${formatGBP(Math.round(annualTax))}`;

  const leftContent: ReactNode = (
    <>
      <InputField
        label="Your tax code"
        value={taxCodeInput}
        onChange={(v) => setTaxCodeInput(v.toUpperCase())}
        placeholder='e.g. 1257L, BR, D0, 0T, NT, M'
        helper="Found on your PAYE notice or payslip (P45, PAYE coding notice)"
        maxLength={6}
      />

      <InputField
        label="Gross annual salary"
        prefix="£"
        value={grossAnnual > 0 ? grossAnnual.toString() : ""}
        onChange={(v) => {
          const raw = v.replace(/[^0-9]/g, "");
          setGrossAnnual(Number(raw) || 0);
        }}
        max={10000000}
      />

      {codeDef && (
        <div className="bg-[var(--color-info)]/10 border border-[var(--color-info)]/30 rounded-card p-5">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono font-bold text-lg text-[var(--color-info)] bg-[var(--color-info)]/20 px-2 py-1 rounded">
              {codeDef.code}
            </span>
            <span className="text-sm font-semibold text-[var(--color-info)]">{codeDef.label}</span>
          </div>
          <p className="text-xs text-[var(--color-info)] leading-relaxed">{codeDef.description}</p>
        </div>
      )}

      {isEmergency && (
        <div className="bg-[var(--color-error)]/10 border border-[var(--color-error)]/30 rounded-card p-4">
          <p className="text-xs text-[var(--color-error)] leading-relaxed">
            <strong>Emergency / Non-cumulative code:</strong> This code does not use the standard personal allowance structure. Tax is deducted without full cumulative accounting — may result in over or underpayment. Check with HMRC if you see this code.
          </p>
        </div>
      )}

      {parsed.suffix === "" && parsed.base > 0 && (
        <div className="bg-[var(--color-info)]/10 border border-[var(--color-info)]/30 rounded-card p-4">
          <p className="text-xs text-[var(--color-info)] leading-relaxed">
            <strong>Standard numeric code ({parsed.base}):</strong> Your tax-free allowance is £{parsed.base.toLocaleString()} per year ({(parsed.base / 12).toFixed(0)}/month). Remaining income is taxed at 20%, 40%, and 45%.
          </p>
        </div>
      )}
    </>
  );

  const rightContent: ReactNode = (
    <>
      <ResultCard
        label="Personal Allowance"
        value={formatGBP(effectivePA)}
        sublabel={
          effectivePA === UK_INCOME_TAX_BANDS.personalAllowance
            ? "Full standard PA"
            : effectivePA === 0
            ? "No allowance at this code"
            : `${(effectivePA / UK_INCOME_TAX_BANDS.personalAllowance * 100).toFixed(0)}% of standard PA`
        }
        variant="primary"
      />

      {effectivePA < UK_INCOME_TAX_BANDS.personalAllowance && grossAnnual <= UK_INCOME_TAX_BANDS.paTaperThreshold && (
        <div className="rounded-card border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 p-4">
          <p className="text-xs text-[var(--color-warning)] leading-relaxed">
            <strong>PA shortfall:</strong> Your code uses £{formatGBP(effectivePA)} PA but you could be entitled to £{formatGBP(UK_INCOME_TAX_BANDS.personalAllowance)}. Check HMRC if this doesn&apos;t match your circumstances.
          </p>
        </div>
      )}

      {grossAnnual > UK_INCOME_TAX_BANDS.paTaperThreshold && (
        <div className="rounded-card border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 p-4">
          <p className="text-xs text-[var(--color-warning)] leading-relaxed">
            <strong>PA taper applies:</strong> Income over {formatGBP(UK_INCOME_TAX_BANDS.paTaperThreshold)} reduces your personal allowance by £1 for every £2 over. Your engine-calculated PA is {formatGBP(enginePA)}, not the full {formatGBP(UK_INCOME_TAX_BANDS.personalAllowance)}.
          </p>
        </div>
      )}

      <ResultCard
        label="Annual Tax at This Code"
        value={formatGBP(Math.round(annualTax))}
        sublabel={`${(annualTax / Math.max(1, grossAnnual) * 100).toFixed(1)}% effective rate on £${(grossAnnual / 1000).toFixed(0)}k`}
        variant="neutral"
      />

      {(() => { const bands = computeTaxBands(grossAnnual, "england"); return bands.length > 0 ? (
        <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-4">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">Tax Band Breakdown</p>
          <TaxBandsChart
            bands={bands}
            taxableIncome={taxableIncome}
            personalAllowance={effectivePA}
            country="england"
          />
        </div>
      ) : null; })()}

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/30 hover:shadow-md transition-all">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)]/10 flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Timing Breakdown</p>
        </div>
        <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
          <span className="text-sm text-[var(--color-text-secondary)]">Monthly tax</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatGBP(Math.round(monthlyTax))}
          </span>
        </div>
        <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
          <span className="text-sm text-[var(--color-text-secondary)]">Weekly tax</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatGBP2(Math.round(weeklyTax * 100) / 100)}
          </span>
        </div>
      </div>

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/30 hover:shadow-md transition-all">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)]/10 flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
              <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Tax-Free Allowance Detail</p>
        </div>
        <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
          <span className="text-sm text-[var(--color-text-secondary)]">Your PA at this code</span>
          <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">{formatGBP(effectivePA)}</span>
        </div>
        <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
          <span className="text-sm text-[var(--color-text-secondary)]">PA taper reduction</span>
          <span className="text-sm font-semibold text-[var(--color-error)] tabular-nums">
            {grossAnnual > UK_INCOME_TAX_BANDS.paTaperThreshold ? `-${formatGBP(enginePA < effectivePA ? 0 : Math.max(0, effectivePA - enginePA))}` : "—"}
          </span>
        </div>
        <div className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
          <span className="text-sm text-[var(--color-text-secondary)]">Taxable income</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(taxableIncome)}</span>
        </div>
      </div>
    </>
  );

  const headerContent = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-warning)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-warning)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">PAYE</p>
            <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Tax Code Checker</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Understand what your UK tax code means and how it affects your pay</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <CalculatorActions
        calculatorName="UK Tax Code Checker"
        resultsSummary={resultsSummary}
      />

      <CalculatorShell
        header={headerContent}
        left={leftContent}
        right={rightContent}
      />

      {/* -- Plain English Explanation (full width, below grid) -- */}
      <div className="border-t border-[var(--color-primary)]/10 pt-8">
        <h3 className="font-serif text-xl text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--color-text-primary)] flex-shrink-0">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 8v4M12 16h.01"/>
          </svg>
          What this tax code means for you
        </h3>
        <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-6 flex flex-col gap-4 hover:bg-[var(--color-primary)]/5 transition-colors">
          {(() => {
            const lines: string[] = [];
            if (suffixUpper === "L" && parsed.base === 0) {
              lines.push(`Your tax code 1257L is the standard code for most UK employees. It means the first £${UK_INCOME_TAX_BANDS.personalAllowance.toLocaleString()} of your earnings this year are completely tax-free — that's your Personal Allowance.`);
              lines.push(`Every pay packet, your employer deducts tax only on earnings above that threshold. If you earn £35,000, only £22,430 is actually taxed.`);
              lines.push(`The "L" suffix simply confirms you're on the standard allowance — no special adjustments apply.`);
            } else if (codeDef) {
              lines.push(codeDef.description);
              if (suffixUpper === "BR" || suffixUpper === "D0" || suffixUpper === "D1") {
                lines.push(`This code tells your employer to take tax at a flat rate on all your income — without giving you any tax-free Personal Allowance. This usually happens because you're already using your full allowance with another job or pension.`);
              } else if (suffixUpper === "M" || suffixUpper === "N") {
                lines.push(`This code relates to the Marriage Allowance — a way couples can share their personal allowance to reduce the household tax bill.`);
              } else if (suffixUpper === "T") {
                lines.push(`This code means HMRC is actively reviewing your tax affairs. Your full Personal Allowance is being held back until the review is complete. You may owe more or less tax than expected — check your HMRC online account for updates.`);
              } else if (suffixUpper === "NT") {
                lines.push(`No tax should be taken from this income. This is usually temporary — for example, if you're receiving a company benefit that's already been taxed elsewhere, or if HMRC has instructed your employer to stop deducting tax.`);
              } else if (suffixUpper === "OT") {
                lines.push(`Your Personal Allowance has been fully used up by other income sources this year. Every pound you earn from this job is taxed at your marginal rate.`);
              }
            } else if (parsed.base > 0) {
              lines.push(`Your tax code gives you a tax-free Personal Allowance of £${parsed.base.toLocaleString()} per year — that's £${(parsed.base / 12).toFixed(0)} per month before any tax is taken.`);
              lines.push(`Your employer works out how much tax to deduct each pay period by spreading this allowance across the year. If you started mid-year, the allowance may be scaled pro-rata.`);
              lines.push(`Once your earnings exceed your allowance, income is taxed at 20% (basic rate), then 40% (higher rate), then 45% (additional rate) depending on your total income.`);
            } else if (isEmergency) {
              lines.push(`Emergency tax codes are temporary and applied when HMRC doesn't have enough information about your income. Your employer deducts tax as if you've used up your entire Personal Allowance — meaning you may pay more tax now and may get a refund later.`);
              lines.push(`Contact HMRC or check your PAYE tax account to get your correct tax code updated.`);
            }
            return lines.map((line, i) => (
              <p key={i} className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {i === 0 ? <strong className="text-[var(--color-text-primary)]">In plain English: </strong> : <span className="ml-[7.8rem]">→ </span>}{line}
              </p>
            ));
          })()}
        </div>
      </div>

      {/* -- Code reference table -- */}
      <div className="border-t border-[var(--color-primary)]/10 pt-8">
        <h3 className="font-serif text-xl text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--color-text-primary)] flex-shrink-0">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
          UK Tax Code Reference
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-primary)]/20">
                <th className="text-left py-2 pr-4 font-medium text-[var(--color-text-secondary)]">Code</th>
                <th className="text-left py-2 pr-4 font-medium text-[var(--color-text-secondary)]">Meaning</th>
                <th className="text-left py-2 pr-4 font-medium text-[var(--color-text-secondary)]">PA</th>
                <th className="text-left py-2 font-medium text-[var(--color-text-secondary)]">Tax Rate</th>
              </tr>
            </thead>
            <tbody>
              {[
                { code: "1257L", meaning: "Standard — full personal allowance", pa: `£${UK_INCOME_TAX_BANDS.personalAllowance.toLocaleString()}`, rate: `${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}/${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}/${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}%` },
                { code: "BR", meaning: "Basic Rate — all income at 20%", pa: "£0", rate: `${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}%` },
                { code: "D0", meaning: "Higher Rate — all income at 40%", pa: "£0", rate: `${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}%` },
                { code: "D1", meaning: "Additional Rate — all income at 45%", pa: "£0", rate: `${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}%` },
                { code: "0T", meaning: "No tax-free allowance used", pa: "£0", rate: `${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}/${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}/${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}%` },
                { code: "NT", meaning: "No tax deducted at all", pa: "£0", rate: "0%" },
                { code: "T", meaning: "Allowance under HMRC review", pa: "£0 (withheld)", rate: "tbc" },
                { code: "M", meaning: `Marriage Allowance received (+£${MARRIAGE_ALLOWANCE.transferAmount.toLocaleString()})`, pa: `£${(UK_INCOME_TAX_BANDS.personalAllowance + MARRIAGE_ALLOWANCE.transferAmount).toLocaleString()}`, rate: `${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}/${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}/${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}%` },
                { code: "N", meaning: `Marriage Allowance transferred (-£${MARRIAGE_ALLOWANCE.transferAmount.toLocaleString()})`, pa: `£${(UK_INCOME_TAX_BANDS.personalAllowance - MARRIAGE_ALLOWANCE.transferAmount).toLocaleString()}`, rate: `${(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}/${(UK_INCOME_TAX_BANDS.higherRate.rate * 100).toFixed(0)}/${(UK_INCOME_TAX_BANDS.additionalRate.rate * 100).toFixed(0)}%` },
                { code: "K####", meaning: "Emergency code — income exceeds allowance", pa: "0", rate: "varies" },
              ].map((row) => (
                <tr key={row.code} className="border-b border-[var(--color-primary)]/10 hover:bg-[var(--color-primary)]/5 transition-colors">
                  <td className="py-2.5 pr-4 font-mono font-medium text-[var(--color-text-primary)]">{row.code}</td>
                  <td className="py-2.5 pr-4 text-[var(--color-text-secondary)]">{row.meaning}</td>
                  <td className="py-2.5 pr-4 text-[var(--color-text-secondary)]">{row.pa}</td>
                  <td className="py-2.5 text-[var(--color-text-secondary)]">{row.rate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] mt-3">
          Numeric prefix × 10 = annual personal allowance (£1257L → £${UK_INCOME_TAX_BANDS.personalAllowance.toLocaleString()} PA).
          Suffix indicates special circumstances. Use the code on your PAYE notice.
        </p>
      </div>
    </>
  );
}
