// src/components/calculators/UkTaxCodeChecker.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeIncomeTax, getPersonalAllowance } from "@/lib/uk-tax-engine";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TaxCodeDef {
  code: string;
  label: string;
  personalAllowance: number;
  rate: string;
  description: string;
}

// ─── Code definitions ─────────────────────────────────────────────────────────

const SPECIAL_CODES: Record<string, TaxCodeDef> = {
  BR: {
    code: "BR",
    label: "Basic Rate",
    personalAllowance: 0,
    rate: "20%",
    description:
      "All your income is taxed at the basic rate (20%). No personal allowance is being used — likely because you're already using your full allowance with another job or pension.",
  },
  D0: {
    code: "D0",
    label: "Higher Rate",
    personalAllowance: 0,
    rate: "40%",
    description:
      "All your income is taxed at the higher rate (40%). No personal allowance is applied — you have another job or source using up your full allowance.",
  },
  D1: {
    code: "D1",
    label: "Additional Rate",
    personalAllowance: 0,
    rate: "45%",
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
    personalAllowance: 12570,
    rate: "20%",
    description:
      "You received 10% of your partner's unused personal allowance (£1,260). Your total PA is £13,830 instead of £12,570. You pay 20% tax on income above that.",
  },
  N: {
    code: "N",
    label: "Marriage Allowance Transferred",
    personalAllowance: 11430,
    rate: "20%",
    description:
      "You transferred 10% of your unused personal allowance to your spouse/civil partner. Your PA is reduced by £1,260 to £11,430. They get a tax credit.",
  },
  T: {
    code: "T",
    label: "Review Code",
    personalAllowance: 0,
    rate: "tbc",
    description:
      "HMRC is reviewing your allowance — usually because your income is over £100,000, you have complex reliefs, or they've manually overridden your code. The full PA amount is withheld pending review.",
  },
  L: {
    code: "L",
    label: "Standard Personal Allowance",
    personalAllowance: 12570,
    rate: "20%/40%/45%",
    description:
      "Standard 1257L code: £12,570 tax-free. You pay 20% tax on the next £37,700, 40% up to £125,140, then 45% above that.",
  },
};

const STANDARD_PA = 12570;

// ─── Parse a tax code string like "1257L" into base + suffix ──────────────────

