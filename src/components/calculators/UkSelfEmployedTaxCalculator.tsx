"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { LazyTaxBreakdownChart } from "@/components/lazy-components";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeIncomeTax } from "@/lib/uk-tax-engine";
import { TRADING_ALLOWANCE, CLASS4_NI_BANDS, CLASS2_NI_RATES } from "@/lib/uk-tax-data";
import { validateCurrency } from "@/lib/validation";

// Quarterly payment due dates (tax year 2026-27)
const QUARTERLY_DUE_DATES = [
  { q: "Q1", due: "14 Jan 2026" },
  { q: "Q2", due: "31 Jul 2026" },
  { q: "Q3", due: "31 Oct 2026" },
  { q: "Q4", due: "31 Jan 2027" },
] as const;

type ViewMode = "single" | "comparison" | "scenarios" | "saved";

// Saved scenario type
interface SavedScenario {
  id: string;
  name: string;
  turnover: number;
  expenses: number;
  timestamp: number;
}

// Local storage key
const STORAGE_KEY = "hustlecalc-selfemployed-scenarios";

interface SelfEmployedTaxResult {
  tradingProfit: number;
  netProfit: number;
  class2Annual: number;
  class4Total: number;
  incomeTax: number;
  totalTax: number;
  netAfterTax: number;
  quarterly: number;
  isZeroProfit: boolean;
}

// Scenario result for analysis
interface ScenarioResult {
  label: string;
  turnover: number;
  expenses: number;
  result: SelfEmployedTaxResult;
}

function computeSelfEmployedTax(turnover: number, expenses: number, incomeTaxOverride?: number): SelfEmployedTaxResult {
  // Guard against non-finite values
  if (!Number.isFinite(turnover) || !Number.isFinite(expenses)) {
    return {
      tradingProfit: 0,
      netProfit: 0,
      class2Annual: 0,
      class4Total: 0,
      incomeTax: 0,
      totalTax: 0,
      netAfterTax: 0,
      quarterly: 0,
      isZeroProfit: true,
    };
  }

  // Validate and clamp inputs
  const validTurnover = validateCurrency(turnover);
  const validExpenses = validateCurrency(expenses);

  const tradingProfit = Math.max(0, validTurnover - validExpenses);
  const netProfit = Math.max(0, tradingProfit - TRADING_ALLOWANCE);
  const isZeroProfit = netProfit <= 0;

  // Class 2: flat rate per week if trading profit >= Small Profits Limit (£6,725, frozen 2024-25 to 2026-27)
  // Class 2 is assessed on trading profit before the trading allowance deduction
  // Unlike Class 4, Class 2 uses a separate Small Profits Limit threshold
  const class2Annual = tradingProfit >= CLASS2_NI_RATES.smallProfitsLimit
    ? CLASS2_NI_RATES.weeklyRate * 52
    : 0;

  // Class 4 NIC 2026-27: main rate and thresholds from CLASS4_NI_BANDS (uk-tax-data)
  const class4FirstBand = Math.min(
    Math.max(0, netProfit - CLASS4_NI_BANDS.lowerProfitLimit),
    CLASS4_NI_BANDS.upperProfitLimit - CLASS4_NI_BANDS.lowerProfitLimit
  );
  const class4SecondBand = Math.max(0, netProfit - CLASS4_NI_BANDS.upperProfitLimit);
  const class4Total = class4FirstBand * CLASS4_NI_BANDS.mainRate + class4SecondBand * CLASS4_NI_BANDS.additionalRate;

  // Income tax on net profit
  const incomeTax = isZeroProfit ? 0 : (incomeTaxOverride ?? computeIncomeTax(netProfit, "england"));
  const totalTax = class2Annual + class4Total + incomeTax;
  const netAfterTax = netProfit - totalTax;
  const quarterly = totalTax / 4;

  return {
    tradingProfit,
    netProfit,
    class2Annual,
    class4Total,
    incomeTax,
    totalTax,
    netAfterTax,
    quarterly,
    isZeroProfit,
  };
}

const VIEW_MODES = ["single", "comparison", "scenarios", "saved"] as const;
type ViewModeKey = typeof VIEW_MODES[number];

