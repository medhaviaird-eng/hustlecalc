"use client";

import { useState, useEffect, useRef } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { CalculatorShell } from "@/components/CalculatorShell";
import { formatGBP } from "@/lib/uk-tax-engine";
import { WORKING_TAX_CREDIT, CHILD_TAX_CREDIT } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

const CHILDREN_OPTIONS = [
  { value: "0", label: "No children" },
  { value: "1", label: "1 child" },
  { value: "2", label: "2 children" },
  { value: "3", label: "3 children" },
  { value: "4", label: "4+ children" },
];

const CHILDCARE_OPTIONS = [
  { value: "none", label: "No childcare costs" },
  { value: "low", label: "£500/month (£6,000/year)" },
  { value: "medium", label: "£1,000/month (£12,000/year)" },
  { value: "high", label: "£1,500/month (£18,000/year)" },
];

const INITIAL = {
  isLoneParent: false,
  isDisabled: false,
  isSeverelyDisabled: false,
  numberOfChildren: "0" as string,
  annualIncome: 25000,
  childcareCosts: "none" as typeof CHILDCARE_OPTIONS[number]["value"],
  hoursPerWeek: 35,
};

const CHILDCARE_AMOUNTS: Record<string, number> = {
  none: 0,
  low: 6000,
  medium: 12000,
  high: 18000,
};

