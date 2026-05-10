// src/components/calculators/UkVatCalculator.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { CalculatorShell } from "@/components/CalculatorShell";
import { formatGBP } from "@/lib/uk-tax-engine";

type VatMode = "add" | "remove";
type VatRateType = "standard" | "reduced" | "zero" | "custom";
type ViewMode = "single" | "compare" | "scenarios";

// UK VAT rates as of 2024-25
const VAT_RATES: Record<string, { rate: number; label: string; description: string }> = {
  standard: { rate: 20, label: "Standard (20%)", description: "Most goods and services" },
  reduced: { rate: 5, label: "Reduced rate (5%)", description: "Home energy, child car seats, etc." },
  zero: { rate: 0, label: "Zero rate (0%)", description: "Most food, books, children's clothing" },
};

// Historical UK VAT rates
const HISTORICAL_RATES = [
  { year: "1991-1993", rate: 17.5, note: "After introduction" },
  { year: "1993-2008", rate: 17.5, note: "Stable period" },
  { year: "2008-2009", rate: 15, note: "Temporary reduction during financial crisis" },
  { year: "2009-2011", rate: 17.5, note: "Return to standard rate" },
  { year: "2011-present", rate: 20, note: "Current standard rate" },
];

// VAT registration thresholds
const VAT_THRESHOLDS = [
  { year: "2024-25", threshold: 90000, asyncThreshold: 88000 },
  { year: "2023-24", threshold: 85000, asyncThreshold: 83000 },
  { year: "2022-23", threshold: 85000, asyncThreshold: 83000 },
];

interface VatScenario {
  name: string;
  amount: number;
  rateType: VatRateType;
  customRate: number;
}

interface SavedScenario {
  name: string;
  amount: number;
  rate: number;
  mode: VatMode;
}

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-GB').format(n);
}

