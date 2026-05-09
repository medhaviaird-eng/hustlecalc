// src/components/calculators/UkNationalInsuranceCalculator.tsx
"use client";

import { useState, useEffect } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2, computeEmployeeNI, getNIBands } from "@/lib/uk-tax-engine";
import { NI_BANDS } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

const STORAGE_KEY = "uk_ni_scenarios";

interface Scenario {
  id: string;
  name: string;
  salary: number;
}

const PRESET_SCENARIOS: Scenario[] = [
  { id: "1", name: "Apprentice/NMW", salary: 22000 },
  { id: "2", name: "Graduate", salary: 35000 },
  { id: "3", name: "Mid-career", salary: 50000 },
  { id: "4", name: "Senior", salary: 75000 },
  { id: "5", name: "Director", salary: 100000 },
];

function loadScenarios(): Scenario[] {
  if (typeof window === "undefined") return PRESET_SCENARIOS;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        // Validate each scenario has required fields and proper types
        const validated = parsed.filter((s): s is Scenario =>
          typeof s === "object" &&
          s !== null &&
          typeof s.id === "string" &&
          typeof s.name === "string" &&
          typeof s.salary === "number" &&
          Number.isFinite(s.salary) &&
          s.salary >= 0 &&
          s.salary <= 10000000
        );
        return validated.length > 0 ? validated : PRESET_SCENARIOS;
      }
    }
  } catch {}
  return PRESET_SCENARIOS;
}

function persistScenarios(scenarios: Scenario[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scenarios));
  } catch {}
}

