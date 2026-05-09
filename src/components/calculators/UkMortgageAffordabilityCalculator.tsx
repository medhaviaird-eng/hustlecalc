// src/components/calculators/UkMortgageAffordabilityCalculator.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { clampNumber } from "@/lib/validation";

type ViewMode = "single" | "compare" | "scenarios";
type LenderType = "standard" | "high_street" | "specialist";

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-GB').format(n);
}

function calcMonthlyPayment(principal: number, annualRate: number, years: number): number {
  if (principal <= 0) return 0;
  const r = annualRate / 100 / 12;
  const n = years * 12;
  return r > 0
    ? (principal * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1)
    : principal / n;
}

function calcTotalInterest(principal: number, annualRate: number, years: number): number {
  const monthly = calcMonthlyPayment(principal, annualRate, years);
  return Math.max(0, monthly * years * 12 - principal);
}

function calcTotalPaid(principal: number, annualRate: number, years: number): number {
  const monthly = calcMonthlyPayment(principal, annualRate, years);
  return monthly * years * 12;
}

const LENDER_MULTIPLIERS: Record<LenderType, number> = {
  standard: 4.5,
  high_street: 5,
  specialist: 5.5,
};

interface MortgageScenario {
  name: string;
  annualIncome: number;
  partnerIncome: number;
  deposit: number;
  rate: number;
  termYears: number;
  lenderType: LenderType;
}

interface SavedScenario {
  name: string;
  annualIncome: number;
  partnerIncome: number;
  deposit: number;
  rate: number;
  termYears: number;
  lenderType: LenderType;
}

function MortgageChart({ principal, rate, years }: { principal: number; rate: number; years: number }) {
  const monthly = calcMonthlyPayment(principal, rate, years);
  const totalPaid = monthly * years * 12;
  const totalInterest = totalPaid - principal;

  const chartHeight = 120;
  const chartWidth = 100;
  const padding = 4;

  // Build cumulative data
  const dataPoints: { month: number; principalPaid: number; interestPaid: number }[] = [];
  let balance = principal;
  let totalPrincipalPaid = 0;
  let totalInterestPaid = 0;

  for (let month = 1; month <= years * 12; month++) {
    const interestPayment = balance * (rate / 100 / 12);
    const principalPayment = monthly - interestPayment;
    totalPrincipalPaid += principalPayment;
    totalInterestPaid += interestPayment;
    balance = Math.max(0, balance - principalPayment);

    if (month % 12 === 0 || month === 1) {
      dataPoints.push({ month, principalPaid: totalPrincipalPaid, interestPaid: totalInterestPaid });
    }
  }

  const maxValue = totalPaid;
  const scaleX = (i: number) => padding + ((i) / (dataPoints.length - 1 || 1)) * (chartWidth - padding * 2);
  const scaleY = (val: number) => chartHeight - padding - ((val / maxValue) * (chartHeight - padding * 2));

  const principalPoints = dataPoints.map((d, i) => `${scaleX(i)},${scaleY(d.principalPaid)}`).join(' ');
  const interestPoints = dataPoints.map((d, i) => `${scaleX(i)},${scaleY(d.interestPaid)}`).join(' ');
  const totalPoints = dataPoints.map((d, i) => `${scaleX(i)},${scaleY(d.principalPaid + d.interestPaid)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${chartWidth} ${chartHeight + 20}`} className="w-full h-auto" style={{ minHeight: '140px' }}>
      <defs>
        <linearGradient id="principalGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Grid lines */}
      {[0.25, 0.5, 0.75, 1].map((frac) => (
        <line
          key={frac}
          x1={padding}
          y1={padding + (chartHeight - padding * 2) * (1 - frac)}
          x2={chartWidth - padding}
          y2={padding + (chartHeight - padding * 2) * (1 - frac)}
          stroke="var(--primary)"
          strokeOpacity="0.1"
          strokeDasharray="2,2"
        />
      ))}

      {/* Principal area fill */}
      <polygon
        points={`${padding},${chartHeight - padding} ${principalPoints} ${chartWidth - padding},${chartHeight - padding}`}
        fill="url(#principalGradient)"
      />

      {/* Total paid line */}
      <polyline
        points={totalPoints}
        fill="none"
        stroke="var(--secondary)"
        strokeWidth="1"
        strokeDasharray="3,2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.5"
      />

      {/* Principal paid line */}
      <polyline
        points={principalPoints}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Interest paid line */}
      <polyline
        points={interestPoints}
        fill="none"
        stroke="#ef4444"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Legend */}
      <g transform={`translate(${chartWidth / 2 - 30}, ${chartHeight + 2})`}>
        <line x1="0" y1="0" x2="8" y2="0" stroke="var(--primary)" strokeWidth="2" />
        <text x="10" y="1.5" fontSize="3" fill="var(--secondary)">Principal</text>
        <line x1="28" y1="0" x2="36" y2="0" stroke="#ef4444" strokeWidth="2" />
        <text x="38" y="1.5" fontSize="3" fill="var(--secondary)">Interest</text>
      </g>
    </svg>
  );
}