export function UkVatCalculator() {
  const [mode, setMode] = useState<VatMode>("add");
  const [viewMode, setViewMode] = useState<ViewMode>("single");
  const [amount, setAmount] = useState(1000);
  const [rateType, setRateType] = useState<VatRateType>("standard");
  const [customRate, setCustomRate] = useState(20);

  // Comparison state
  const [compareAmount, setCompareAmount] = useState(1000);
  const [compareRateType, setCompareRateType] = useState<VatRateType>("standard");
  const [compareCustomRate, setCompareCustomRate] = useState(20);

  // Scenarios state
  const [scenarios, setScenarios] = useState<VatScenario[]>([
    { name: "Standard Rate", amount: 1000, rateType: "standard", customRate: 20 },
    { name: "Reduced Rate", amount: 1000, rateType: "reduced", customRate: 5 },
    { name: "Zero Rate", amount: 1000, rateType: "zero", customRate: 0 },
  ]);

  // Saved scenarios
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);
  const [scenarioName, setScenarioName] = useState("");

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("uk-vat-scenarios");
      if (saved) setSavedScenarios(JSON.parse(saved));
    } catch {}
  }, []);

  const effectiveRate = rateType === "custom" ? customRate : VAT_RATES[rateType]?.rate ?? 20;
  const compareEffectiveRate = compareRateType === "custom" ? compareCustomRate : VAT_RATES[compareRateType]?.rate ?? 20;

  // Calculate VAT
  const vatAmount = mode === "add" ? amount * (effectiveRate / 100) : amount - (amount / (1 + effectiveRate / 100));
  const grossAmount = mode === "add" ? amount + vatAmount : amount;
  const netAmount = mode === "add" ? amount : amount - vatAmount;

  const compareVatAmount = mode === "add" ? compareAmount * (compareEffectiveRate / 100) : compareAmount - (compareAmount / (1 + compareEffectiveRate / 100));
  const compareGrossAmount = mode === "add" ? compareAmount + compareVatAmount : compareAmount;
  const compareNetAmount = mode === "add" ? compareAmount : compareAmount - compareVatAmount;

  const saveScenario = useCallback(() => {
    if (!scenarioName.trim()) return;
    const newScenario: SavedScenario = {
      name: scenarioName,
      amount,
      rate: effectiveRate,
      mode,
    };
    const updated = [...savedScenarios, newScenario].slice(-5);
    setSavedScenarios(updated);
    try {
      localStorage.setItem("uk-vat-scenarios", JSON.stringify(updated));
    } catch {}
    setScenarioName("");
  }, [scenarioName, amount, effectiveRate, mode, savedScenarios]);

  const loadScenario = useCallback((scenario: SavedScenario) => {
    setAmount(scenario.amount);
    setMode(scenario.mode);
    if (scenario.rate === 20) setRateType("standard");
    else if (scenario.rate === 5) setRateType("reduced");
    else if (scenario.rate === 0) setRateType("zero");
    else {
      setRateType("custom");
      setCustomRate(scenario.rate);
    }
  }, []);

  const deleteScenario = useCallback((name: string) => {
    const updated = savedScenarios.filter(s => s.name !== name);
    setSavedScenarios(updated);
    try {
      localStorage.setItem("uk-vat-scenarios", JSON.stringify(updated));
    } catch {}
  }, [savedScenarios]);

  const exportCSV = useCallback(() => {
    const headers = ["Type", "Amount", "VAT Rate", "VAT Amount", "Net", "Gross"];
    const rows: string[][] = [];

    if (viewMode === "scenarios") {
      scenarios.forEach(s => {
        const rate = s.rateType === "custom" ? s.customRate : VAT_RATES[s.rateType]?.rate ?? 20;
        const vat = mode === "add" ? s.amount * (rate / 100) : s.amount - (s.amount / (1 + rate / 100));
        const gross = mode === "add" ? s.amount + vat : s.amount;
        const net = mode === "add" ? s.amount : s.amount - vat;
        rows.push([s.name, s.amount.toFixed(2), `${rate}%`, vat.toFixed(2), net.toFixed(2), gross.toFixed(2)]);
      });
    } else {
      rows.push([mode === "add" ? "Add VAT" : "Remove VAT", amount.toFixed(2), `${effectiveRate}%`, vatAmount.toFixed(2), netAmount.toFixed(2), grossAmount.toFixed(2)]);
    }

    const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vat-calculation.csv";
    a.click();
    URL.revokeObjectURL(url);
  }, [viewMode, scenarios, mode, amount, effectiveRate, vatAmount, netAmount, grossAmount]);

  const copyToClipboard = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
  }, []);

  // VAT Registration threshold calculation
  const [annualTurnover, setAnnualTurnover] = useState(80000);
  const taxableTurnover = annualTurnover;
  const monthsUntilThreshold = taxableTurnover > 0 ? Math.ceil(90000 / (taxableTurnover / 12)) : 12;
  const mustRegister = taxableTurnover >= 90000;
  const voluntaryRegistration = taxableTurnover > 0 && taxableTurnover < 90000;

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-amber-500/10 border border-primary/15 p-6 animate-fade-in-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute -top-8 -right-8 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
        <div className="absolute top-0 right-0 w-2 h-2 bg-amber-500/30 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center shadow-lg shadow-primary/20">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <rect x="2" y="4" width="20" height="16" rx="2"/>
              <path d="M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/>
              <path d="M6 20c0-3 3-5 6-5s6 2 6 5"/>
            </svg>
          </div>
          <div className="flex-1">
            <p className="text-xs uppercase tracking-widest text-secondary mb-1">Taxation</p>
            <h2 className="font-serif text-2xl text-primary mb-1">UK VAT Calculator</h2>
            <p className="text-sm text-secondary leading-relaxed">Add or remove VAT at standard, reduced, or zero rates</p>
          </div>
          <div className="flex bg-surface/80 backdrop-blur-sm rounded-lg p-1 gap-1 border border-primary/10">
            {([["single", "Single"], ["compare", "Compare"], ["scenarios", "Scenarios"]] as [ViewMode, string][]).map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-all ${viewMode === mode ? "bg-primary text-white shadow-md" : "text-primary hover:bg-primary/10"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mode toggle: Add or Remove VAT */}
      <div className="flex items-center gap-4 p-4 bg-gradient-to-br from-surface to-primary/5 border border-primary/20 rounded-2xl hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10 transition-all duration-300 animate-slide-up" style={{ animationDelay: '50ms' }}>
        <div className="flex bg-primary/10 rounded-lg p-1 gap-1">
          {([["add", "Add VAT"], ["remove", "Remove VAT"]] as [VatMode, string][]).map(([m, label]) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-4 py-2 text-sm font-medium rounded transition-all ${mode === m ? "bg-primary text-white shadow-md" : "text-primary hover:bg-primary/10"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-sm text-secondary">
          {mode === "add"
            ? "Calculate gross amount including VAT"
            : "Extract VAT from gross amount to find net"}
        </p>
      </div>

      {/* Section divider */}
      <div className="flex items-center gap-4 animate-slide-up" style={{ animationDelay: '75ms' }}>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        <span className="text-xs text-secondary/60 uppercase tracking-widest font-medium">Calculator</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      </div>

      {viewMode === "single" && (
        <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
          <div className="flex flex-col gap-6">
            <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
              <InputField
                label={mode === "add" ? "Net amount (excl. VAT)" : "Gross amount (incl. VAT)"}
                prefix="£"
                value={amount.toString()}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9.]/g, "");
                  setAmount(Number(raw) || 0);
                }}
              />
            </div>

            <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                    <circle cx="12" cy="7" r="4"/>
                  </svg>
                  <span className="text-sm font-medium text-primary">VAT Rate</span>
                </div>
                <select
                  value={rateType}
                  onChange={(e) => setRateType(e.target.value as VatRateType)}
                  className="w-full px-3 py-2.5 rounded-lg border border-primary/20 bg-surface text-sm text-primary hover:border-primary/40 transition-colors"
                >
                  {Object.entries(VAT_RATES).map(([key, val]) => (
                    <option key={key} value={key}>{val.label} — {val.description}</option>
                  ))}
                  <option value="custom">Custom rate...</option>
                </select>
              </div>
            </div>

            {rateType === "custom" && (
              <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
                <SliderInput
                  label="Custom VAT rate"
                  value={customRate}
                  onChange={setCustomRate}
                  min={0}
                  max={25}
                  step={0.5}
                  formatValue={(v) => `${v}%`}
                />
              </div>
            )}

            {/* Save/Load Scenario */}
            <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-4" style={{ animationDelay: '250ms' }}>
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

            {/* VAT Rate Reference */}
            <div className="animate-slide-up bg-blue-50 border border-blue-300 rounded-card p-4" style={{ animationDelay: '300ms' }}>
              <div className="flex items-start gap-2">
                <svg className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 16v-4M12 8h.01"/>
                </svg>
                <div className="text-xs text-blue-800 space-y-2">
                  <p><strong>VAT Rate Reference:</strong></p>
                  <ul className="list-disc list-inside space-y-1">
                    <li><strong>20% Standard</strong> — Most goods and services</li>
                    <li><strong>5% Reduced</strong> — Home energy, child car seats, some mobility aids</li>
                    <li><strong>0% Zero</strong> — Most food, books, children's clothing, public transport</li>
                  </ul>
                  <p>Some items are <strong>exempt</strong> from VAT (e.g., insurance, education, healthcare).</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:sticky lg:top-8 flex flex-col gap-4">
            <div className="animate-fade-in-up rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '0ms' }}>
              <ResultCard
                label={mode === "add" ? "Gross Amount (incl. VAT)" : "Net Amount (excl. VAT)"}
                value={formatGBP2(mode === "add" ? grossAmount : netAmount)}
                sublabel={`at ${effectiveRate}% VAT rate`}
                variant="primary"
              />
            </div>

            <div className="animate-slide-up rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10 hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '150ms' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="1" x2="12" y2="23"/>
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">VAT Breakdown</p>
                </div>
                <button onClick={exportCSV} className="text-xs text-primary hover:text-primary/70 flex items-center gap-1">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                  </svg>
                  CSV
                </button>
              </div>
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-secondary">{mode === "add" ? "Net amount" : "Gross amount"}</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(mode === "add" ? netAmount : grossAmount)}</span>
              </div>
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-secondary">VAT ({effectiveRate}%)</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">{formatGBP2(vatAmount)}</span>
              </div>
              <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm font-semibold text-primary">{mode === "add" ? "Gross total" : "Net total"}</span>
                <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP2(mode === "add" ? grossAmount : netAmount)}</span>
              </div>
            </div>

            {/* Quick copy buttons */}
            <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-4" style={{ animationDelay: '200ms' }}>
              <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">Quick Copy</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => copyToClipboard(formatGBP2(vatAmount))}
                  className="px-3 py-1.5 text-xs bg-primary/10 rounded hover:bg-primary/20"
                >
                  VAT: {formatGBP2(vatAmount)}
                </button>
                <button
                  onClick={() => copyToClipboard(formatGBP2(grossAmount))}
                  className="px-3 py-1.5 text-xs bg-primary/10 rounded hover:bg-primary/20"
                >
                  Gross: {formatGBP2(grossAmount)}
                </button>
                <button
                  onClick={() => copyToClipboard(formatGBP2(netAmount))}
                  className="px-3 py-1.5 text-xs bg-primary/10 rounded hover:bg-primary/20"
                >
                  Net: {formatGBP2(netAmount)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewMode === "compare" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Scenario A */}
          <div className="flex flex-col gap-6 rounded-card border border-primary/20 bg-surface p-6">
            <h3 className="font-serif text-lg text-primary">Scenario A</h3>
            <InputField
              label={mode === "add" ? "Net amount" : "Gross amount"}
              prefix="£"
              value={amount.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9.]/g, "");
                setAmount(Number(raw) || 0);
              }}
            />
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-primary">VAT Rate</span>
              <select
                value={rateType}
                onChange={(e) => setRateType(e.target.value as VatRateType)}
                className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary"
              >
                {Object.entries(VAT_RATES).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
                <option value="custom">Custom rate...</option>
              </select>
            </div>
            {rateType === "custom" && (
              <SliderInput
                label="Custom rate"
                value={customRate}
                onChange={setCustomRate}
                min={0}
                max={25}
                step={0.5}
                formatValue={(v) => `${v}%`}
              />
            )}

            <div className="border-t border-primary/10 pt-4 mt-2">
              <ResultCard
                label={mode === "add" ? "Gross" : "Net"}
                value={formatGBP2(mode === "add" ? grossAmount : netAmount)}
                sublabel={`VAT: ${formatGBP2(vatAmount)}`}
                variant="primary"
              />
            </div>
          </div>

          {/* Right: Scenario B */}
          <div className="flex flex-col gap-6 rounded-card border border-primary/20 bg-surface p-6">
            <h3 className="font-serif text-lg text-primary">Scenario B</h3>
            <InputField
              label={mode === "add" ? "Net amount" : "Gross amount"}
              prefix="£"
              value={compareAmount.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9.]/g, "");
                setCompareAmount(Number(raw) || 0);
              }}
            />
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-primary">VAT Rate</span>
              <select
                value={compareRateType}
                onChange={(e) => setCompareRateType(e.target.value as VatRateType)}
                className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary"
              >
                {Object.entries(VAT_RATES).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
                <option value="custom">Custom rate...</option>
              </select>
            </div>
            {compareRateType === "custom" && (
              <SliderInput
                label="Custom rate"
                value={compareCustomRate}
                onChange={setCompareCustomRate}
                min={0}
                max={25}
                step={0.5}
                formatValue={(v) => `${v}%`}
              />
            )}

            <div className="border-t border-primary/10 pt-4 mt-2">
              <ResultCard
                label={mode === "add" ? "Gross" : "Net"}
                value={formatGBP2(mode === "add" ? compareGrossAmount : compareNetAmount)}
                sublabel={`VAT: ${formatGBP2(compareVatAmount)}`}
                variant="primary"
              />
            </div>
          </div>

          {/* Comparison summary */}
          <div className="lg:col-span-2 rounded-card border border-primary/20 bg-surface p-6">
            <h3 className="font-serif text-lg text-primary mb-4">Comparison Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <p className="text-xs text-secondary mb-1">VAT Difference</p>
                <p className={`font-serif text-xl font-bold ${compareVatAmount > vatAmount ? "text-red-600" : "text-green-700"}`}>
                  {compareVatAmount > vatAmount ? "+" : ""}{formatGBP2(compareVatAmount - vatAmount)}
                </p>
              </div>
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <p className="text-xs text-secondary mb-1">Rate Difference</p>
                <p className={`font-serif text-xl font-bold ${compareEffectiveRate > effectiveRate ? "text-red-600" : "text-green-700"}`}>
                  {compareEffectiveRate > effectiveRate ? "+" : ""}{(compareEffectiveRate - effectiveRate).toFixed(1)}%
                </p>
              </div>
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <p className="text-xs text-secondary mb-1">Gross Difference</p>
                <p className={`font-serif text-xl font-bold ${compareGrossAmount > grossAmount ? "text-red-600" : "text-green-700"}`}>
                  {compareGrossAmount > grossAmount ? "+" : ""}{formatGBP2(compareGrossAmount - grossAmount)}
                </p>
              </div>
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <p className="text-xs text-secondary mb-1">Better Option</p>
                <p className="font-serif text-xl font-bold text-primary">
                  {mode === "add"
                    ? compareGrossAmount < grossAmount ? "B" : "A"
                    : compareNetAmount > netAmount ? "B" : "A"}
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
            {scenarios.map((scenario, idx) => {
              const rate = scenario.rateType === "custom" ? scenario.customRate : VAT_RATES[scenario.rateType]?.rate ?? 20;
              const vat = mode === "add" ? scenario.amount * (rate / 100) : scenario.amount - (scenario.amount / (1 + rate / 100));
              const gross = mode === "add" ? scenario.amount + vat : scenario.amount;
              const net = mode === "add" ? scenario.amount : scenario.amount - vat;

              return (
                <div
                  key={idx}
                  className="rounded-card border border-primary/20 bg-surface p-6 flex flex-col gap-4 hover:border-primary/30 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <input
                      type="text"
                      value={scenario.name}
                      onChange={(e) => {
                        const updated = [...scenarios];
                        updated[idx].name = e.target.value;
                        setScenarios(updated);
                      }}
                      className="font-serif text-lg text-primary bg-transparent border-b border-transparent hover:border-primary/30 focus:border-primary/50 outline-none"
                    />
                    <button
                      onClick={() => setScenarios(scenarios.filter((_, i) => i !== idx))}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>

                  <InputField
                    label="Amount"
                    prefix="£"
                    value={scenario.amount.toString()}
                    onChange={(v) => {
                      const raw = v.replace(/[^0-9.]/g, "");
                      const updated = [...scenarios];
                      updated[idx].amount = Number(raw) || 0;
                      setScenarios(updated);
                    }}
                  />

                  <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-primary">VAT Rate</span>
                    <select
                      value={scenario.rateType}
                      onChange={(e) => {
                        const updated = [...scenarios];
                        updated[idx].rateType = e.target.value as VatRateType;
                        setScenarios(updated);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary"
                    >
                      {Object.entries(VAT_RATES).map(([key, val]) => (
                        <option key={key} value={key}>{val.label}</option>
                      ))}
                      <option value="custom">Custom rate...</option>
                    </select>
                  </div>

                  {scenario.rateType === "custom" && (
                    <SliderInput
                      label="Custom rate"
                      value={scenario.customRate}
                      onChange={(v) => {
                        const updated = [...scenarios];
                        updated[idx].customRate = v;
                        setScenarios(updated);
                      }}
                      min={0}
                      max={25}
                      step={0.5}
                      formatValue={(v) => `${v}%`}
                    />
                  )}

                  <div className="border-t border-primary/10 pt-3 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-secondary">VAT ({rate}%)</span>
                      <span className="text-sm font-semibold text-red-600">{formatGBP2(vat)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-secondary">{mode === "add" ? "Gross" : "Net"}</span>
                      <span className="text-sm font-bold text-green-700">{formatGBP2(mode === "add" ? gross : net)}</span>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Add new scenario */}
            <button
              onClick={() => setScenarios([...scenarios, { name: "New Scenario", amount: 1000, rateType: "standard", customRate: 20 }])}
              className="rounded-card border-2 border-dashed border-primary/30 bg-primary/5 p-6 flex flex-col items-center justify-center gap-2 hover:border-primary/50 hover:bg-primary/10 transition-all min-h-[280px]"
            >
              <svg className="w-8 h-8 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v8M8 12h8"/>
              </svg>
              <span className="text-sm font-medium text-primary">Add Scenario</span>
            </button>
          </div>

          <div className="flex gap-4 justify-center">
            <button onClick={exportCSV} className="px-4 py-2.5 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center justify-center gap-2">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
              </svg>
              Export All to CSV
            </button>
          </div>

          {/* VAT Registration Threshold Calculator */}
          <div className="rounded-card border border-primary/20 bg-surface p-6">
            <h3 className="font-serif text-lg text-primary mb-4">VAT Registration Threshold</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField
                label="Annual taxable turnover"
                prefix="£"
                value={annualTurnover.toString()}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9.]/g, "");
                  setAnnualTurnover(Number(raw) || 0);
                }}
              />
              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium text-primary">Threshold Status (2024-25)</p>
                <div className={`p-3 rounded-lg ${mustRegister ? "bg-red-50 border border-red-200" : "bg-green-50 border border-green-200"}`}>
                  <p className={`text-sm font-semibold ${mustRegister ? "text-red-700" : "text-green-700"}`}>
                    {mustRegister
                      ? "Must register for VAT"
                      : voluntaryRegistration
                        ? "Voluntary registration possible"
                        : "Below threshold"}
                  </p>
                  <p className="text-xs text-secondary mt-1">
                    {mustRegister
                      ? `You must register immediately. Turnover exceeds £90,000 threshold.`
                      : `Current threshold: £90,000. You have approximately ${monthsUntilThreshold > 12 ? "12+" : monthsUntilThreshold} months until you reach it.`}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-xs text-blue-800 space-y-1">
                <strong>VAT Registration Thresholds:</strong>
                {VAT_THRESHOLDS.map(t => (
                  <span key={t.year} className="block">{t.year}: £{formatNumber(t.threshold)} (async £{formatNumber(t.asyncThreshold)})</span>
                ))}
              </p>
            </div>
          </div>

          {/* Historical VAT Rates */}
          <div className="rounded-card border border-primary/20 bg-surface p-6">
            <h3 className="font-serif text-lg text-primary mb-4">Historical UK VAT Rates</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-primary/5">
                    <th className="text-left px-4 py-2 text-xs uppercase tracking-wider font-medium text-primary">Period</th>
                    <th className="text-right px-4 py-2 text-xs uppercase tracking-wider font-medium text-primary">Rate</th>
                    <th className="text-left px-4 py-2 text-xs uppercase tracking-wider font-medium text-primary">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {HISTORICAL_RATES.map((h, i) => (
                    <tr key={i} className="border-t border-primary/10">
                      <td className="px-4 py-2 text-primary">{h.year}</td>
                      <td className="px-4 py-2 text-right font-semibold text-primary">{h.rate}%</td>
                      <td className="px-4 py-2 text-secondary">{h.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