const profitLossItems = [
  { label: "Turnover", valueKey: "turnover" as const, prefix: "" },
  { label: "Expenses", valueKey: "expenses" as const, prefix: "-", isExpense: true },
  { label: "Trading profit", valueKey: "tradingProfit" as const, prefix: "" },
  { label: "Trading allowance", valueKey: "tradingAllowance" as const, prefix: "-", isAllowance: true },
] as const;

const taxBreakdownItems = [
  { label: `Class 2 NIC (flat £${CLASS2_NI_RATES.weeklyRate.toFixed(2)}/wk)`, valueKey: "class2Annual" as const },
  { label: `Class 4 NIC (${CLASS4_NI_BANDS.mainRate * 100}% + ${CLASS4_NI_BANDS.additionalRate * 100}%)`, valueKey: "class4Total" as const },
  { label: "Income tax", valueKey: "incomeTax" as const },
] as const;

export function UkSelfEmployedTaxCalculator() {
  const [turnover, setTurnover] = useState(60000);
  const [expenses, setExpenses] = useState(10000);
  const [viewMode, setViewMode] = useState<ViewMode>("single");
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);
  const [scenarioName, setScenarioName] = useState("");

  // Load saved scenarios from localStorage with validation
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          // Validate each scenario has required fields with proper types
          const validated = parsed.filter((s): s is SavedScenario =>
            typeof s === "object" &&
            s !== null &&
            typeof s.id === "string" &&
            typeof s.name === "string" &&
            typeof s.turnover === "number" &&
            Number.isFinite(s.turnover) &&
            s.turnover >= 0 &&
            typeof s.expenses === "number" &&
            Number.isFinite(s.expenses) &&
            s.expenses >= 0 &&
            typeof s.timestamp === "number"
          );
          setSavedScenarios(validated);
        }
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  // Save scenarios to localStorage
  const persistScenarios = useCallback((scenarios: SavedScenario[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scenarios));
      setSavedScenarios(scenarios);
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const result = useMemo(() => computeSelfEmployedTax(turnover, expenses), [turnover, expenses]);

  // Save current scenario
  const handleSaveScenario = useCallback(() => {
    if (!scenarioName.trim()) return;
    const newScenario: SavedScenario = {
      id: Date.now().toString(),
      name: scenarioName.trim(),
      turnover,
      expenses,
      timestamp: Date.now(),
    };
    persistScenarios([...savedScenarios, newScenario]);
    setScenarioName("");
  }, [scenarioName, turnover, expenses, savedScenarios, persistScenarios]);

  // Load a saved scenario
  const handleLoadScenario = useCallback((scenario: SavedScenario) => {
    setTurnover(scenario.turnover);
    setExpenses(scenario.expenses);
    setViewMode("single");
  }, []);

  // Delete a saved scenario
  const handleDeleteScenario = useCallback((id: string) => {
    const updated = savedScenarios.filter((s) => s.id !== id);
    persistScenarios(updated);
  }, [savedScenarios, persistScenarios]);

  // Best/Worst/Expected scenario analysis
  const scenarioAnalysis = useMemo((): ScenarioResult[] => {
    const expenseVariance = Math.max(turnover * 0.1, 2000); // 10% or £2000 variance
    const scenarios = [
      {
        label: "Conservative (Higher Expenses)",
        turnover,
        expenses: Math.min(turnover, expenses + expenseVariance),
      },
      {
        label: "Expected",
        turnover,
        expenses,
      },
      {
        label: "Optimistic (Lower Expenses)",
        turnover,
        expenses: Math.max(0, expenses - expenseVariance),
      },
    ];
    return scenarios.map((s) => ({
      ...s,
      result: computeSelfEmployedTax(s.turnover, s.expenses),
    }));
  }, [turnover, expenses]);

  // Compare scenario: expenses at 50% of current
  const compareScenario = useMemo(() => {
    const compareExpenses = Math.max(0, Math.floor(expenses * 0.5));
    return {
      expenses: compareExpenses,
      result: computeSelfEmployedTax(turnover, compareExpenses),
    };
  }, [turnover, expenses]);

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M21 4H3a1 1 0 00-1 1v14a1 1 0 001 1h18a1 1 0 001-1V5a1 1 0 00-1-1z"/>
            <path d="M1 10h22"/>
            <path d="M12 3v4M8 5l2 2M16 5l-2 2"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Self-Employment</p>
            <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Self-Employed Tax Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Estimate your income tax and National Insurance as a sole trader</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <>
      <InputField
        label="Annual turnover"
        prefix="£"
        value={turnover.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9]/g, "");
          setTurnover(Number(raw) || 0);
        }}
        helper="Total income before any deductions"
      />
      <InputField
        label="Allowable expenses"
        prefix="£"
        value={expenses.toString()}
        onChange={(v) => {
          const raw = v.replace(/[^0-9]/g, "");
          setExpenses(Number(raw) || 0);
        }}
        helper={`Equipment, travel, home office, professional costs. Or use £${TRADING_ALLOWANCE.toLocaleString()} trading allowance`}
      />
      <div className="bg-gradient-to-r from-[var(--color-primary)]/5 to-[var(--color-accent)]/5 border border-[var(--color-primary)]/20 rounded-card p-4 hover:border-[var(--color-primary)]/30 hover:shadow-md hover:shadow-[var(--color-primary)]/5 transition-all duration-200">
        <div className="flex items-center gap-2 mb-1">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 8v4M12 16h.01"/>
          </svg>
          <p className="text-xs text-[var(--color-text-primary)] font-medium">Trading Allowance</p>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          The first £{TRADING_ALLOWANCE.toLocaleString()} of expenses is tax-free. Your taxable profit is {formatGBP(Math.round(result.netProfit))}.
        </p>
      </div>

      {/* Save Scenario Section */}
      <div className="bg-[var(--color-success)]/10 border border-[var(--color-success)]/30 rounded-card p-4">
        <div className="flex items-center gap-2 mb-2">
          <svg className="w-4 h-4 text-[var(--color-success)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/>
            <polyline points="17 21 17 13 7 13 7 21"/>
            <polyline points="7 3 7 8 15 8"/>
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-success)] font-semibold">Save Scenario</p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={scenarioName}
            onChange={(e) => setScenarioName(e.target.value)}
            placeholder="e.g., Year 1, Client A..."
            className="flex-1 px-3 py-2 text-sm border border-[var(--color-success)]/40 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-success)] focus-visible:border-transparent"
          />
          <button type="button"
            onClick={handleSaveScenario}
            disabled={!scenarioName.trim()}
            className="px-4 py-2 bg-[var(--color-success)] text-white text-sm font-medium rounded-lg hover:bg-[var(--color-success)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Save
          </button>
        </div>
        <p className="text-xs text-[var(--color-success)] mt-2">Save your current inputs to compare later</p>
      </div>
    </>
  );

  const profitLossValues = {
    turnover,
    expenses,
    tradingProfit: result.tradingProfit,
    tradingAllowance: TRADING_ALLOWANCE,
  } as const;

  const right = (
    <>
      <ResultCard
        label="Monthly Take-Home"
        value={result.isZeroProfit ? "£0" : formatGBP2(result.netAfterTax / 12)}
        sublabel={result.isZeroProfit ? "No taxable profit" : `Quarterly payment: ${formatGBP2(result.quarterly)}`}
        variant={result.isZeroProfit ? "neutral" : "primary"}
      />

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/30 hover:shadow-md hover:shadow-[var(--color-primary)]/5 transition-all duration-200">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-[var(--color-text-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Profit & Loss</p>
        </div>
        {profitLossItems.map((item) => (
          <div key={item.label} className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded">
            <span className="text-sm text-[var(--color-text-secondary)]">{item.label}</span>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
              {item.prefix}{formatGBP(profitLossValues[item.valueKey as keyof typeof profitLossValues] as number)}
            </span>
          </div>
        ))}
        <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">Taxable profit</span>
          <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">{formatGBP(Math.round(result.netProfit))}</span>
        </div>
      </div>

      <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-5 flex flex-col gap-3 hover:border-[var(--color-accent)]/50 hover:shadow-md hover:shadow-[var(--color-accent)]/5 transition-all duration-200">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-[var(--color-accent)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium">Tax Breakdown</p>
        </div>
        {taxBreakdownItems.map((item) => (
          <div key={item.label} className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-[var(--color-accent)]/10 -mx-2 px-2 py-1.5 rounded">
            <span className="text-sm text-[var(--color-text-secondary)]">{item.label}</span>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP(Math.round(result[item.valueKey as keyof SelfEmployedTaxResult] as number))}</span>
          </div>
        ))}
        <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-[var(--color-accent)]/10 -mx-2 px-2 py-1.5 rounded">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">Total tax</span>
          <span className="text-sm font-bold text-[var(--color-error)] tabular-nums">{formatGBP(Math.round(result.totalTax))}</span>
        </div>
      </div>

      {viewMode === "single" && (
        <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/30 hover:shadow-md hover:shadow-[var(--color-primary)]/5 transition-all duration-200">
          <LazyTaxBreakdownChart
            data={{
              incomeTax: result.incomeTax,
              nationalInsurance: result.class2Annual + result.class4Total,
              studentLoan: 0,
              pension: 0,
              netAnnual: result.netAfterTax,
            }}
            grossAnnual={result.netProfit}
          />
        </div>
      )}

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] via-[var(--color-primary)]/5 to-[var(--color-accent)]/5 p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/30 hover:shadow-lg hover:shadow-[var(--color-primary)]/10 transition-all duration-300">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-[var(--color-text-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Quarterly Payments</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {QUARTERLY_DUE_DATES.map(({ q, due }) => (
            <div key={q as string} className="flex items-center gap-2 bg-[var(--color-primary)]/5 px-3 py-2 rounded-lg hover:bg-[var(--color-primary)]/10 hover:scale-[1.02] active:scale-[0.98] transition-all duration-150 cursor-default">
              <span className="text-xs font-bold text-[var(--color-text-primary)] bg-[var(--color-primary)]/20 px-1.5 py-0.5 rounded">{q}</span>
              <span className="text-xs text-[var(--color-text-secondary)]">{due}</span>
              <span className="ml-auto text-xs font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP2(result.quarterly)}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] text-center pt-2 border-t border-[var(--color-primary)]/10">
          Pay via HMRC Self Assessment portal
        </p>
      </div>
    </>
  );

  return (
    <>
      <CalculatorActions calculatorName="UK Self-Employed Tax Calculator" resultsSummary={`Turnover: £${turnover.toLocaleString()} | Expenses: £${expenses.toLocaleString()} | Net: ${formatGBP2(result.netAfterTax / 12)}/mo | Tax: ${formatGBP(Math.round(result.totalTax))}/yr`} />
      <CalculatorShell
        header={header}
        left={left}
        right={right}
      />

      {/* View Mode Selector */}
      <div className="flex items-center gap-2 bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-lg p-1">
        {VIEW_MODES.map((mode) => (
          <button type="button"
            key={mode}
            onClick={() => setViewMode(mode)}
            className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-all ${
              viewMode === mode
                ? "bg-[var(--color-primary)] text-white shadow-sm"
                : "text-[var(--color-text-primary)] hover:bg-[var(--color-primary)]/10"
            }`}
          >
            {mode === "single" ? "Single" : mode === "comparison" ? "Compare" : mode === "scenarios" ? "Scenarios" : "Saved"}
          </button>
        ))}
      </div>

      {/* Comparison View */}
      {viewMode === "comparison" && (
        <div className="rounded-card border border-[var(--color-info)]/30 bg-[var(--color-info)]/5 p-6">
          <div className="flex items-center gap-2 mb-4">
            <svg className="w-5 h-5 text-[var(--color-info)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M16 3h5v5M8 3H3v5M3 16v5h5M21 16v5h-5M12 3v18M3 12h18" />
            </svg>
            <h3 className="text-sm font-semibold text-[var(--color-info)]">Scenario Comparison</h3>
          </div>
          <p className="text-xs text-[var(--color-info)] mb-4">Compare your current expenses vs. 50% of current expenses</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Current Scenario */}
            <div className="bg-white rounded-lg p-4 border border-[var(--color-info)]/20">
              <p className="text-xs font-bold text-[var(--color-text-primary)] mb-3">Current ({formatGBP(expenses)} expenses)</p>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-xs text-[var(--color-text-secondary)]">Taxable Profit</span>
                  <span className="text-xs font-semibold text-[var(--color-text-primary)]">{formatGBP(Math.round(result.netProfit))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-[var(--color-text-secondary)]">Total Tax</span>
                  <span className="text-xs font-semibold text-[var(--color-error)]">{formatGBP(Math.round(result.totalTax))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-[var(--color-text-secondary)]">Monthly Take-Home</span>
                  <span className="text-xs font-semibold text-[var(--color-success)]">{formatGBP2(result.netAfterTax / 12)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-[var(--color-text-secondary)]">Effective Tax Rate</span>
                  <span className="text-xs font-semibold text-[var(--color-text-primary)]">{result.netProfit > 0 ? ((result.totalTax / result.netProfit) * 100).toFixed(1) : 0}%</span>
                </div>
              </div>
            </div>
            {/* Compare Scenario */}
            <div className="bg-white rounded-lg p-4 border border-[var(--color-info)]/20">
              <p className="text-xs font-bold text-[var(--color-text-primary)] mb-3">Compare ({formatGBP(compareScenario.expenses)} expenses)</p>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-xs text-[var(--color-text-secondary)]">Taxable Profit</span>
                  <span className="text-xs font-semibold text-[var(--color-text-primary)]">{formatGBP(Math.round(compareScenario.result.netProfit))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-[var(--color-text-secondary)]">Total Tax</span>
                  <span className="text-xs font-semibold text-[var(--color-error)]">{formatGBP(Math.round(compareScenario.result.totalTax))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-[var(--color-text-secondary)]">Monthly Take-Home</span>
                  <span className="text-xs font-semibold text-[var(--color-success)]">{formatGBP2(compareScenario.result.netAfterTax / 12)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-[var(--color-text-secondary)]">Effective Tax Rate</span>
                  <span className="text-xs font-semibold text-[var(--color-text-primary)]">{compareScenario.result.netProfit > 0 ? ((compareScenario.result.totalTax / compareScenario.result.netProfit) * 100).toFixed(1) : 0}%</span>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 p-3 bg-[var(--color-info)]/10 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-[var(--color-info)]">Difference in Monthly Take-Home</span>
              <span className={`text-sm font-bold ${compareScenario.result.netAfterTax > result.netAfterTax ? 'text-[var(--color-success)]' : 'text-[var(--color-error)]'}`}>
                {compareScenario.result.netAfterTax > result.netAfterTax ? '+' : ''}{formatGBP2((compareScenario.result.netAfterTax - result.netAfterTax) / 12)}/month
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Scenarios View (Best/Worst/Expected) */}
      {viewMode === "scenarios" && (
        <div className="rounded-card border border-[var(--color-purple)]/20 bg-[var(--color-purple-50)] p-6">
          <div className="flex items-center gap-2 mb-4">
            <svg className="w-5 h-5 text-[var(--color-purple)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            <h3 className="text-sm font-semibold text-[var(--color-purple)]">Scenario Analysis</h3>
          </div>
          <p className="text-xs text-[var(--color-purple)] mb-4">Explore how expense variations affect your tax position</p>
          <div className="space-y-3">
            {scenarioAnalysis.map((scenario) => {
              const isConservative = scenario.label.includes("Conservative");
              const isOptimistic = scenario.label.includes("Optimistic");
              const bgClass = isConservative ? "bg-[var(--color-error)]/5 border-[var(--color-error)]/20" : isOptimistic ? "bg-[var(--color-success)]/5 border-[var(--color-success)]/20" : "bg-[var(--color-info)]/5 border-[var(--color-info)]/20";
              const textClass = isConservative ? "text-[var(--color-error)]" : isOptimistic ? "text-[var(--color-success)]" : "text-[var(--color-info)]";
              return (
                <div key={scenario.label} className={`rounded-lg p-4 border ${bgClass}`}>
                  <div className="flex items-center justify-between mb-3">
                    <p className={`text-xs font-bold ${textClass}`}>{scenario.label}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">Expenses: {formatGBP(scenario.expenses)}</p>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <p className="text-xs text-[var(--color-text-secondary)]">Taxable Profit</p>
                      <p className="text-sm font-semibold text-[var(--color-text-primary)]">{formatGBP(Math.round(scenario.result.netProfit))}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--color-text-secondary)]">Total Tax</p>
                      <p className="text-sm font-semibold text-[var(--color-error)]">{formatGBP(Math.round(scenario.result.totalTax))}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--color-text-secondary)]">Monthly Take-Home</p>
                      <p className={`text-sm font-semibold ${isOptimistic ? "text-[var(--color-success)]" : "text-[var(--color-text-primary)]"}`}>
                        {formatGBP2(scenario.result.netAfterTax / 12)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--color-text-secondary)]">Tax Rate</p>
                      <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                        {scenario.result.netProfit > 0 ? ((scenario.result.totalTax / scenario.result.netProfit) * 100).toFixed(1) : 0}%
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 p-3 bg-[var(--color-purple)]/10 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-[var(--color-purple)]">Range of Monthly Take-Home</span>
              <span className="text-sm font-bold text-[var(--color-text-primary)]">
                {formatGBP2(scenarioAnalysis[0].result.netAfterTax / 12)} — {formatGBP2(scenarioAnalysis[2].result.netAfterTax / 12)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Saved Scenarios View */}
      {viewMode === "saved" && (
        <div className="rounded-card border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/5 p-6">
          <div className="flex items-center gap-2 mb-4">
            <svg className="w-5 h-5 text-[var(--color-warning)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/>
              <polyline points="17 21 17 13 7 13 7 21"/>
              <polyline points="7 3 7 8 15 8"/>
            </svg>
            <h3 className="text-sm font-semibold text-[var(--color-warning)]">Saved Scenarios</h3>
          </div>
          {savedScenarios.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-[var(--color-text-secondary)] mb-2">No saved scenarios yet</p>
              <p className="text-xs text-[var(--color-text-secondary)]">Use the "Save Scenario" form above to save your calculations for later comparison</p>
            </div>
          ) : (
            <div className="space-y-3">
              {savedScenarios.map((scenario) => {
                const savedResult = computeSelfEmployedTax(scenario.turnover, scenario.expenses);
                return (
                  <div key={scenario.id} className="bg-white rounded-lg p-4 border border-[var(--color-warning)]/20">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="text-sm font-semibold text-[var(--color-text-primary)]">{scenario.name}</p>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                          {formatGBP(scenario.turnover)} turnover, {formatGBP(scenario.expenses)} expenses
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                          Saved {new Date(scenario.timestamp).toLocaleDateString()}
                        </p>
                      </div>
                      <button type="button"
                        onClick={() => handleDeleteScenario(scenario.id)}
                        className="text-[var(--color-error)]/70 hover:text-[var(--color-error)] p-1"
                        title="Delete scenario"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6"/>
                          <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                        </svg>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <p className="text-xs text-[var(--color-text-secondary)]">Net Profit</p>
                        <p className="text-sm font-semibold text-[var(--color-text-primary)]">{formatGBP(Math.round(savedResult.netProfit))}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--color-text-secondary)]">Total Tax</p>
                        <p className="text-sm font-semibold text-[var(--color-error)]">{formatGBP(Math.round(savedResult.totalTax))}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--color-text-secondary)]">Monthly</p>
                        <p className="text-sm font-semibold text-[var(--color-success)]">{formatGBP2(savedResult.netAfterTax / 12)}</p>
                      </div>
                    </div>
                    <button type="button"
                      onClick={() => handleLoadScenario(scenario)}
                      className="mt-3 w-full px-4 py-2 bg-[var(--color-primary)] text-white text-xs font-medium rounded-lg hover:bg-[var(--color-primary)]/90 transition-colors"
                    >
                      Load This Scenario
                    </button>
                  </div>
                );
              })}
              {savedScenarios.length > 0 && (
                <button type="button"
                  onClick={() => persistScenarios([])}
                  className="w-full mt-2 px-4 py-2 border border-[var(--color-error)]/30 text-[var(--color-error)] text-xs font-medium rounded-lg hover:bg-[var(--color-error)]/5 transition-colors"
                >
                  Clear All Saved Scenarios
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
