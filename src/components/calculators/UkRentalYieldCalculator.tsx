"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";

const MORTGAGE_TYPE_OPTIONS = [
  { value: "none", label: "No mortgage (cash purchase)" },
  { value: "repayment", label: "Repayment mortgage" },
  { value: "interest_only", label: "Interest-only mortgage" },
];

const MORTGAGE_TYPE_VALUES = MORTGAGE_TYPE_OPTIONS.map((o) => o.value);

const INCOME_TAX_BAND_OPTIONS = [
  { value: "basic", label: "Basic rate (20%)" },
  { value: "higher", label: "Higher rate (40%)" },
  { value: "additional", label: "Additional rate (45%)" },
];

const INCOME_TAX_BAND_VALUES = INCOME_TAX_BAND_OPTIONS.map((o) => o.value);

function getYieldRating(yieldValue: number): string {
  if (yieldValue >= 8) return "Excellent";
  if (yieldValue >= 6) return "Good";
  if (yieldValue >= 4) return "Fair";
  return "Poor";
}

function getYieldColor(yieldValue: number): string {
  if (yieldValue >= 8) return "text-[var(--color-emerald)]";
  if (yieldValue >= 6) return "text-[var(--color-emerald)]";
  if (yieldValue >= 4) return "text-[var(--color-warning)]";
  return "text-[var(--color-error)]";
}

const CASH_INVESTED_ROWS = [
  { label: "Deposit", key: "deposit" as const },
  { label: "Purchase costs (~3%)", key: "purchaseCosts" as const },
];