export function UkMortgageAffordabilityCalculator() {
  const [viewMode, setViewMode] = useState<ViewMode>("single");

  // Single view state
  const [annualIncome, setAnnualIncome] = useState(45000);
  const [partnerIncome, setPartnerIncome] = useState(0);
  const [rate, setRate] = useState(4.5);
  const [termYears, setTermYears] = useState(25);
  const [deposit, setDeposit] = useState(25000);
  const [lenderType, setLenderType] = useState<LenderType>("standard");
  const [quickEstimate, setQuickEstimate] = useState(false);

  // Comparison state
  const [compareAnnualIncome, setCompareAnnualIncome] = useState(45000);
  const [comparePartnerIncome, setComparePartnerIncome] = useState(0);
  const [compareDeposit, setCompareDeposit] = useState(25000);
  const [compareRate, setCompareRate] = useState(4.5);
  const [compareTermYears, setCompareTermYears] = useState(25);
  const [compareLenderType, setCompareLenderType] = useState<LenderType>("standard");

  // Scenarios state
  const [scenarios, setScenarios] = useState<Record<"pessimistic" | "expected" | "optimistic", MortgageScenario>>({
    pessimistic: { name: "Pessimistic", annualIncome: 40000, partnerIncome: 0, deposit: 20000, rate: 5.5, termYears: 30, lenderType: "standard" },
    expected: { name: "Expected", annualIncome: 45000, partnerIncome: 0, deposit: 25000, rate: 4.5, termYears: 25, lenderType: "standard" },
    optimistic: { name: "Optimistic", annualIncome: 55000, partnerIncome: 20000, deposit: 50000, rate: 3.8, termYears: 20, lenderType: "high_street" },
  });

  // Saved scenarios
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);
  const [scenarioName, setScenarioName] = useState("");

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("uk-mortgage-scenarios");
      if (saved) setSavedScenarios(JSON.parse(saved));
    } catch {}
  }, []);

  const effectiveRate = quickEstimate ? 4.5 : rate;
  const effectiveTerm = quickEstimate ? 25 : termYears;
  const effectiveLenderType = quickEstimate ? "standard" : lenderType;
  const maxMultiplier = LENDER_MULTIPLIERS[effectiveLenderType];
  const combinedIncome = annualIncome + partnerIncome;
  const maxMortgage = combinedIncome * maxMultiplier;
  const maxPurchasePrice = maxMortgage + deposit;
  const monthlyPayment = calcMonthlyPayment(maxMortgage, effectiveRate, effectiveTerm);
  const monthlyGross = combinedIncome / 12;
  const incomeSpentPercent = monthlyGross > 0 && Number.isFinite(monthlyPayment / monthlyGross) ? (monthlyPayment / monthlyGross) * 100 : 0;
  const totalInterest = calcTotalInterest(maxMortgage, effectiveRate, effectiveTerm);

  // Compare calculations
  const compareCombinedIncome = compareAnnualIncome + comparePartnerIncome;
  const compareMaxMultiplier = LENDER_MULTIPLIERS[compareLenderType];
  const compareMaxMortgage = compareCombinedIncome * compareMaxMultiplier;
  const compareMaxPurchasePrice = compareMaxMortgage + compareDeposit;
  const compareMonthlyPayment = calcMonthlyPayment(compareMaxMortgage, compareRate, compareTermYears);
  const compareTotalInterest = calcTotalInterest(compareMaxMortgage, compareRate, compareTermYears);

  const saveScenario = useCallback(() => {
    if (!scenarioName.trim()) return;
    const newScenario: SavedScenario = {
      name: scenarioName,
      annualIncome,
      partnerIncome,
      deposit,
      rate,
      termYears,
      lenderType,
    };
    const updated = [...savedScenarios, newScenario].slice(-5);
    setSavedScenarios(updated);
    try {
      localStorage.setItem("uk-mortgage-scenarios", JSON.stringify(updated));
    } catch {}
    setScenarioName("");
  }, [scenarioName, annualIncome, partnerIncome, deposit, rate, termYears, lenderType, savedScenarios]);

  const loadScenario = useCallback((scenario: SavedScenario) => {
    setAnnualIncome(scenario.annualIncome);
    setPartnerIncome(scenario.partnerIncome);
    setDeposit(scenario.deposit);
    setRate(scenario.rate);
    setTermYears(scenario.termYears);
    setLenderType(scenario.lenderType);
  }, []);

  const deleteScenario = useCallback((name: string) => {
    const updated = savedScenarios.filter(s => s.name !== name);
    setSavedScenarios(updated);
    try {
      localStorage.setItem("uk-mortgage-scenarios", JSON.stringify(updated));
    } catch {}
  }, [savedScenarios]);

  const exportCSV = useCallback(() => {
    const headers = ["Type", "Combined Income", "Max Mortgage", "Purchase Price", "Monthly Payment", "Total Interest", "Rate", "Term", "Lender"];

    if (viewMode === "scenarios") {
      const rows: string[][] = Object.entries(scenarios).map(([type, s]) => {
        const income = s.annualIncome + s.partnerIncome;
        const mult = LENDER_MULTIPLIERS[s.lenderType];
        const mortgage = income * mult;
        const monthly = calcMonthlyPayment(mortgage, s.rate, s.termYears);
        const interest = calcTotalInterest(mortgage, s.rate, s.termYears);
        return [type, income.toString(), mortgage.toString(), (mortgage + s.deposit).toString(), monthly.toFixed(2), interest.toFixed(2), `${s.rate}%`, `${s.termYears}yr`, s.lenderType];
      });
      const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "mortgage-scenarios.csv";
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const rows = [[
        "Current", combinedIncome.toString(), maxMortgage.toString(), maxPurchasePrice.toString(),
        monthlyPayment.toFixed(2), totalInterest.toFixed(2), `${effectiveRate}%`, `${effectiveTerm}yr`, effectiveLenderType
      ]];
      const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "mortgage-calculation.csv";
      a.click();
      URL.revokeObjectURL(url);
    }
  }, [viewMode, scenarios, combinedIncome, maxMortgage, maxPurchasePrice, monthlyPayment, totalInterest, effectiveRate, effectiveTerm, effectiveLenderType]);

  return (
    <div className="flex flex-col gap-10">
      {/* Header with view mode tabs */}
      <div className="flex items-center gap-4 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
        </div>
        <div className="flex-1">
          <h2 className="font-serif text-xl text-primary">Mortgage Affordability Calculator</h2>
          <p className="text-xs text-secondary">Calculate how much you can borrow and affordability comparison</p>
        </div>
        <div className="flex bg-primary/5 rounded-lg p-1 gap-1">
          {([["single", "Single"], ["compare", "Compare"], ["scenarios", "Scenarios"]] as [ViewMode, string][]).map(([mode, label]) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-all ${viewMode === mode ? "bg-primary text-white" : "text-primary hover:bg-primary/10"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Estimate Toggle */}
      {viewMode === "single" && (
        <div className="flex items-center gap-4 p-4 bg-surface border border-primary/20 rounded-card hover:border-primary/30 transition-colors animate-slide-up" style={{ animationDelay: '50ms' }}>
          <button
            onClick={() => setQuickEstimate(!quickEstimate)}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 ${quickEstimate ? 'bg-primary shadow-sm' : 'bg-primary/20'}`}
            aria-label="Toggle quick estimate mode"
          >
            <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${quickEstimate ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
          <div className="flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`text-primary transition-colors ${quickEstimate ? 'text-primary' : 'text-primary/50'}`}>
              <circle cx="12" cy="12" r="10"/>
              <path d="M12 6v6l4 2"/>
            </svg>
            <div>
              <p className="text-sm font-semibold text-primary">Quick Estimate</p>
              <p className="text-xs text-secondary">Uses typical defaults (4.5% rate, 25-year term) for a faster calculation</p>
            </div>
          </div>
        </div>
      )}

      {viewMode === "single" && (
        <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
          <div className="flex flex-col gap-6">
            <div className="animate-slide-up" style={{ animationDelay: '0ms' }}>
              <InputField
                label="Your annual gross income"
                prefix="£"
                value={annualIncome.toString()}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  setAnnualIncome(clampNumber(Number(raw) || 0, 0, 10_000_000));
                }}
              />
            </div>
            <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
              <InputField
                label="Partner's annual gross income (optional)"
                prefix="£"
                value={partnerIncome > 0 ? partnerIncome.toString() : ""}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  setPartnerIncome(clampNumber(Number(raw) || 0, 0, 10_000_000));
                }}
              />
            </div>
            <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
              <InputField
                label="Available deposit"
                prefix="£"
                value={deposit.toString()}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  setDeposit(clampNumber(Number(raw) || 0, 0, 10_000_000));
                }}
              />
            </div>
            {!quickEstimate && (
              <>
                <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
                  <SliderInput
                    label="Mortgage interest rate"
                    value={rate}
                    onChange={setRate}
                    min={1}
                    max={10}
                    step={0.1}
                    formatValue={(v) => `${v}%`}
                  />
                </div>
                <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
                  <SliderInput
                    label="Mortgage term"
                    value={termYears}
                    onChange={setTermYears}
                    min={5}
                    max={35}
                    step={5}
                    formatValue={(v) => `${v} years`}
                  />
                </div>
                <div className="animate-slide-up" style={{ animationDelay: '250ms' }}>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-primary">Lender type</span>
                    <select
                      value={lenderType}
                      onChange={(e) => setLenderType(e.target.value as LenderType)}
                      className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary hover:border-primary/40 transition-colors"
                    >
                      <option value="standard">Standard (4.5× max)</option>
                      <option value="high_street">High street bank (5× possible)</option>
                      <option value="specialist">Specialist lender (5.5× possible)</option>
                    </select>
                  </div>
                </div>
              </>
            )}
            {quickEstimate && (
              <div className="animate-slide-up p-3 bg-primary/5 border border-primary/10 rounded-card hover:bg-primary/10 transition-colors" style={{ animationDelay: '200ms' }}>
                <p className="text-xs text-secondary">
                  <span className="font-semibold text-primary">Quick mode active:</span> Rate 4.5%, Term 25 years, Standard lender
                </p>
              </div>
            )}

            {/* Save/Load Scenario */}
            <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-4" style={{ animationDelay: '300ms' }}>
              <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">Saved Scenarios</p>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  placeholder="Scenario name..."
                  className="flex-1 px-2 py-1.5 text-xs border border-primary/20 rounded bg-surface"
                />
                <button onClick={saveScenario} className="px-3 py-1.5 text-xs bg-primary text-white rounded hover:bg-primary/90">
                  Save
                </button>
              </div>
              {savedScenarios.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {savedScenarios.map((s) => (
                    <button
                      key={s.name}
                      onClick={() => loadScenario(s)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-primary/10 rounded hover:bg-primary/20"
                    >
                      {s.name}
                      <span onClick={(e) => { e.stopPropagation(); deleteScenario(s.name); }} className="text-primary/50 hover:text-primary ml-1">×</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-secondary">No saved scenarios</p>
              )}
            </div>

            {/* Educational content */}
            <div className="animate-slide-up bg-blue-50 border border-blue-300 rounded-card p-4" style={{ animationDelay: '350ms' }}>
              <div className="flex items-start gap-2">
                <svg className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 16v-4M12 8h.01"/>
                </svg>
                <div className="text-xs text-blue-800 space-y-1">
                  <p><strong>Affordability explained:</strong> Lenders calculate how much you can borrow based on income multiples (typically 4-5.5x). They also check if mortgage payments exceed 30% of your gross monthly income.</p>
                  <p className="mt-2"><strong>Deposit matters:</strong> A larger deposit means a smaller loan-to-value (LTV) ratio, which can secure better interest rates and avoid lender stress test requirements.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:sticky lg:top-8 flex flex-col gap-4">
            <div className="animate-slide-up" style={{ animationDelay: '0ms' }}>
              <ResultCard
                label="Max Mortgage"
                value={formatGBP(Math.round(maxMortgage))}
                sublabel={`at ${maxMultiplier}x combined income (${formatGBP(combinedIncome)}/yr)`}
                variant="primary"
              />
            </div>

            <div className="animate-slide-up rounded-card border-l-4 border-l-primary border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-sm transition-all" style={{ animationDelay: '100ms' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
                    <polyline points="9 22 9 12 15 12 15 22"/>
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">What This Means</p>
                </div>
                <button onClick={exportCSV} className="text-xs text-primary hover:text-primary/70 flex items-center gap-1">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                  </svg>
                  CSV
                </button>
              </div>
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-secondary">Max purchase price</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(maxPurchasePrice))}</span>
              </div>
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-secondary">Monthly payment</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(monthlyPayment)}</span>
              </div>
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-secondary">Income spent on mortgage</span>
                <span className="text-sm font-semibold tabular-nums" style={{ color: incomeSpentPercent > 30 ? "#C0392B" : "#4A7C59" }}>
                  {incomeSpentPercent.toFixed(1)}%
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-secondary">Total interest paid</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">{formatGBP(Math.round(totalInterest))}</span>
              </div>
            </div>

            <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:border-primary/30 transition-colors" style={{ animationDelay: '150ms' }}>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Income Multiple Comparison</p>
              {([5.5, 5, 4.5, 4, 3.5, 3] as number[]).map((mult) => {
                const mortgage = combinedIncome * mult;
                const monthly = calcMonthlyPayment(mortgage, effectiveRate, effectiveTerm);
                const affordable = monthlyGross > 0 && Number.isFinite(monthly / monthlyGross) ? (monthly / monthlyGross) <= 0.30 : false;
                return (
                  <div key={mult} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                    <span className="text-sm text-secondary">{mult}x income</span>
                    <div className="text-right">
                      <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(mortgage))}</span>
                      <span className={`text-xs ml-2 ${affordable ? "text-green-600" : "text-amber-600"}`}>
                        {formatGBP2(monthly)}/mo
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Interest chart */}
            {maxMortgage > 0 && (
              <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-5 hover:border-primary/30 transition-colors" style={{ animationDelay: '200ms' }}>
                <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">Payment Breakdown Over Time</p>
                <MortgageChart principal={maxMortgage} rate={effectiveRate} years={effectiveTerm} />
                <div className="flex justify-between mt-2 text-xs text-secondary">
                  <span>Year 0</span>
                  <span>Year {effectiveTerm}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === "compare" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Scenario A */}
          <div className="flex flex-col gap-5 rounded-card border border-primary/20 bg-surface p-6">
            <h3 className="font-serif text-lg text-primary">Scenario A</h3>
            <InputField
              label="Annual income"
              prefix="£"
              value={annualIncome.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setAnnualIncome(clampNumber(Number(raw) || 0, 0, 10_000_000));
              }}
            />
            <InputField
              label="Partner income"
              prefix="£"
              value={partnerIncome > 0 ? partnerIncome.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setPartnerIncome(clampNumber(Number(raw) || 0, 0, 10_000_000));
              }}
            />
            <InputField
              label="Deposit"
              prefix="£"
              value={deposit.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setDeposit(clampNumber(Number(raw) || 0, 0, 10_000_000));
              }}
            />
            <SliderInput
              label="Interest rate"
              value={rate}
              onChange={setRate}
              min={1}
              max={10}
              step={0.1}
              formatValue={(v) => `${v}%`}
            />
            <SliderInput
              label="Term"
              value={termYears}
              onChange={setTermYears}
              min={5}
              max={35}
              step={5}
              formatValue={(v) => `${v} years`}
            />

            <div className="border-t border-primary/10 pt-4 mt-2">
              <ResultCard
                label="Max Mortgage"
                value={formatGBP(Math.round(maxMortgage))}
                sublabel={`${formatGBP2(monthlyPayment)}/mo, ${formatGBP(Math.round(totalInterest))} total interest`}
                variant="primary"
              />
            </div>
          </div>

          {/* Right: Scenario B */}
          <div className="flex flex-col gap-5 rounded-card border border-primary/20 bg-surface p-6">
            <h3 className="font-serif text-lg text-primary">Scenario B</h3>
            <InputField
              label="Annual income"
              prefix="£"
              value={compareAnnualIncome.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setCompareAnnualIncome(clampNumber(Number(raw) || 0, 0, 10_000_000));
              }}
            />
            <InputField
              label="Partner income"
              prefix="£"
              value={comparePartnerIncome > 0 ? comparePartnerIncome.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setComparePartnerIncome(clampNumber(Number(raw) || 0, 0, 10_000_000));
              }}
            />
            <InputField
              label="Deposit"
              prefix="£"
              value={compareDeposit.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setCompareDeposit(clampNumber(Number(raw) || 0, 0, 10_000_000));
              }}
            />
            <SliderInput
              label="Interest rate"
              value={compareRate}
              onChange={setCompareRate}
              min={1}
              max={10}
              step={0.1}
              formatValue={(v) => `${v}%`}
            />
            <SliderInput
              label="Term"
              value={compareTermYears}
              onChange={setCompareTermYears}
              min={5}
              max={35}
              step={5}
              formatValue={(v) => `${v} years`}
            />

            <div className="border-t border-primary/10 pt-4 mt-2">
              <ResultCard
                label="Max Mortgage"
                value={formatGBP(Math.round(compareMaxMortgage))}
                sublabel={`${formatGBP2(compareMonthlyPayment)}/mo, ${formatGBP(Math.round(compareTotalInterest))} total interest`}
                variant="primary"
              />
            </div>
          </div>

          {/* Comparison summary */}
          <div className="lg:col-span-2 rounded-card border border-primary/20 bg-surface p-6">
            <h3 className="font-serif text-lg text-primary mb-4">Comparison Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <p className="text-xs text-secondary mb-1">Mortgage Difference</p>
                <p className={`font-serif text-xl font-bold ${compareMaxMortgage > maxMortgage ? "text-green-700" : "text-red-600"}`}>
                  {compareMaxMortgage > maxMortgage ? "+" : ""}{formatGBP(Math.round(compareMaxMortgage - maxMortgage))}
                </p>
              </div>
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <p className="text-xs text-secondary mb-1">Monthly Difference</p>
                <p className={`font-serif text-xl font-bold ${compareMonthlyPayment < monthlyPayment ? "text-green-700" : "text-red-600"}`}>
                  {compareMonthlyPayment < monthlyPayment ? "+" : ""}{formatGBP2(compareMonthlyPayment - monthlyPayment)}
                </p>
              </div>
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <p className="text-xs text-secondary mb-1">Total Interest Difference</p>
                <p className={`font-serif text-xl font-bold ${compareTotalInterest < totalInterest ? "text-green-700" : "text-red-600"}`}>
                  {compareTotalInterest < totalInterest ? "+" : ""}{formatGBP(Math.round(compareTotalInterest - totalInterest))}
                </p>
              </div>
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <p className="text-xs text-secondary mb-1">Better Option</p>
                <p className="font-serif text-xl font-bold text-primary">
                  {compareTotalInterest < totalInterest && compareMonthlyPayment < monthlyPayment ? "B" : "A"}
                </p>
              </div>
            </div>
            <button onClick={exportCSV} className="mt-4 w-full px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center justify-center gap-2">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
              </svg>
              Export Comparison to CSV
            </button>
          </div>
        </div>
      )}

      {viewMode === "scenarios" && (
        <div className="flex flex-col gap-8">
          {/* Scenario cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(["pessimistic", "expected", "optimistic"] as const).map((type) => {
              const s = scenarios[type];
              const combined = s.annualIncome + s.partnerIncome;
              const mult = LENDER_MULTIPLIERS[s.lenderType];
              const mortgage = combined * mult;
              const purchasePrice = mortgage + s.deposit;
              const monthly = calcMonthlyPayment(mortgage, s.rate, s.termYears);
              const totalInt = calcTotalInterest(mortgage, s.rate, s.termYears);
              const isCurrent = type === "expected";

              return (
                <div
                  key={type}
                  className={`rounded-card border p-6 flex flex-col gap-4 transition-all ${isCurrent ? "border-primary/40 bg-primary/5" : "border-primary/20 bg-surface hover:border-primary/30"}`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg text-primary capitalize">{type}</h3>
                    {isCurrent && <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded">Current</span>}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <InputField
                      label="Income"
                      prefix="£"
                      value={s.annualIncome.toString()}
                      onChange={(v) => {
                        const raw = v.replace(/[^0-9]/g, "");
                        setScenarios(prev => ({ ...prev, [type]: { ...prev[type], annualIncome: Number(raw) || 0 } }));
                      }}
                    />
                    <InputField
                      label="Partner"
                      prefix="£"
                      value={s.partnerIncome.toString()}
                      onChange={(v) => {
                        const raw = v.replace(/[^0-9]/g, "");
                        setScenarios(prev => ({ ...prev, [type]: { ...prev[type], partnerIncome: Number(raw) || 0 } }));
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <InputField
                      label="Deposit"
                      prefix="£"
                      value={s.deposit.toString()}
                      onChange={(v) => {
                        const raw = v.replace(/[^0-9]/g, "");
                        setScenarios(prev => ({ ...prev, [type]: { ...prev[type], deposit: Number(raw) || 0 } }));
                      }}
                    />
                    <SliderInput
                      label="Rate"
                      value={s.rate}
                      onChange={(v) => setScenarios(prev => ({ ...prev, [type]: { ...prev[type], rate: v } }))}
                      min={1}
                      max={10}
                      step={0.1}
                      formatValue={(v) => `${v}%`}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-primary">Lender</span>
                    <select
                      value={s.lenderType}
                      onChange={(e) => setScenarios(prev => ({ ...prev, [type]: { ...prev[type], lenderType: e.target.value as LenderType } }))}
                      className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary"
                    >
                      <option value="standard">Standard (4.5x)</option>
                      <option value="high_street">High street (5x)</option>
                      <option value="specialist">Specialist (5.5x)</option>
                    </select>
                  </div>

                  <SliderInput
                    label="Term"
                    value={s.termYears}
                    onChange={(v) => setScenarios(prev => ({ ...prev, [type]: { ...prev[type], termYears: v } }))}
                    min={5}
                    max={35}
                    step={5}
                    formatValue={(v) => `${v} years`}
                  />

                  <ResultCard
                    label="Max Mortgage"
                    value={formatGBP(Math.round(mortgage))}
                    sublabel={`${formatGBP2(monthly)}/mo, ${formatGBP(Math.round(totalInt))} interest`}
                    variant={isCurrent ? "primary" : "neutral"}
                  />

                  {/* Mini chart */}
                  {mortgage > 0 && (
                    <div className="border-t border-primary/10 pt-3">
                      <MortgageChart principal={mortgage} rate={s.rate} years={s.termYears} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-center">
            <button onClick={exportCSV} className="px-4 py-2.5 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center justify-center gap-2">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
              </svg>
              Export Scenarios to CSV
            </button>
          </div>

          {/* Scenario comparison table */}
          <div className="rounded-card border border-primary/20 bg-surface p-6 overflow-x-auto">
            <h3 className="font-serif text-lg text-primary mb-4">Scenario Comparison</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-primary/5">
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Scenario</th>
                  <th className="text-right px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Combined Income</th>
                  <th className="text-right px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Max Mortgage</th>
                  <th className="text-right px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Purchase Price</th>
                  <th className="text-right px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Monthly</th>
                  <th className="text-right px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Total Interest</th>
                  <th className="text-right px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Rate</th>
                  <th className="text-right px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Term</th>
                </tr>
              </thead>
              <tbody>
                {(["pessimistic", "expected", "optimistic"] as const).map((type) => {
                  const s = scenarios[type];
                  const combined = s.annualIncome + s.partnerIncome;
                  const mult = LENDER_MULTIPLIERS[s.lenderType];
                  const mortgage = combined * mult;
                  const purchasePrice = mortgage + s.deposit;
                  const monthly = calcMonthlyPayment(mortgage, s.rate, s.termYears);
                  const totalInt = calcTotalInterest(mortgage, s.rate, s.termYears);
                  return (
                    <tr key={type} className="border-t border-primary/10">
                      <td className="px-4 py-3 font-medium text-primary capitalize">{type}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-secondary">{formatGBP(combined)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-secondary">{formatGBP(Math.round(mortgage))}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-secondary">{formatGBP(Math.round(purchasePrice))}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-secondary">{formatGBP2(monthly)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-red-600">{formatGBP(Math.round(totalInt))}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-secondary">{s.rate}%</td>
                      <td className="px-4 py-3 text-right tabular-nums text-secondary">{s.termYears}yr</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