export function UkNationalInsuranceCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(35000);
  const [customScenarios, setCustomScenarios] = useState<Scenario[]>(PRESET_SCENARIOS);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("2");
  const [scenarioName, setScenarioName] = useState("");
  const [viewMode, setViewMode] = useState<"single" | "comparison">("single");
  const [compareSalary, setCompareSalary] = useState(50000);
  const [copied, setCopied] = useState(false);
  const [showSave, setShowSave] = useState(false);

  useEffect(() => {
    setCustomScenarios(loadScenarios());
  }, []);

  const ni = computeEmployeeNI(grossAnnual);
  const monthlyNI = ni / 12;
  const weeklyNI = ni / 52;
  const niBands = getNIBands(grossAnnual);
  const primaryThreshold = NI_BANDS.primaryThreshold;
  const upperEarningsLimit = NI_BANDS.upperEarningsLimit;

  const compareNI = computeEmployeeNI(compareSalary);
  const compareMonthlyNI = compareNI / 12;
  const compareWeeklyNI = compareNI / 52;

  const isZeroIncome = grossAnnual === 0;
  const effectiveRate = grossAnnual > 0 ? (ni / grossAnnual * 100).toFixed(1) : "0.0";

  const resultsSummary = `Gross Annual: £${grossAnnual.toLocaleString()} | Annual NI: ${formatGBP(Math.round(ni))} | Monthly NI: ${formatGBP2(monthlyNI)}`;

  const handleLoadScenario = (id: string) => {
    const s = customScenarios.find(s => s.id === id);
    if (s) {
      setGrossAnnual(s.salary);
      setSelectedScenarioId(id);
    }
  };

  const handleSaveScenario = () => {
    const trimmed = scenarioName.trim();
    if (!trimmed || customScenarios.find(s => s.name === trimmed)) return;
    const newScenario: Scenario = {
      id: Date.now().toString(),
      name: trimmed,
      salary: grossAnnual,
    };
    const updated = [...customScenarios, newScenario];
    setCustomScenarios(updated);
    persistScenarios(updated);
    setScenarioName("");
    setShowSave(false);
    setSelectedScenarioId(newScenario.id);
  };

  const handleDeleteScenario = (id: string) => {
    const updated = customScenarios.filter(s => s.id !== id);
    setCustomScenarios(updated);
    persistScenarios(updated);
    if (selectedScenarioId === id) setSelectedScenarioId("2");
  };

  const handleCopyToClipboard = () => {
    const lines = [
      "National Insurance Calculator Results",
      "=".repeat(40),
      `Annual Salary: £${grossAnnual.toLocaleString()}`,
      `Annual NI: ${formatGBP(Math.round(ni))}`,
      `Monthly NI: ${formatGBP2(monthlyNI)}`,
      `Weekly NI: ${formatGBP2(weeklyNI)}`,
      `Effective NI Rate: ${effectiveRate}%`,
      "=".repeat(40),
      "NI Band Breakdown:",
      ...niBands.map((b: { band: string; incomeInBand: number; contribution: number }) =>
        `  ${b.band}: £${Math.round(b.incomeInBand).toLocaleString()} taxable -> ${formatGBP(Math.round(b.contribution))} NI`
      ),
      `Total NI: ${formatGBP(Math.round(ni))}`,
      "",
      `Generated: ${new Date().toLocaleDateString("en-GB")}`,
      "Calculator: UK National Insurance Calculator",
    ].join("\n");
    navigator.clipboard.writeText(lines).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleExportCSV = () => {
    const rows = [
      ["Metric", "Value"],
      ["Annual Salary", grossAnnual],
      ["Annual NI", Math.round(ni)],
      ["Monthly NI", Math.round(monthlyNI * 100) / 100],
      ["Weekly NI", Math.round(weeklyNI * 100) / 100],
      ["Effective NI Rate", `${effectiveRate}%`],
      ["", ""],
      ["NI Band", "Taxable Amount", "NI Contribution"],
      ...niBands.map((b: { band: string; incomeInBand: number; contribution: number }) =>
        [b.band, Math.round(b.incomeInBand), Math.round(b.contribution)]
      ),
    ];
    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `uk-national-insurance-${grossAnnual}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-emerald-500/10 border border-primary/15 p-6 animate-fade-in-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute -top-8 -right-8 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
        <div className="absolute top-4 right-4 w-2 h-2 bg-primary/30 rounded-full" />
        <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-emerald-600 flex items-center justify-center shadow-lg shadow-primary/20">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-secondary mb-1">Payroll & Contributions</p>
            <h2 className="font-serif text-2xl text-primary mb-1">National Insurance Calculator</h2>
            <p className="text-sm text-secondary leading-relaxed">Calculate your Class 1 employee National Insurance contributions</p>
          </div>
        </div>
      </div>

      <div className="flex justify-end print:hidden animate-slide-up" style={{ animationDelay: '25ms' }}>
        <CalculatorActions
          calculatorName="UK National Insurance Calculator"
          resultsSummary={resultsSummary}
        />
      </div>

      {/* Section divider */}
      <div className="flex items-center gap-4 animate-slide-up" style={{ animationDelay: '35ms' }}>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        <span className="text-xs text-secondary/60 uppercase tracking-widest font-medium">Calculator</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      </div>

      {/* View mode toggle + export actions */}
      <div className="flex items-center gap-4 animate-slide-up" style={{ animationDelay: '35ms' }}>
        <div className="flex gap-1 bg-surface border border-primary/20 rounded-card p-1">
          <button
            onClick={() => setViewMode("single")}
            className={`px-3 py-1.5 text-xs rounded transition-all ${viewMode === "single" ? "bg-primary text-white" : "text-secondary hover:text-primary"}`}
          >
            Single Salary
          </button>
          <button
            onClick={() => setViewMode("comparison")}
            className={`px-3 py-1.5 text-xs rounded transition-all ${viewMode === "comparison" ? "bg-primary text-white" : "text-secondary hover:text-primary"}`}
          >
            Compare Salaries
          </button>
        </div>

        <button
          onClick={handleCopyToClipboard}
          className="flex items-center gap-1.5 text-xs text-secondary hover:text-primary transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
          {copied ? "Copied!" : "Copy"}
        </button>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 text-xs text-secondary hover:text-primary transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
          </svg>
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up group" style={{ animationDelay: '50ms' }}>
            <InputField
              label="Gross annual salary"
              prefix="£"
              value={grossAnnual > 0 ? grossAnnual.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setGrossAnnual(Number(raw) || 0);
              }}
              helper="Your total annual salary before any deductions"
              max={10000000}
            />
          </div>

          {/* Scenario loader */}
          <div className="animate-slide-up" style={{ animationDelay: '65ms' }}>
            <SelectField
              label="Load preset scenario"
              value={selectedScenarioId}
              onChange={(e) => handleLoadScenario(e.target.value)}
              options={customScenarios.map(s => ({
                value: s.id,
                label: `${s.name} -- £${s.salary.toLocaleString()}`,
              }))}
            />
            {customScenarios.length > PRESET_SCENARIOS.length && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {customScenarios
                  .filter(s => !PRESET_SCENARIOS.find(p => p.id === s.id))
                  .map(s => (
                    <button
                      key={s.id}
                      onClick={() => handleDeleteScenario(s.id)}
                      className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full hover:bg-primary/20 transition-colors"
                      title="Click to delete"
                    >
                      {s.name} x
                    </button>
                  ))}
              </div>
            )}
          </div>

          {viewMode === "comparison" && (
            <div className="animate-slide-up" style={{ animationDelay: '80ms' }}>
              <InputField
                label="Compare with salary"
                prefix="£"
                value={compareSalary > 0 ? compareSalary.toString() : ""}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  setCompareSalary(Number(raw) || 0);
                }}
                helper="See NI cost for a second salary level side-by-side"
                max={10000000}
              />
            </div>
          )}

          {/* Save scenario */}
          <div className="animate-slide-up" style={{ animationDelay: '90ms' }}>
            {!showSave ? (
              <button
                onClick={() => setShowSave(true)}
                className="flex items-center gap-2 text-xs text-primary hover:text-primary/80 transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                Save current as named scenario
              </button>
            ) : (
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <input
                    type="text"
                    value={scenarioName}
                    onChange={(e) => setScenarioName(e.target.value)}
                    placeholder="e.g. My raise scenario..."
                    className="w-full text-sm border border-primary/20 rounded px-3 py-2 bg-surface focus:outline-none focus:border-primary"
                    onKeyDown={(e) => e.key === "Enter" && handleSaveScenario()}
                    autoFocus
                  />
                </div>
                <button
                  onClick={handleSaveScenario}
                  className="px-4 py-2 text-xs bg-primary text-white rounded hover:bg-primary/90 transition-colors"
                >
                  Save
                </button>
                <button
                  onClick={() => { setShowSave(false); setScenarioName(""); }}
                  className="px-3 py-2 text-xs text-secondary hover:text-primary transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="bg-gradient-to-r from-amber-50 to-amber-100/50 border border-amber-200/50 rounded-xl p-4 animate-slide-up hover:shadow-md hover:border-amber-300/60 transition-all duration-300" style={{ animationDelay: '100ms' }}>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-100/60 flex items-center justify-center flex-shrink-0">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 8v4M12 16h.01"/>
                </svg>
              </div>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>2024-25 NI rates:</strong> No NI on first £{primaryThreshold.toLocaleString()}.
                {(NI_BANDS.rate * 100).toFixed(0)}% on £{primaryThreshold.toLocaleString()}--£{upperEarningsLimit.toLocaleString()}.
                {(NI_BANDS.upperRate * 100).toFixed(0)}% above £{upperEarningsLimit.toLocaleString()}.
              </p>
            </div>
          </div>

          {/* Comparison summary */}
          {viewMode === "comparison" && (
            <div className="bg-gradient-to-r from-blue-50 to-blue-100/50 border border-blue-200/50 rounded-xl p-4 animate-slide-up" style={{ animationDelay: '120ms' }}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded bg-blue-100 flex items-center justify-center">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-600">
                    <path d="M18 20V10M12 20V4M6 20v-6" />
                  </svg>
                </div>
                <p className="text-xs text-blue-800 font-medium uppercase tracking-wider">Comparison Summary</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-blue-600 mb-0.5">Salary A</p>
                  <p className="text-sm font-bold text-blue-900">£{grossAnnual.toLocaleString()}</p>
                  <p className="text-xs text-blue-700">NI: {formatGBP(Math.round(ni))}</p>
                  <p className="text-xs text-blue-500">{(ni / grossAnnual * 100).toFixed(1)}% effective</p>
                </div>
                <div>
                  <p className="text-xs text-blue-600 mb-0.5">Salary B</p>
                  <p className="text-sm font-bold text-blue-900">£{compareSalary.toLocaleString()}</p>
                  <p className="text-xs text-blue-700">NI: {formatGBP(Math.round(compareNI))}</p>
                  <p className="text-xs text-blue-500">{(compareNI / compareSalary * 100).toFixed(1)}% effective</p>
                </div>
              </div>
              <div className="border-t border-blue-200 mt-3 pt-2.5 flex items-center justify-between">
                <span className="text-xs text-blue-700 font-medium">NI difference</span>
                <span className="text-sm font-bold text-blue-900">
                  {formatGBP(Math.round(Math.abs(ni - compareNI)))} {ni > compareNI ? "more" : "less"} at higher salary
                </span>
              </div>
            </div>
          )}

          {/* Quick reference: NI at key salary thresholds */}
          <div className="animate-fade-in-up" style={{ animationDelay: '140ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">NI at common salary levels</p>
            </div>
            <div className="space-y-1.5">
              {([
                { label: "Full NI-free allowance", salary: primaryThreshold, note: "no NI payable" },
                { label: "Average UK salary", salary: 35000, note: "" },
                { label: "Upper earnings limit", salary: upperEarningsLimit, note: "drops to 2% rate" },
                { label: "100k", salary: 100000, note: "" },
              ] as { label: string; salary: number; note: string }[]).map(({ label, salary, note }) => {
                const sNI = computeEmployeeNI(salary);
                return (
                  <button
                    key={label}
                    onClick={() => setGrossAnnual(salary)}
                    className="w-full flex items-center justify-between gap-3 p-2.5 rounded-lg border border-primary/10 hover:border-primary/30 hover:bg-primary/5 transition-all group"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-secondary group-hover:text-primary transition-colors">{label}</span>
                      {note && <span className="text-xs text-amber-600">({note})</span>}
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-semibold text-primary tabular-nums">£{sNI.toFixed(0)}</span>
                      <span className="text-xs text-secondary ml-1">NI</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {/* Section header */}
          <div className="flex items-center gap-2 mb-2 animate-slide-up" style={{ animationDelay: '0ms' }}>
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
              </svg>
            </div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              {viewMode === "comparison" ? "Primary Salary" : "National Insurance"}
            </p>
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label="Annual NI Contribution"
              value={isZeroIncome ? "£0" : formatGBP(Math.round(ni))}
              sublabel={isZeroIncome ? "Enter a salary to calculate" : `${effectiveRate}% of gross salary`}
              variant={isZeroIncome ? "neutral" : "primary"}
            />
          </div>

          <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-fade-in-up hover:shadow-lg hover:shadow-primary/10 hover:border-primary/30 hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">NI Breakdown</p>
            </div>
            {isZeroIncome ? (
              <div className="py-4 text-center">
                <div className="w-12 h-12 rounded-full bg-primary/5 mx-auto mb-3 flex items-center justify-center">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-primary/40">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M8 12h8"/>
                  </svg>
                </div>
                <p className="text-sm text-secondary">Enter your salary above to see NI breakdown</p>
              </div>
            ) : niBands.length === 0 ? (
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-secondary">No NI payable</span>
                <span className="text-sm font-semibold text-green-600 tabular-nums">
                  {formatGBP(0)}
                </span>
              </div>
            ) : (
              niBands.map((band: { band: string; incomeInBand: number; contribution: number }, idx: number) => (
                <div key={idx} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary/40 group-hover:bg-primary/70 transition-colors"/>
                    <span className="text-sm text-secondary">{band.band}</span>
                    <span className="text-xs text-primary/50">£{Math.round(band.incomeInBand).toLocaleString()}</span>
                  </div>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {formatGBP(Math.round(band.contribution))}
                  </span>
                </div>
              ))
            )}
            {!isZeroIncome && (
              <div className="border-t border-primary/10 pt-3 mt-1 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Total</span>
                <span className="text-sm font-bold text-primary tabular-nums">
                  {formatGBP(Math.round(ni))}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 animate-slide-up" style={{ animationDelay: '150ms' }}>
            <div className="transform hover:scale-[1.02] transition-transform duration-200">
              <ResultCard
                label="Monthly NI"
                value={isZeroIncome ? "£0" : formatGBP2(monthlyNI)}
                sublabel="Per month"
                variant="neutral"
              />
            </div>
            <div className="transform hover:scale-[1.02] transition-transform duration-200">
              <ResultCard
                label="Weekly NI"
                value={isZeroIncome ? "£0" : formatGBP2(weeklyNI)}
                sublabel="Per week"
                variant="neutral"
              />
            </div>
          </div>

          {/* Comparison column */}
          {viewMode === "comparison" && (
            <div className="rounded-2xl border border-blue-200/60 bg-gradient-to-br from-blue-50/70 to-blue-100/30 p-5 flex flex-col gap-3 animate-fade-in-up hover:shadow-lg hover:shadow-blue-500/10 hover:border-blue-300/60 hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '200ms' }}>
              <div className="flex items-center gap-2 pb-2 border-b border-blue-200/60">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-600">
                  <path d="M16 3h5v5M8 3H3v5M3 16v5h5M21 16v5h-5M12 3v18M3 12h18"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-blue-700 font-medium">
                  Compare — £{compareSalary.toLocaleString()}
                </p>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-blue-700">Annual NI</span>
                <span className="text-sm font-semibold text-blue-900 tabular-nums">
                  {formatGBP(Math.round(compareNI))}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-blue-700">Monthly NI</span>
                <span className="text-sm font-semibold text-blue-900 tabular-nums">
                  {formatGBP2(compareMonthlyNI)}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-blue-700">Weekly NI</span>
                <span className="text-sm font-semibold text-blue-900 tabular-nums">
                  {formatGBP2(compareWeeklyNI)}
                </span>
              </div>
              <div className="border-t border-blue-200 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-blue-900">NI difference</span>
                <span className="text-sm font-bold text-blue-900 tabular-nums">
                  {formatGBP(Math.round(Math.abs(ni - compareNI)))} {ni > compareNI ? "more" : "less"}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