export function UkRentalYieldCalculator() {
  const [propertyValue, setPropertyValue] = useState(250000);
  const [monthlyRent, setMonthlyRent] = useState(1200);
  const [mortgageType, setMortgageType] = useState<string>("repayment");
  const [depositPercent, setDepositPercent] = useState(25);
  const [interestRate, setInterestRate] = useState(5.5);
  const [mortgageTermYears, setMortgageTermYears] = useState(25);
  const [voidWeeks, setVoidWeeks] = useState(2);
  const [annualMaintenance, setAnnualMaintenance] = useState(1500);
  const [annualInsurance, setAnnualInsurance] = useState(300);
  const [annualManagementFee, setAnnualManagementFee] = useState(10);
  const [otherAnnualCosts, setOtherAnnualCosts] = useState(0);
  const [annualCapitalGrowth, setAnnualCapitalGrowth] = useState(3);
  const [incomeTaxBand, setIncomeTaxBand] = useState<string>("basic");

  // API result state
  const [apiResult, setApiResult] = useState<{
    taxableProfit: number; incomeTax: number; netCashFlow: number;
    cashOnCashReturn: number; netYieldNoMortgage: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // API call for server-side computation and rate limiting
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    fetch("/api/uk-tax/rental-yield", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyValue, monthlyRent, mortgageType, depositPercent, interestRate, mortgageTermYears, voidWeeks, annualMaintenance, annualInsurance, annualManagementFee, otherAnnualCosts, incomeTaxBand }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (!controller.signal.aborted) setApiResult(data); })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [propertyValue, monthlyRent, mortgageType, depositPercent, interestRate, mortgageTermYears, voidWeeks, annualMaintenance, annualInsurance, annualManagementFee, otherAnnualCosts, incomeTaxBand]);

  const depositPct = depositPercent / 100;
  const deposit = propertyValue * depositPct;
  const loanAmount = propertyValue - deposit;
  const purchaseCosts = propertyValue * 0.03;
  const totalCashInvested = deposit + purchaseCosts;

  const monthlyMortgagePayment = (() => {
    if (mortgageType === "none" || loanAmount === 0) return 0;
    const monthlyRate = interestRate / 100 / 12;
    const numPayments = mortgageTermYears * 12;
    if (mortgageType === "interest_only") {
      return loanAmount * monthlyRate;
    }
    const factor = Math.pow(1 + monthlyRate, numPayments);
    const denominator = factor - 1;
    return denominator !== 0 && Number.isFinite(denominator) ? loanAmount * (monthlyRate * factor) / denominator : 0;
  })();

  const annualMortgage = monthlyMortgagePayment * 12;
  const grossAnnualRent = monthlyRent * 12;
  const voidLoss = (monthlyRent * voidWeeks) / 52 * 12;
  const effectiveGrossRent = grossAnnualRent - voidLoss;
  const managementFeeAmount = effectiveGrossRent * (annualManagementFee / 100);
  const totalAnnualExpenses = annualMaintenance + annualInsurance + managementFeeAmount + otherAnnualCosts;
  const netOperatingIncome = effectiveGrossRent - totalAnnualExpenses;
  const annualCashFlow = netOperatingIncome - annualMortgage;

  const taxDeductions = (() => {
    if (mortgageType === "none") return totalAnnualExpenses;
    const mortgageInterestDeductible = annualMortgage * 0.20;
    return annualMaintenance + annualInsurance + managementFeeAmount + otherAnnualCosts + mortgageInterestDeductible;
  })();

  const taxableProfit = Math.max(0, effectiveGrossRent - taxDeductions);
  const taxRates: Record<string, number> = { basic: 0.20, higher: 0.40, additional: 0.45 };
  const incomeTax = taxableProfit * (taxRates[incomeTaxBand] ?? 0.20);
  const netCashFlow = annualCashFlow - incomeTax;

  const grossYield = (grossAnnualRent / propertyValue) * 100;
  const netGrossYield = (effectiveGrossRent / propertyValue) * 100;
  const netYieldNoMortgage = (netOperatingIncome / propertyValue) * 100;
  const cashOnCashReturn = totalCashInvested > 0 ? (netCashFlow / totalCashInvested) * 100 : 0;

  // Use API result when available, fall back to client computation
  const displayTaxableProfit = apiResult?.taxableProfit ?? taxableProfit;
  const displayIncomeTax = apiResult?.incomeTax ?? incomeTax;
  const displayNetCashFlow = apiResult?.netCashFlow ?? netCashFlow;
  const displayCashOnCashReturn = apiResult?.cashOnCashReturn ?? cashOnCashReturn;
  const displayNetYieldNoMortgage = apiResult?.netYieldNoMortgage ?? netYieldNoMortgage;

  const annualCapitalAppreciation = propertyValue * (annualCapitalGrowth / 100);
  const totalAnnualReturn = netCashFlow + annualCapitalAppreciation;
  const totalReturnPercent = totalCashInvested > 0 ? (totalAnnualReturn / totalCashInvested) * 100 : 0;
  const breakEvenOccupancy = monthlyRent > 0 ? Math.min(100, ((annualMortgage + totalAnnualExpenses + displayIncomeTax) / grossAnnualRent) * 100) : 100;
  const ltv = propertyValue > 0 ? (loanAmount / propertyValue) * 100 : 0;

  const CASH_FLOW_ROWS = [
    { label: "Gross rent", value: grossAnnualRent, color: "secondary" },
    { label: `Void loss (${voidWeeks} weeks)`, value: -voidLoss, show: voidWeeks > 0, color: "red" },
    { label: "Management fee", value: -managementFeeAmount, color: "secondary" },
    { label: "Maintenance + insurance", value: -(annualMaintenance + annualInsurance), color: "secondary" },
    { label: "Other costs", value: -otherAnnualCosts, show: otherAnnualCosts > 0, color: "secondary" },
  ];

  const resultsSummary = `Property: ${formatGBP(propertyValue)} | Rent: ${formatGBP(monthlyRent)}/mo | Net yield: ${netYieldNoMortgage.toFixed(2)}% | Cash flow: ${formatGBP(Math.round(annualCashFlow))}/yr`;

  const INVESTMENT_METRIC_ROWS = [
    { label: "Break-even occupancy", value: `${breakEvenOccupancy.toFixed(0)}%`, colorFn: (v: string) => parseFloat(v) <= 80 ? "emerald" : parseFloat(v) <= 95 ? "amber" : "red" },
    { label: "NOI yield (no mortgage)", value: `${netYieldNoMortgage.toFixed(1)}%`, color: "primary" },
    { label: "Income tax on profit", value: formatGBP(Math.round(displayIncomeTax)), color: "primary" },
    { label: "Mortgage equity", value: `${ltv.toFixed(0)}% LTV`, show: mortgageType !== "none", color: "primary" },
    { label: "Yield rating", value: getYieldRating(netYieldNoMortgage), colorFn: () => getYieldColor(netYieldNoMortgage) },
  ];

  const BENCHMARK_ROWS = [
    { label: "Student hotspots", value: "7-10% gross", color: "emerald" },
    { label: "Northern England", value: "5-8% gross", color: "emerald" },
    { label: "London / SE England", value: "3-6% gross", color: "amber" },
    { label: "Net yield typically", value: "1-3% below gross", color: "primary" },
  ];

  return (
    <>
      <CalculatorActions calculatorName="UK Rental Yield Calculator" resultsSummary={resultsSummary} />
      <div className="flex flex-col gap-10">
      <CalculatorShell
        header={
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-emerald-500/10 border border-primary/15 p-6">
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-emerald)]/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
            <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-emerald)]/30 rounded-full" />
            <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-emerald-600 flex items-center justify-center shadow-lg shadow-primary/20">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-secondary mb-1">UK Buy-to-Let Investment</p>
                <div className="flex items-center gap-2">
                  <h2 className="font-serif text-2xl text-primary">Rental Yield Calculator</h2>
                  {isLoading && (
                    <span className="text-[10px] text-[var(--color-warning)] bg-[var(--color-warning)]/10 px-1.5 py-0.5 rounded border border-[var(--color-warning)]/30 font-medium">
                      syncing
                    </span>
                  )}
                </div>
                <p className="text-sm text-secondary leading-relaxed">Calculate gross/net rental yield, cash-on-cash return, and ROI on buy-to-let investments</p>
              </div>
            </div>
          </div>
        }
        left={
          <>
            <InputField
              label="Property value"
              prefix="£"
              value={propertyValue > 0 ? propertyValue.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setPropertyValue(validateCurrency(Number(raw) || 0));
              }}
              helper="Current market value or purchase price"
            />

            <InputField
              label="Monthly rent"
              prefix="£"
              value={monthlyRent > 0 ? monthlyRent.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setMonthlyRent(validateCurrency(Number(raw) || 0));
              }}
              helper="Expected monthly rental income"
            />

            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10 transition-all duration-300">
              <p className="text-xs uppercase tracking-wider text-primary font-medium mb-4">Mortgage / Financing</p>
              <div className="flex flex-col gap-4">
                <SelectField
                  label="Financing type"
                  value={mortgageType}
                  onChange={(e) => {
                    const safe = MORTGAGE_TYPE_VALUES.includes(e.target.value) ? e.target.value : "repayment";
                    setMortgageType(safe);
                  }}
                  options={MORTGAGE_TYPE_OPTIONS}
                />

                {mortgageType !== "none" && (
                  <>
                    <SliderInput
                      label="Deposit"
                      value={depositPercent}
                      onChange={(v) => setDepositPercent(v)}
                      min={5}
                      max={75}
                      step={5}
                      formatValue={(v) => `${v}% (${formatGBP(propertyValue * (v / 100))})`}
                      helper={`Loan amount: ${formatGBP(loanAmount)} at ${(100 - depositPercent).toFixed(0)}% LTV`}
                    />

                    <SliderInput
                      label="Interest rate"
                      value={interestRate}
                      onChange={(v) => setInterestRate(v)}
                      min={1}
                      max={10}
                      step={0.25}
                      formatValue={(v) => `${v.toFixed(2)}%`}
                    />

                    <SliderInput
                      label="Mortgage term"
                      value={mortgageTermYears}
                      onChange={(v) => setMortgageTermYears(v)}
                      min={5}
                      max={30}
                      step={5}
                      formatValue={(v) => `${v} years`}
                    />

                    <div className="flex items-center justify-between p-3 bg-[var(--color-blue-50)] border border-[var(--color-blue)]/30 rounded-lg">
                      <span className="text-sm text-[var(--color-blue)]">Monthly payment</span>
                      <span className="text-sm font-semibold text-[var(--color-blue)] tabular-nums">
                        {formatGBP(Math.round(monthlyMortgagePayment))}/mo
                      </span>
                    </div>
                  </>
                )}

                {mortgageType === "none" && (
                  <div className="flex items-center justify-between p-3 bg-[var(--color-emerald-50)] border border-[var(--color-emerald)]/30 rounded-lg">
                    <span className="text-sm text-[var(--color-emerald)]">Cash purchase</span>
                    <span className="text-sm font-semibold text-[var(--color-emerald)]">No mortgage costs</span>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10 transition-all duration-300">
              <p className="text-xs uppercase tracking-wider text-primary font-medium mb-4">Operating Costs</p>
              <div className="flex flex-col gap-4">
                <SliderInput
                  label="Void period allowance"
                  value={voidWeeks}
                  onChange={(v) => setVoidWeeks(v)}
                  min={0}
                  max={12}
                  step={1}
                  formatValue={(v) => `${v} weeks/year`}
                  helper={`Void loss: ${formatGBP(Math.round(voidLoss))}/year`}
                />

                <InputField
                  label="Annual maintenance"
                  prefix="£"
                  value={annualMaintenance > 0 ? annualMaintenance.toString() : ""}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9]/g, "");
                    setAnnualMaintenance(validateCurrency(Number(raw) || 0));
                  }}
                  helper="Repairs, replacements, upkeep (typically 1-2% of value)"
                />

                <InputField
                  label="Annual insurance"
                  prefix="£"
                  value={annualInsurance > 0 ? annualInsurance.toString() : ""}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9]/g, "");
                    setAnnualInsurance(validateCurrency(Number(raw) || 0));
                  }}
                />

                <SliderInput
                  label="Letting agent fee"
                  value={annualManagementFee}
                  onChange={(v) => setAnnualManagementFee(v)}
                  min={0}
                  max={20}
                  step={1}
                  formatValue={(v) => `${v}% of rent`}
                  helper={annualManagementFee > 0 ? `= ${formatGBP(Math.round(managementFeeAmount))}/year` : undefined}
                />

                <InputField
                  label="Other annual costs"
                  prefix="£"
                  value={otherAnnualCosts > 0 ? otherAnnualCosts.toString() : ""}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9]/g, "");
                    setOtherAnnualCosts(validateCurrency(Number(raw) || 0));
                  }}
                  helper="Service charges, ground rent, licencing fees"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10 transition-all duration-300">
              <p className="text-xs uppercase tracking-wider text-primary font-medium mb-4">Tax and Appreciation</p>
              <div className="flex flex-col gap-4">
                <SelectField
                  label="Income tax band"
                  value={incomeTaxBand}
                  onChange={(e) => {
                    const safe = INCOME_TAX_BAND_VALUES.includes(e.target.value) ? e.target.value : "basic";
                    setIncomeTaxBand(safe);
                  }}
                  options={INCOME_TAX_BAND_OPTIONS}
                  helper="Your marginal rate on rental income"
                />

                <SliderInput
                  label="Expected capital growth"
                  value={annualCapitalGrowth}
                  onChange={(v) => setAnnualCapitalGrowth(v)}
                  min={0}
                  max={10}
                  step={0.5}
                  formatValue={(v) => `${v.toFixed(1)}%/year`}
                  helper={`= ${formatGBP(Math.round(annualCapitalAppreciation))}/year appreciation`}
                />
              </div>
            </div>

            {totalCashInvested > 0 && (
              <div className="bg-primary/5 border border-primary/20 rounded-card p-4">
                <div className="flex items-start gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary mt-0.5 flex-shrink-0">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 8v4M12 16h.01" />
                  </svg>
                  <div className="text-xs text-primary leading-relaxed space-y-1">
                    <p><strong>Cash invested:</strong> {formatGBP(Math.round(totalCashInvested))}</p>
                    {CASH_INVESTED_ROWS.map(({ label, key }) => (
                      <p key={key} className="text-secondary">{label}: {formatGBP(Math.round(key === "deposit" ? deposit : purchaseCosts))}</p>
                    ))}
                    {mortgageType !== "none" && (
                      <p className="text-secondary">Mortgage: {formatGBP(Math.round(loanAmount))} at {interestRate}% over {mortgageTermYears} years</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        }
        right={
          <>
            <ResultCard
              label="Net Cash-on-Cash Return"
              value={`${cashOnCashReturn.toFixed(1)}%`}
              sublabel={`${formatGBP(Math.round(netCashFlow))}/year on ${formatGBP(Math.round(totalCashInvested))} invested`}
              variant={cashOnCashReturn >= 5 ? "primary" : cashOnCashReturn >= 0 ? "accent" : "neutral"}
            />

            <div className="grid grid-cols-2 gap-4">
              <ResultCard
                label="Gross Yield"
                value={`${grossYield.toFixed(1)}%`}
                sublabel={`${formatGBP(Math.round(grossAnnualRent))}/year`}
                variant="neutral"
              />
              <ResultCard
                label="Net Yield"
                value={`${netGrossYield.toFixed(1)}%`}
                sublabel="After voids"
                variant="neutral"
              />
            </div>

            {annualCapitalGrowth > 0 && (
              <ResultCard
                label="Total Annual Return"
                value={`${totalReturnPercent.toFixed(1)}%`}
                sublabel={`${formatGBP(Math.round(totalAnnualReturn))} (cash flow + ${formatGBP(Math.round(annualCapitalAppreciation))} appreciation)`}
                variant={totalReturnPercent >= 8 ? "primary" : "accent"}
              />
            )}

            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10 hover:scale-[1.01] transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Annual Cash Flow</p>
              </div>

              {CASH_FLOW_ROWS.filter(r => r.show !== false).map(({ label, value, color }) => (
                <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                  <span className={`text-sm ${color === "red" ? "text-[var(--color-error)]" : color === "blue" ? "text-[var(--color-blue)]" : "text-secondary"}`}>{label}</span>
                  <span className={`text-sm font-semibold tabular-nums ${color === "red" ? "text-[var(--color-error)]" : color === "blue" ? "text-[var(--color-blue)]" : "text-primary"}`}>
                    {color === "secondary" ? formatGBP(Math.round(value)) : formatGBP(Math.round(Math.abs(value)))}
                  </span>
                </div>
              ))}

              <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Net cash flow</span>
                <span className={`text-sm font-bold tabular-nums ${netCashFlow >= 0 ? "text-[var(--color-emerald)]" : "text-[var(--color-error)]"}`}>
                  {formatGBP(Math.round(netCashFlow))}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10 hover:scale-[1.01] transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <line x1="3" y1="9" x2="21" y2="9" />
                  <line x1="9" y1="21" x2="9" y2="9" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Investment Metrics</p>
              </div>

              {[
                { label: "Break-even occupancy", value: `${breakEvenOccupancy.toFixed(0)}%`, colorFn: () => breakEvenOccupancy <= 80 ? "text-[var(--color-emerald)]" : breakEvenOccupancy <= 95 ? "text-[var(--color-warning)]" : "text-[var(--color-error)]" },
                { label: "NOI yield (no mortgage)", value: `${netYieldNoMortgage.toFixed(1)}%`, className: "text-primary" },
                { label: "Income tax on profit", value: formatGBP(Math.round(incomeTax)), className: "text-primary" },
                ...(mortgageType !== "none" ? [{ label: "Mortgage equity", value: `${ltv.toFixed(0)}% LTV`, className: "text-primary" }] : []),
                { label: "Yield rating", value: getYieldRating(netYieldNoMortgage), className: getYieldColor(netYieldNoMortgage) },
              ].map(({ label, value, className }) => (
                <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                  <span className="text-xs text-secondary">{label}</span>
                  <span className={`text-xs font-semibold tabular-nums ${className}`}>{value}</span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10 hover:scale-[1.01] transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4M12 16h.01" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">UK Rental Yield Benchmarks</p>
              </div>

              {BENCHMARK_ROWS.map(({ label, value, color }) => (
                <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 -mx-2 px-2 py-1 rounded transition-colors duration-200">
                  <span className="text-xs text-secondary">{label}</span>
                  <span className={`text-xs font-semibold tabular-nums ${color === "emerald" ? "text-[var(--color-emerald)]" : color === "amber" ? "text-[var(--color-warning)]" : "text-primary"}`}>{value}</span>
                </div>
              ))}
            </div>

            {netCashFlow < 0 && (
              <div className="bg-[var(--color-error)]/10 border border-[var(--color-error)]/30 rounded-card p-4">
                <div className="flex items-start gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-error)] mt-0.5 flex-shrink-0">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <p className="text-xs text-[var(--color-error)] leading-relaxed">
                    <strong>Negative cash flow:</strong> This property is costing you {formatGBP(Math.abs(Math.round(netCashFlow)))}/year before potential capital appreciation.
                  </p>
                </div>
              </div>
            )}

            {netCashFlow > 5000 && (
              <div className="bg-[var(--color-emerald-50)] border border-[var(--color-emerald)]/30 rounded-card p-4">
                <div className="flex items-start gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-emerald)] mt-0.5 flex-shrink-0">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  <p className="text-xs text-[var(--color-emerald)] leading-relaxed">
                    <strong>Strong cash flow:</strong> This property generates {formatGBP(Math.round(netCashFlow))}/year after all costs.
                  </p>
                </div>
              </div>
            )}
          </>
        }
      />

      {/* Guide section */}
      <div className="border-t border-primary/10 pt-8">
        <h3 className="font-serif text-xl text-primary mb-4 flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary flex-shrink-0">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          Understanding Rental Yield
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { title: "Gross Rental Yield", desc: "Annual rent divided by property value. Ignores all expenses. Useful for quick comparisons but does not reflect true returns." },
            { title: "Net Rental Yield", desc: "(Annual rent - vacancies - operating costs) / property value. More accurate measure of actual returns." },
            { title: "Cash-on-Cash Return", desc: "Annual cash flow divided by total cash invested. The most important metric for investors using leverage (mortgage)." },
            { title: "Break-Even Occupancy", desc: "The occupancy rate needed to cover all costs. Higher means more risk. Lower is safer with vacancy buffer." },
          ].map(({ title, desc }) => (
            <div key={title} className="bg-gradient-to-br from-surface to-primary/5 border border-primary/20 rounded-2xl p-5 hover:bg-primary/10 hover:scale-[1.02] hover:shadow-lg hover:shadow-primary/10 transition-all duration-300">
              <h4 className="font-semibold text-sm text-primary mb-2">{title}</h4>
              <p className="text-xs text-secondary leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
      </div>
    </>
  );
}