export function UkTaxCreditChecker() {
  const [inputs, setInputs] = useState(INITIAL);

  // API result state
  const [apiResult, setApiResult] = useState<{
    wtcEntitlement: number; wtcAfterIncome: number;
    ctcEntitlement: number; ctcAfterIncome: number;
    totalTaxCredits: number; isAboveThreshold: boolean;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const update = <K extends keyof typeof INITIAL>(
    key: K,
    value: (typeof INITIAL)[K]
  ) => setInputs((prev) => ({ ...prev, [key]: value }));

  const numChildren = parseInt(inputs.numberOfChildren) || 0;
  const childcareAmount = CHILDCARE_AMOUNTS[inputs.childcareCosts] || 0;

  // API call for server-side computation and rate limiting
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/tax-credits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...inputs, childcareCosts: inputs.childcareCosts }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (!controller.signal.aborted) setApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [JSON.stringify(inputs)]);

  // Working Tax Credit calculation
  let wtcEntitlement = WORKING_TAX_CREDIT.basicElement;

  // Hours element (30+ hours)
  if (inputs.hoursPerWeek >= 30) {
    wtcEntitlement += WORKING_TAX_CREDIT.hoursElement;
  }

  // Lone parent element
  if (inputs.isLoneParent) {
    wtcEntitlement += WORKING_TAX_CREDIT.loneParentElement;
  }

  // Disability elements
  if (inputs.isDisabled) {
    wtcEntitlement += WORKING_TAX_CREDIT.disabilityElement;
  }
  if (inputs.isSeverelyDisabled) {
    wtcEntitlement += WORKING_TAX_CREDIT.severeDisabilityElement;
  }

  // Childcare element (70% of eligible costs, only if working 30+ hours)
  let childcareElement = 0;
  if (inputs.hoursPerWeek >= 30 && childcareAmount > 0) {
    childcareElement = childcareAmount * WORKING_TAX_CREDIT.childCareElement;
    wtcEntitlement += childcareElement;
  }

  // Income taper - two-zone system
  // Zone 1: 41% taper above firstThreshold
  // Zone 2: 100% taper above secondThreshold (all credits lost)
  let wtcAfterIncome = wtcEntitlement;
  if (inputs.annualIncome > WORKING_TAX_CREDIT.secondThreshold) {
    wtcAfterIncome = 0; // 100% taper zone
  } else if (inputs.annualIncome > WORKING_TAX_CREDIT.firstThreshold) {
    const excessIncome = inputs.annualIncome - WORKING_TAX_CREDIT.firstThreshold;
    const taperReduction = excessIncome * WORKING_TAX_CREDIT.incomeTaperRate;
    wtcAfterIncome = Math.max(0, wtcEntitlement - taperReduction);
  }

  // Child Tax Credit calculation
  let ctcEntitlement = 0;
  if (numChildren > 0) {
    // Family element (only for first child)
    ctcEntitlement += CHILD_TAX_CREDIT.familyElement;

    // Child elements
    ctcEntitlement += numChildren * CHILD_TAX_CREDIT.childElement;

    // Disability additions
    if (inputs.isDisabled) {
      ctcEntitlement += CHILD_TAX_CREDIT.disabledChildElement;
    }
    if (inputs.isSeverelyDisabled) {
      ctcEntitlement += CHILD_TAX_CREDIT.severelyDisabledChildElement;
    }
  }

  // CTC income taper
  let ctcAfterIncome = ctcEntitlement;
  if (numChildren > 0 && inputs.annualIncome > CHILD_TAX_CREDIT.incomeThreshold) {
    const excessIncome = inputs.annualIncome - CHILD_TAX_CREDIT.incomeThreshold;
    const taperReduction = excessIncome * CHILD_TAX_CREDIT.incomeTaperRate;
    ctcAfterIncome = Math.max(0, ctcEntitlement - taperReduction);
  }

  const totalTaxCredits = wtcAfterIncome + ctcAfterIncome;

  // Combined income threshold check
  const isAboveThreshold = inputs.annualIncome > WORKING_TAX_CREDIT.secondThreshold;

  // Use API result when available, fall back to client computation
  const displayWtcAfterIncome = apiResult?.wtcAfterIncome ?? wtcAfterIncome;
  const displayCtcAfterIncome = apiResult?.ctcAfterIncome ?? ctcAfterIncome;
  const displayTotalTaxCredits = apiResult?.totalTaxCredits ?? totalTaxCredits;

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Benefits</p>
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-2xl text-[var(--color-text-primary)]">Tax Credit Checker</h2>
            {isLoading && (
              <span className="text-[10px] text-[var(--color-warning)] bg-[var(--color-warning)]/10 px-1.5 py-0.5 rounded border border-[var(--color-warning)]/20 font-medium">
                syncing
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Estimate your Working Tax Credit and Child Tax Credit entitlement</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <>
      <InputField
        label="Annual household income"
        prefix="£"
        value={inputs.annualIncome > 0 ? inputs.annualIncome.toString() : ""}
        onChange={(v) => {
          const raw = v.replace(/[^0-9]/g, "");
          const num = Number(raw) || 0;
          update("annualIncome", Math.min(Math.max(0, num), 10000000));
        }}
        helper="Total annual income before tax"
      />

      <SelectField
        label="Number of children"
        value={inputs.numberOfChildren}
        onChange={(e) => update("numberOfChildren", e.target.value)}
        options={CHILDREN_OPTIONS}
      />

      <SelectField
        label="Monthly childcare costs"
        value={inputs.childcareCosts}
        onChange={(e) => update("childcareCosts", e.target.value as typeof inputs.childcareCosts)}
        options={CHILDCARE_OPTIONS}
      />

      <SliderInput
        label="Hours worked per week"
        value={inputs.hoursPerWeek}
        onChange={(v) => update("hoursPerWeek", Math.min(Math.max(0, v), 60))}
        min={0}
        max={60}
        step={1}
        formatValue={(v) => `${v} hrs`}
        helper="Must work 30+ hours for Working Tax Credit"
      />

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
          <span className="text-sm font-medium text-[var(--color-text-primary)]">Lone parent</span>
          <button type="button"
            onClick={() => update("isLoneParent", !inputs.isLoneParent)}
            className={`w-12 h-6 rounded-full transition-colors ${inputs.isLoneParent ? "bg-[var(--color-primary)]" : "bg-[var(--color-primary)]/20"}`}
          >
            <div className={`w-5 h-5 rounded-full bg-white transition-transform ${inputs.isLoneParent ? "translate-x-6" : "translate-x-0.5"}`} />
          </button>
        </div>

        <div className="flex items-center justify-between group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
          <span className="text-sm font-medium text-[var(--color-text-primary)]">Disabled worker</span>
          <button type="button"
            onClick={() => update("isDisabled", !inputs.isDisabled)}
            className={`w-12 h-6 rounded-full transition-colors ${inputs.isDisabled ? "bg-[var(--color-primary)]" : "bg-[var(--color-primary)]/20"}`}
          >
            <div className={`w-5 h-5 rounded-full bg-white transition-transform ${inputs.isDisabled ? "translate-x-6" : "translate-x-0.5"}`} />
          </button>
        </div>

        <div className="flex items-center justify-between group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
          <span className="text-sm font-medium text-[var(--color-text-primary)]">Severely disabled</span>
          <button type="button"
            onClick={() => update("isSeverelyDisabled", !inputs.isSeverelyDisabled)}
            className={`w-12 h-6 rounded-full transition-colors ${inputs.isSeverelyDisabled ? "bg-[var(--color-primary)]" : "bg-[var(--color-primary)]/20"}`}
          >
            <div className={`w-5 h-5 rounded-full bg-white transition-transform ${inputs.isSeverelyDisabled ? "translate-x-6" : "translate-x-0.5"}`} />
          </button>
        </div>
      </div>

      <div className="bg-gradient-to-r from-[var(--color-warning)]/10 to-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-xl p-5 hover:shadow-lg hover:shadow-[var(--color-warning)]/10 transition-all duration-300">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-[var(--color-warning)] mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-[var(--color-warning)] mb-1">Estimate Only</p>
            <p className="text-xs text-[var(--color-warning)] leading-relaxed">
              Tax credit amounts shown are estimates based on 2026-27 rates. Use the official <a href="https://www.gov.uk/tax-credits-calculator" target="_blank" rel="noopener noreferrer" className="underline font-medium hover:text-[var(--color-warning)]">HMRC tax credits calculator</a> for precise figures.
            </p>
          </div>
        </div>
      </div>
    </>
  );

  const right = (
    <>
      <div className="rounded-xl bg-gradient-to-br from-[var(--color-amber)]/10 via-[var(--color-primary)]/5 to-[var(--color-rose)]/10 border border-[var(--color-primary)]/20 p-5 hover:shadow-lg hover:shadow-[var(--color-primary)]/10 hover:border-[var(--color-primary)]/30 transition-all duration-300 hover:scale-[1.01]">
        <ResultCard
          label="Estimated Tax Credits"
          value={displayTotalTaxCredits > 0 ? formatGBP(Math.round(displayTotalTaxCredits)) : "£0"}
          sublabel={`${formatGBP(Math.round(displayTotalTaxCredits / 12))}/month`}
          variant={displayTotalTaxCredits > 0 ? "primary" : "neutral"}
        />
      </div>

      {displayTotalTaxCredits > 0 && (
        <div className="rounded-xl border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-4 hover:shadow-md hover:border-[var(--color-primary)]/30 transition-all duration-300">
          <ResultCard
            label="Tax Credits Breakdown"
            value={`${formatGBP(Math.round(displayWtcAfterIncome))} + ${formatGBP(Math.round(displayCtcAfterIncome))}`}
            sublabel="WTC + CTC (after income taper)"
            variant="neutral"
          />
        </div>
      )}

      {isAboveThreshold && (
        <div className="rounded-xl border border-[var(--color-error)]/50 bg-gradient-to-br from-[var(--color-error)]/10 to-[var(--color-error)]/5 p-5 hover:shadow-lg hover:shadow-[var(--color-error)]/10 transition-all duration-300">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[var(--color-error)]/20 flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-[var(--color-error)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--color-error)]">Income Above Threshold</p>
              <p className="text-xs text-[var(--color-error)] mt-1 leading-relaxed">
                At {formatGBP(inputs.annualIncome)}/year, your income exceeds the 100% taper threshold ({formatGBP(WORKING_TAX_CREDIT.secondThreshold)}). You may not qualify for tax credits.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:shadow-[var(--color-primary)]/10 hover:border-[var(--color-primary)]/30 transition-all duration-300">
        <div className="flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
            Working Tax Credit Elements
          </p>
        </div>
        <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
          <span className="text-sm text-[var(--color-text-secondary)]">Basic element</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
            {formatGBP(WORKING_TAX_CREDIT.basicElement)}
          </span>
        </div>
        {inputs.hoursPerWeek >= 30 && (
          <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
            <span className="text-sm text-[var(--color-text-secondary)]">30+ hours element</span>
            <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">
              +{formatGBP(WORKING_TAX_CREDIT.hoursElement)}
            </span>
          </div>
        )}
        {inputs.isLoneParent && (
          <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
            <span className="text-sm text-[var(--color-text-secondary)]">Lone parent element</span>
            <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">
              +{formatGBP(WORKING_TAX_CREDIT.loneParentElement)}
            </span>
          </div>
        )}
        {inputs.isDisabled && (
          <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
            <span className="text-sm text-[var(--color-text-secondary)]">Disability element</span>
            <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">
              +{formatGBP(WORKING_TAX_CREDIT.disabilityElement)}
            </span>
          </div>
        )}
        {inputs.isSeverelyDisabled && (
          <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
            <span className="text-sm text-[var(--color-text-secondary)]">Severe disability</span>
            <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">
              +{formatGBP(WORKING_TAX_CREDIT.severeDisabilityElement)}
            </span>
          </div>
        )}
        {childcareElement > 0 && (
          <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
            <span className="text-sm text-[var(--color-text-secondary)]">Childcare element (70%)</span>
            <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">
              +{formatGBP(Math.round(childcareElement))}
            </span>
          </div>
        )}
        <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">WTC Total (before taper)</span>
          <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
            {formatGBP(wtcEntitlement)}
          </span>
        </div>
      </div>

      {numChildren > 0 && (
        <div className="rounded-xl border border-[var(--color-rose)]/30 bg-gradient-to-br from-[var(--color-rose-50)]/50 to-[var(--color-rose-50)]/20 p-5 flex flex-col gap-3 hover:shadow-lg hover:shadow-[var(--color-rose)]/10 hover:border-[var(--color-rose)]/60 transition-all duration-300">
          <div className="flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-rose)]">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
            <p className="text-xs uppercase tracking-wider text-[var(--color-rose)] font-medium">
              Child Tax Credit Elements
            </p>
          </div>
          <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
            <span className="text-sm text-[var(--color-text-secondary)]">Family element</span>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
              {formatGBP(CHILD_TAX_CREDIT.familyElement)}
            </span>
          </div>
          <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
            <span className="text-sm text-[var(--color-text-secondary)]">Children ({numChildren})</span>
            <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">
              +{formatGBP(numChildren * CHILD_TAX_CREDIT.childElement)}
            </span>
          </div>
          <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
            <span className="text-sm font-semibold text-[var(--color-text-primary)]">CTC Total</span>
            <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
              {formatGBP(ctcEntitlement)}
            </span>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-2 hover:shadow-lg hover:shadow-[var(--color-primary)]/10 hover:border-[var(--color-primary)]/30 transition-all duration-300">
        <div className="flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
            <line x1="12" y1="1" x2="12" y2="23"/>
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
            Income Thresholds
          </p>
        </div>
        <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
          <span className="text-xs text-[var(--color-text-secondary)]">Taper starts (41%)</span>
          <span className="text-xs font-semibold text-[var(--color-text-primary)]">{formatGBP(WORKING_TAX_CREDIT.firstThreshold)}</span>
        </div>
        <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
          <span className="text-xs text-[var(--color-text-secondary)]">100% taper threshold</span>
          <span className="text-xs font-semibold text-[var(--color-text-primary)]">{formatGBP(WORKING_TAX_CREDIT.secondThreshold)}</span>
        </div>
      </div>
    </>
  );

  const resultsSummary = `Income: ${formatGBP(inputs.annualIncome)} | Children: ${inputs.numberOfChildren} | Hours: ${inputs.hoursPerWeek}/week | Tax credits: ${totalTaxCredits > 0 ? formatGBP(Math.round(totalTaxCredits)) : "£0"}`;

  return (
    <>
      <CalculatorActions calculatorName="Tax Credit Checker" resultsSummary={resultsSummary} />
      <CalculatorShell
      header={header}
      left={left}
      right={right}
      headerDelay={0}
      leftStartDelay={0}
      leftDelayStep={50}
      rightStartDelay={0}
      rightDelayStep={50}
    />
    </>
  );
}