function parseTaxCode(raw: string): { base: number; suffix: string; isEmergency: boolean } {
  const clean = raw.trim().toUpperCase();
  const suffixMatch = clean.match(/[LMNT]$/);
  if (suffixMatch) {
    return { base: parseInt(clean.slice(0, -1), 10) || 0, suffix: suffixMatch[0], isEmergency: false };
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
  // Emergency code (K, W1, M1, X etc.)
  return { base: 0, suffix: "", isEmergency: true };
}

// ─── Monthly tax estimate ──────────────────────────────────────────────────────

function estimateMonthlyTax(grossMonthly: number, personalAllowance: number): number {
  const taxable = Math.max(0, grossMonthly - personalAllowance / 12);
  // Apply basic rate for estimate
  const basicBand = Math.min(taxable, 37700 / 12);
  const higherBand = Math.max(0, taxable - basicBand);
  return basicBand * 0.2 + higherBand * 0.4;
}

// ─── Main component ────────────────────────────────────────────────────────────

export function UkTaxCodeChecker() {
  const [taxCodeInput, setTaxCodeInput] = useState("1257L");
  const [grossAnnual, setGrossAnnual] = useState(35000);

  const parsed = parseTaxCode(taxCodeInput);
  const suffixUpper = parsed.suffix.toUpperCase();

  // Determine personal allowance from code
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
    personalAllowance = 0; // T code withholds full PA pending review
  } else if (suffixUpper === "L") {
    codeDef = SPECIAL_CODES["L"];
    personalAllowance = parsed.base || STANDARD_PA;
  } else if (parsed.base > 0) {
    personalAllowance = parsed.base;
    codeDef = null;
  } else {
    isEmergency = true;
  }

  // UK tax engine PA taper logic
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

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* ── Input ── */}
        <div className="flex flex-col gap-6">
          <InputField
            label="Your tax code"
            value={taxCodeInput}
            onChange={(v) => setTaxCodeInput(v.toUpperCase())}
            placeholder='e.g. 1257L, BR, D0, 0T, NT, M'
            helper="Found on your PAYE notice or payslip (P45, PAYE coding notice)"
          />

          <InputField
            label="Gross annual salary"
            prefix="£"
            value={grossAnnual > 0 ? grossAnnual.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
          />

          {/* Code explanation card */}
          {codeDef && (
            <div className="bg-blue-50 border border-blue-300 rounded-card p-5">
              <div className="flex items-center gap-2 mb-2">
                <span className="font-mono font-bold text-lg text-blue-800 bg-blue-100 px-2 py-1 rounded">
                  {codeDef.code}
                </span>
                <span className="text-sm font-semibold text-blue-800">{codeDef.label}</span>
              </div>
              <p className="text-xs text-blue-800 leading-relaxed">{codeDef.description}</p>
            </div>
          )}

          {isEmergency && (
            <div className="bg-red-50 border border-red-300 rounded-card p-4">
              <p className="text-xs text-red-800 leading-relaxed">
                <strong>Emergency / Non-cumulative code:</strong> This code does not use the standard personal allowance structure. Tax is deducted without full cumulative accounting — may result in over or underpayment. Check with HMRC if you see this code.
              </p>
            </div>
          )}

          {parsed.suffix === "" && parsed.base > 0 && (
            <div className="bg-blue-50 border border-blue-300 rounded-card p-4">
              <p className="text-xs text-blue-800 leading-relaxed">
                <strong>Standard numeric code ({parsed.base}):</strong> Your tax-free allowance is £{parsed.base.toLocaleString()} per year ({(parsed.base / 12).toFixed(0)}/month). Remaining income is taxed at 20%, 40%, and 45%.
              </p>
            </div>
          )}
        </div>

        {/* ── Results ── */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Personal Allowance"
            value={formatGBP(effectivePA)}
            sublabel={
              effectivePA === STANDARD_PA
                ? "Full standard PA"
                : effectivePA === 0
                ? "No allowance at this code"
                : `${(effectivePA / STANDARD_PA * 100).toFixed(0)}% of standard PA`
            }
            variant="primary"
          />

          {effectivePA < STANDARD_PA && grossAnnual <= 100000 && (
            <div className="rounded-card border border-amber-300 bg-amber-50 p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>PA shortfall:</strong> Your code uses £{formatGBP(effectivePA)} PA but you could be entitled to £{formatGBP(STANDARD_PA)}. Check HMRC if this doesn&apos;t match your circumstances.
              </p>
            </div>
          )}

          {grossAnnual > 100000 && (
            <div className="rounded-card border border-amber-300 bg-amber-50 p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>PA taper applies:</strong> Income over £100,000 reduces your personal allowance by £1 for every £2 over. Your engine-calculated PA is {formatGBP(enginePA)}, not the full {formatGBP(STANDARD_PA)}.
              </p>
            </div>
          )}

          <ResultCard
            label="Annual Tax at This Code"
            value={formatGBP(Math.round(annualTax))}
            sublabel={`${(annualTax / Math.max(1, grossAnnual) * 100).toFixed(1)}% effective rate on £${(grossAnnual / 1000).toFixed(0)}k`}
            variant="neutral"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Timing Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly tax</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(monthlyTax))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Weekly tax</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(Math.round(weeklyTax * 100) / 100)}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Tax-Free Allowance Detail</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Your PA at this code</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">{formatGBP(effectivePA)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">PA taper reduction</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                {grossAnnual > 100000 ? `-${formatGBP(enginePA < effectivePA ? 0 : Math.max(0, effectivePA - enginePA))}` : "—"}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Taxable income</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(taxableIncome)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Code reference table ── */}
      <div className="border-t border-primary/10 pt-8">
        <h3 className="font-serif text-xl text-primary mb-4">UK Tax Code Reference</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-primary/20">
                <th className="text-left py-2 pr-4 font-medium text-secondary">Code</th>
                <th className="text-left py-2 pr-4 font-medium text-secondary">Meaning</th>
                <th className="text-left py-2 pr-4 font-medium text-secondary">PA</th>
                <th className="text-left py-2 font-medium text-secondary">Tax Rate</th>
              </tr>
            </thead>
            <tbody>
              {[
                { code: "1257L", meaning: "Standard — full personal allowance", pa: "£12,570", rate: "20/40/45%" },
                { code: "BR", meaning: "Basic Rate — all income at 20%", pa: "£0", rate: "20%" },
                { code: "D0", meaning: "Higher Rate — all income at 40%", pa: "£0", rate: "40%" },
                { code: "D1", meaning: "Additional Rate — all income at 45%", pa: "£0", rate: "45%" },
                { code: "0T", meaning: "No tax-free allowance used", pa: "£0", rate: "20/40/45%" },
                { code: "NT", meaning: "No tax deducted at all", pa: "£0", rate: "0%" },
                { code: "T", meaning: "Allowance under HMRC review", pa: "£0 (withheld)", rate: "tbc" },
                { code: "M", meaning: "Marriage Allowance received (+£1,260)", pa: "£13,830", rate: "20/40/45%" },
                { code: "N", meaning: "Marriage Allowance transferred (-£1,260)", pa: "£11,310", rate: "20/40/45%" },
                { code: "K####", meaning: "Emergency code — income exceeds allowance", pa: "0", rate: "varies" },
              ].map((row) => (
                <tr key={row.code} className="border-b border-primary/10">
                  <td className="py-2.5 pr-4 font-mono font-medium text-primary">{row.code}</td>
                  <td className="py-2.5 pr-4 text-secondary">{row.meaning}</td>
                  <td className="py-2.5 pr-4 text-secondary">{row.pa}</td>
                  <td className="py-2.5 text-secondary">{row.rate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-secondary mt-3">
          Numeric prefix × 10 = annual personal allowance (£1257L → £12,570 PA).
          Suffix indicates special circumstances. Use the code on your PAYE notice.
        </p>
      </div>
    </div>
  );
}