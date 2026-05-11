"use client";

import type { ReactNode } from "react";
import { useState, useEffect, useRef } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatGBP, formatGBP2, getMarginalRate, computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";
import { CLASS4_NI_BANDS, TRADING_ALLOWANCE, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { LazyTaxBreakdownChart } from "@/components/lazy-components";
import { clampNumber } from "@/lib/validation";

type BusinessType = "gig" | "delivery" | "creative" | "professional";

const VALID_BUSINESS_TYPES: BusinessType[] = ["gig", "delivery", "creative", "professional"];
const VALID_COUNTRIES: Country[] = ["england", "scotland", "northern_ireland"];

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: "gig", label: "Gig economy (rideshare, task-based)" },
  { value: "delivery", label: "Delivery (food, parcels)" },
  { value: "creative", label: "Creative (design, photography, writing)" },
  { value: "professional", label: "Professional services (consulting, tutoring)" },
];

const COUNTRY_OPTIONS: { value: string; label: string }[] = [
  { value: "england", label: "England & Wales" },
  { value: "scotland", label: "Scotland (different bands)" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

export function UkSideHustleTaxCalculator() {
  const [annualIncome, setAnnualIncome] = useState(5000);
  const [mainEmploymentIncome, setMainEmploymentIncome] = useState(35000);
  const [expenses, setExpenses] = useState(0);
  const [businessType, setBusinessType] = useState<BusinessType>("gig");
  const [hasExpenses, setHasExpenses] = useState(false);
  const [country, setCountry] = useState<Country>("england");

  // Guard against NaN/Infinity in calculations (state setters use clampNumber but calculations bypass it)
  const validAnnualIncome = Number.isFinite(annualIncome) ? Math.max(0, annualIncome) : 0;
  const validMainEmployment = Number.isFinite(mainEmploymentIncome) ? Math.max(0, mainEmploymentIncome) : 0;

  type UkTaxApiResult = ReturnType<typeof computeFullUkTaxBreakdown>;
  const [mainEmploymentTaxResult, setMainEmploymentTaxResult] = useState<UkTaxApiResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);

    const payload = {
      grossAnnual: validMainEmployment,
      country,
      studentLoanPlan: "none" as const,
      pensionContributionAnnual: 0,
      salarySacrificeAnnual: 0,
      giftAidAnnual: 0,
    };

    const clientResult = computeFullUkTaxBreakdown(payload);
    setMainEmploymentTaxResult(clientResult);

    fetch("/api/uk-tax", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (data.result) setMainEmploymentTaxResult(data.result); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });

    return () => controller.abort();
  }, [validMainEmployment, country]);

  const validExpenses = Number.isFinite(expenses) ? Math.max(0, expenses) : 0;

  // Determine which expenses are actually used
  const actualExpenses = hasExpenses ? validExpenses : 0;

  // Trading allowance vs actual expenses
  const useTradingAllowance = !hasExpenses || validExpenses <= TRADING_ALLOWANCE;
  const deduction = useTradingAllowance ? TRADING_ALLOWANCE : actualExpenses;

  // Taxable profit
  const taxableProfit = Math.max(0, validAnnualIncome - deduction);

  // Must register for Self Assessment if income (before trading allowance) > £1,000
  const mustRegister = validAnnualIncome > TRADING_ALLOWANCE;

  // Income tax — side hustle profit taxed at your marginal rate
  const totalIncome = validMainEmployment + validAnnualIncome;

  // Calculate side hustle tax using marginal rate approach
  const sideTax = taxableProfit * getMarginalRate(totalIncome, country);

  // Main employment tax breakdown (for context in TaxBreakdownChart)
  const mainEmploymentTax = mainEmploymentTaxResult ?? computeFullUkTaxBreakdown({
    grossAnnual: validMainEmployment,
    country,
    studentLoanPlan: "none" as const,
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  // Class 4 NIC
  const class4Lower = Math.max(0, Math.min(taxableProfit, CLASS4_NI_BANDS.upperProfitLimit) - CLASS4_NI_BANDS.lowerProfitLimit);
  const class4Upper = Math.max(0, taxableProfit - CLASS4_NI_BANDS.upperProfitLimit);
  const class4NIC = class4Lower * CLASS4_NI_BANDS.mainRate + class4Upper * CLASS4_NI_BANDS.additionalRate;

  const totalTax = sideTax + class4NIC;
  const netIncome = annualIncome - totalTax;
  const effectiveRate = annualIncome > 0 ? (totalTax / annualIncome) * 100 : 0;

  // MTD requirement
  const needsMTD = mustRegister;

  // Derived data for .map() rendering
  const taxItemRows: { label: string; value: number; isTotal?: true }[] = [
    { label: "Income tax", value: sideTax },
    ...(class4NIC > 0.01 ? [{ label: "Class 4 NIC", value: class4NIC }] : []),
    { label: "Total tax", value: totalTax, isTotal: true },
  ];

  const deductionRows: { label: string; value: ReactNode }[] = [
    { label: "Method", value: useTradingAllowance ? "Trading allowance (£1,000)" : "Actual expenses" },
    { label: "Amount deducted", value: formatGBP(deduction) },
    { label: "Taxable profit", value: formatGBP2(taxableProfit) },
  ];

  const marginalRows: { label: string; value: ReactNode }[] = [
    { label: "Total income", value: formatGBP(totalIncome) },
    {
      label: "Side hustle in basic rate",
      value: (() => {
        const basicRateThreshold = UK_INCOME_TAX_BANDS.basicRate.threshold;
        const inBasic = Math.max(0, Math.min(totalIncome, basicRateThreshold) - mainEmploymentIncome);
        return formatGBP(Math.max(0, inBasic));
      })(),
    },
    {
      label: "Side hustle in higher/additional rate",
      value: formatGBP(Math.max(0, taxableProfit - Math.max(0, Math.min(totalIncome, UK_INCOME_TAX_BANDS.basicRate.threshold) - mainEmploymentIncome))),
    },
  ];

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-green-500/10 border border-primary/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-green-500/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-green-500/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-green-600 flex items-center justify-center shadow-lg shadow-primary/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-secondary mb-1">Self Assessment</p>
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-2xl text-primary">Side Hustle Tax Calculator</h2>
            {isLoading && (
              <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                syncing
              </span>
            )}
          </div>
          <p className="text-sm text-secondary leading-relaxed">Calculate your Self Assessment tax on self-employed income</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <div className="flex flex-col gap-6">
      <InputField
        label="Annual side hustle income (gross)"
        prefix="£"
        value={annualIncome > 0 ? annualIncome.toString() : ""}
        onChange={(v) => {
          const raw = v.replace(/[^0-9]/g, "");
          setAnnualIncome(clampNumber(Number(raw) || 0, 0, 100_000_000));
        }}
      />

      <InputField
        label="Main employment income (annual)"
        prefix="£"
        value={mainEmploymentIncome > 0 ? mainEmploymentIncome.toString() : ""}
        onChange={(v) => {
          const raw = v.replace(/[^0-9]/g, "");
          setMainEmploymentIncome(clampNumber(Number(raw) || 0, 0, 100_000_000));
        }}
      />

      <SelectField
        label="Business type"
        value={businessType}
        onChange={(e) => {
          const val = e.target.value as BusinessType;
          setBusinessType(VALID_BUSINESS_TYPES.includes(val) ? val : "gig");
        }}
        options={BUSINESS_TYPES as { value: string; label: string }[]}
      />

      <SelectField
        label="Country (for tax band)"
        value={country}
        onChange={(e) => {
          const val = e.target.value as Country;
          setCountry(VALID_COUNTRIES.includes(val) ? val : "england");
        }}
        options={COUNTRY_OPTIONS}
      />

      {country === "scotland" && (
        <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
          <p className="text-xs text-amber-800 leading-relaxed">
            <strong>Scotland:</strong> Uses Starter 19% (first £2,306), Basic 20% (£2,306–£13,991), Intermediate 21% (£13,992–£25,100), Higher 42% (£25,101–£43,137), then 45%+. Different from England & Wales.
          </p>
        </div>
      )}

      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id="hasExpenses"
          checked={hasExpenses}
          onChange={(e) => setHasExpenses(e.target.checked)}
          className="w-4 h-4 rounded border-primary/30 text-primary focus:ring-primary"
        />
        <label htmlFor="hasExpenses" className="text-sm text-primary font-medium">
          I have actual business expenses (receipts available)
        </label>
      </div>

      {hasExpenses && (
        <InputField
          label="Total allowable business expenses"
          prefix="£"
          value={expenses > 0 ? expenses.toString() : ""}
          onChange={(v) => {
            const raw = v.replace(/[^0-9]/g, "");
            setExpenses(clampNumber(Number(raw) || 0, 0, 100_000_000));
          }}
        />
      )}

      <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-surface via-primary/[0.02] to-primary/5 p-4 text-xs text-secondary leading-relaxed space-y-2 hover:shadow-md hover:border-primary/30 transition-all duration-300">
        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-primary/10">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary flex-shrink-0">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
          <p className="text-xs uppercase tracking-wider text-primary font-medium">Key Facts</p>
        </div>
        <p><strong>Trading allowance (£1,000):</strong> Every UK taxpayer gets a £1,000 tax-free trading allowance. You can use this instead of claiming actual expenses — no receipts needed.</p>
        <p><strong>Self Assessment:</strong> If your side income (before expenses/allowance) exceeds £1,000, you <em>must</em> register for Self Assessment with HMRC by 5 October after the tax year.</p>
        <p><strong>MTD (Making Tax Digital):</strong> Once registered for Income Tax Self Assessment with profits over £10,000, you must keep digital records and submit quarterly reports via MTD-compatible software.</p>
      </div>
    </div>
  );

  const right = (
    <div className="flex flex-col gap-4">
      <ResultCard
        label="Net income after tax"
        value={formatGBP2(netIncome)}
        sublabel={`${effectiveRate.toFixed(1)}% effective rate`}
        variant="primary"
      />

      <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-surface via-primary/[0.02] to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/30 hover:scale-[1.01] transition-all duration-300">
        <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
          </svg>
          <p className="text-xs uppercase tracking-wider text-primary font-medium">Tax on Side Hustle</p>
        </div>
        {taxItemRows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
            <span className={`text-sm ${row.isTotal ? "font-semibold text-primary" : "text-secondary"}`}>{row.label}</span>
            <span className={`text-sm tabular-nums ${row.isTotal ? "font-bold text-red-600" : "font-semibold text-red-600"}`}>
              {formatGBP2(row.value)}
            </span>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:bg-primary/5 transition-colors">
        <LazyTaxBreakdownChart
          data={{
            incomeTax: mainEmploymentTax.incomeTax,
            nationalInsurance: mainEmploymentTax.nationalInsurance,
            studentLoan: mainEmploymentTax.studentLoanRepayment,
            pension: 0,
            netAnnual: mainEmploymentTax.netAnnual,
          }}
          grossAnnual={mainEmploymentTax.grossAnnual}
        />
      </div>

      <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-surface via-primary/[0.02] to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/30 hover:scale-[1.01] transition-all duration-300">
        <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
            <path d="M9 14l-4-4 4-4" />
            <path d="M5 10h11a4 4 0 110 8h-1" />
          </svg>
          <p className="text-xs uppercase tracking-wider text-primary font-medium">Deduction Used</p>
        </div>
        {deductionRows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
            <span className="text-sm text-secondary">{row.label}</span>
            <span className={`text-sm font-semibold tabular-nums ${row.label === "Method" ? (useTradingAllowance ? "text-green-700" : "text-primary") : "text-primary"}`}>
              {row.value}
            </span>
          </div>
        ))}
      </div>

      {mustRegister && (
        <div className="rounded-card border border-amber-400 bg-amber-50 p-5 flex flex-col gap-2">
          <p className="text-xs uppercase tracking-wider text-amber-800 font-medium">HMRC Registration Required</p>
          <p className="text-sm font-semibold text-amber-900">You must register for Self Assessment</p>
          <p className="text-xs text-amber-700 leading-relaxed">
            Register at <strong>gov.uk/self-assessment-tax-returns</strong> before 5 October after the tax year ends.
          </p>
          {needsMTD && (
            <p className="text-xs text-amber-700 leading-relaxed mt-1">
              MTD (Making Tax Digital) applies — use approved software to submit quarterly updates.
            </p>
          )}
        </div>
      )}

      {!mustRegister && (
        <div className="rounded-card border border-green-300 bg-green-50 p-5 flex flex-col gap-2">
          <p className="text-xs uppercase tracking-wider text-green-800 font-medium">No Registration Required</p>
          <p className="text-xs text-green-700 leading-relaxed">
            Your side income is below the £1,000 trading allowance threshold — no Self Assessment needed yet. Keep records in case your income grows.
          </p>
        </div>
      )}
    </div>
  );

  const bottomLeft = (
    <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:bg-primary/5 transition-colors">
      <div className="flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
        </svg>
        <p className="text-xs uppercase tracking-wider text-primary font-medium">Trading Allowance vs Expenses</p>
      </div>
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm text-secondary">Trading allowance</span>
        <span className="text-sm font-semibold text-primary tabular-nums">£1,000</span>
      </div>
      {hasExpenses && (
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-secondary">Your actual expenses</span>
          <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(expenses)}</span>
        </div>
      )}
      <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
        <span className="text-sm text-secondary">Better option</span>
        <span className={`text-sm font-bold tabular-nums ${useTradingAllowance ? "text-green-700" : "text-primary"}`}>
          {useTradingAllowance ? "Trading allowance" : "Actual expenses"}
        </span>
      </div>
      {!hasExpenses && (
        <div className="mt-2 bg-blue-50 border border-blue-200 rounded p-3 text-xs text-blue-800">
          With no expenses, the £1,000 trading allowance saves you <strong>{formatGBP2(Math.min(annualIncome, 1000) * 0.20)}</strong> in income tax alone. You do not need to keep receipts to use it.
        </div>
      )}
    </div>
  );

  const bottomRight = (
    <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:bg-primary/5 transition-colors">
      <div className="flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
          <path d="M3 3v18h18" />
          <path d="M18 9l-5 5-4-4-3 3" />
        </svg>
        <p className="text-xs uppercase tracking-wider text-primary font-medium">Marginal Rate Context</p>
      </div>
      {marginalRows.map((row) => (
        <div key={row.label} className="flex items-start justify-between gap-3">
          <span className="text-sm text-secondary">{row.label}</span>
          <span className="text-sm font-semibold text-primary tabular-nums">{row.value}</span>
        </div>
      ))}
      <div className="mt-2 bg-blue-50 border border-blue-200 rounded p-3 text-xs text-blue-800">
        Side hustle income is taxed at your <strong>marginal rate</strong> — the same rate as your employment income. Every extra £1 earns the same tax rate as your last £1 of salary.
      </div>
    </div>
  );

  const nicDetail = class4NIC > 0.01 ? (
    <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 hover:bg-primary/5 transition-colors">
      <div className="flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20" />
        </svg>
        <p className="text-xs uppercase tracking-wider text-primary font-medium">National Insurance Detail</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-xs text-secondary">Class 2 NIC</p>
          <p className="text-sm text-secondary leading-relaxed">
            <strong>Abolished from April 2024.</strong> Self-employed now receive National Insurance credits via their State Pension contributions instead.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-xs text-secondary">Class 4 NIC</p>
          <p className="text-sm text-secondary leading-relaxed">
            9% on profits between <strong>£12,570–£50,270</strong>, then 2% above £50,270. Deductible against Income Tax. Does not count towards State Pension.
          </p>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <CalculatorActions calculatorName="UK Side Hustle Tax Calculator" resultsSummary={`Hustle Income: £${validAnnualIncome.toLocaleString()} | Tax: ${formatGBP(Math.round(totalTax))}/yr | Net: ${formatGBP2(netIncome)}/yr`} />
      <CalculatorShell
        header={header}
        left={left}
        right={right}
        leftGap={6}
        headerDelay={0}
        leftStartDelay={50}
        leftDelayStep={50}
        rightStartDelay={100}
        rightDelayStep={50}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {bottomLeft}
        {bottomRight}
      </div>
      {nicDetail}
    </>
  );
}
