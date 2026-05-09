"use client";

import { useState, useEffect } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { Button } from "@/components/ui/Button";

function formatGBP(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function formatGBP0(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
}

// Average annual council tax by band (England & Wales 2024-25; Scotland/Wales use slightly different averages)
// Sourced from ONS/Council Tax statistics, England average Band D = £2,167 (2024-25)
const BAND_RATES: Record<string, { annual: number; weekly: number; monthly: number }> = {
  A: { annual: 1445, weekly: 28, monthly: 120 },
  B: { annual: 1686, weekly: 32, monthly: 141 },
  C: { annual: 1927, weekly: 37, monthly: 161 },
  D: { annual: 2167, weekly: 42, monthly: 181 },
  E: { annual: 2649, weekly: 51, monthly: 221 },
  F: { annual: 3130, weekly: 60, monthly: 261 },
  G: { annual: 3612, weekly: 69, monthly: 301 },
  H: { annual: 4334, weekly: 83, monthly: 361 },
};

// Local authority surcharge factors (multipliers applied to average)
const LOCAL_AUTHORITIES: Record<string, { label: string; multiplier: number }> = {
  "inner_london": { label: "Inner London ( Westminster, Camden)", multiplier: 1.45 },
  "outer_london": { label: "Outer London (Barnet, Brent, etc.)", multiplier: 1.30 },
  "south_east": { label: "South East (Surrey, Kent, Berkshire)", multiplier: 1.25 },
  "major_city": { label: "Major City (Bristol, Manchester, Leeds)", multiplier: 1.15 },
  "scotland": { label: "Scotland (avg Band D)", multiplier: 1.10 },
  "wales": { label: "Wales (avg Band D)", multiplier: 0.95 },
  "uk_average": { label: "UK Average", multiplier: 1.00 },
};

const STORAGE_KEY = "uk-council-tax-scenarios";

interface CouncilTaxScenario {
  id: string;
  label: string;
  band: string;
  isSingleOccupier: boolean;
  secondAdultDiscount: boolean;
  paymentMonths: number;
  localAuthority: string;
}

interface CouncilTaxInputs {
  band: string;
  isSingleOccupier: boolean;
  secondAdultDiscount: boolean;
  paymentMonths: number;
  localAuthority: string;
}

function calcTax(input: CouncilTaxInputs): { annual: number; monthly: number; weekly: number; discount: number } {
  const baseAnnual = (BAND_RATES[input.band]?.annual ?? 2278) * (LOCAL_AUTHORITIES[input.localAuthority]?.multiplier ?? 1);
  let discount = 0;
  if (input.isSingleOccupier) discount += 0.25;
  if (input.secondAdultDiscount) discount += 0.25;
  const afterDiscount = baseAnnual * (1 - Math.min(discount, 0.50));
  return {
    annual: afterDiscount,
    monthly: afterDiscount / 12,
    weekly: afterDiscount / 52,
    discount: discount * 100,
  };
}

function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

export function UkCouncilTaxCalculator() {
  const [inputs, setInputs] = useState<CouncilTaxInputs>({
    band: "D",
    isSingleOccupier: false,
    secondAdultDiscount: false,
    paymentMonths: 10,
    localAuthority: "uk_average",
  });

  const [compareMode, setCompareMode] = useState(false);
  const [compareInputs, setCompareInputs] = useState<CouncilTaxInputs>({
    band: "E",
    isSingleOccupier: false,
    secondAdultDiscount: false,
    paymentMonths: 10,
    localAuthority: "uk_average",
  });

  const [savedScenarios, setSavedScenarios] = useState<CouncilTaxScenario[]>([]);
  const [scenarioLabel, setScenarioLabel] = useState("");
  const [copied, setCopied] = useState(false);
  const [scenarioMode, setScenarioMode] = useState<"single" | "best" | "worst" | "expected">("single");

  // Load scenarios from localStorage with validation
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Validate each scenario has required fields and proper types
          const validated = parsed.filter((s): s is CouncilTaxScenario =>
            typeof s === "object" &&
            s !== null &&
            typeof s.id === "string" &&
            typeof s.label === "string" &&
            typeof s.band === "string" &&
            BAND_RATES[s.band] !== undefined &&
            typeof s.isSingleOccupier === "boolean" &&
            typeof s.secondAdultDiscount === "boolean" &&
            typeof s.paymentMonths === "number" &&
            s.paymentMonths >= 1 &&
            s.paymentMonths <= 12 &&
            typeof s.localAuthority === "string" &&
            LOCAL_AUTHORITIES[s.localAuthority] !== undefined
          );
          setSavedScenarios(validated);
        }
      }
    } catch {
      // corrupt data — ignore
    }
  }, []);

  const result = calcTax(inputs);
  const compareResult = compareMode ? calcTax(compareInputs) : null;

  // Scenario analysis
  const scenarioResults = {
    best: calcTax({ ...inputs, isSingleOccupier: true, secondAdultDiscount: true, paymentMonths: 10 }),
    worst: calcTax({ ...inputs, isSingleOccupier: false, secondAdultDiscount: false, paymentMonths: 10 }),
    expected: calcTax({ ...inputs, isSingleOccupier: true, secondAdultDiscount: false, paymentMonths: 10 }),
  };

  const scenarioDiff = {
    bestVsWorst: scenarioResults.worst.annual - scenarioResults.best.annual,
    bestVsExpected: scenarioResults.expected.annual - scenarioResults.best.annual,
    expectedVsWorst: scenarioResults.worst.annual - scenarioResults.expected.annual,
  };

  function updateInput<K extends keyof CouncilTaxInputs>(key: K, value: CouncilTaxInputs[K]) {
    // Validate band is a valid key
    if (key === "band" && typeof value === "string" && !BAND_RATES[value]) return;
    // Validate localAuthority is a valid key
    if (key === "localAuthority" && typeof value === "string" && !LOCAL_AUTHORITIES[value]) return;
    // Validate paymentMonths is in valid range
    if (key === "paymentMonths" && typeof value === "number" && (value < 1 || value > 12)) return;
    setInputs(prev => ({ ...prev, [key]: value }));
  }

  function updateCompareInput<K extends keyof CouncilTaxInputs>(key: K, value: CouncilTaxInputs[K]) {
    // Validate band is a valid key
    if (key === "band" && typeof value === "string" && !BAND_RATES[value]) return;
    // Validate localAuthority is a valid key
    if (key === "localAuthority" && typeof value === "string" && !LOCAL_AUTHORITIES[value]) return;
    // Validate paymentMonths is in valid range
    if (key === "paymentMonths" && typeof value === "number" && (value < 1 || value > 12)) return;
    setCompareInputs(prev => ({ ...prev, [key]: value }));
  }

  function saveScenario() {
    const scenario: CouncilTaxScenario = {
      id: generateId(),
      label: scenarioLabel || `Scenario ${savedScenarios.length + 1}`,
      band: inputs.band,
      isSingleOccupier: inputs.isSingleOccupier,
      secondAdultDiscount: inputs.secondAdultDiscount,
      paymentMonths: inputs.paymentMonths,
      localAuthority: inputs.localAuthority,
    };
    const updated = [...savedScenarios, scenario];
    setSavedScenarios(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setScenarioLabel("");
  }

  function loadScenario(scenario: CouncilTaxScenario) {
    setInputs({
      band: scenario.band,
      isSingleOccupier: scenario.isSingleOccupier,
      secondAdultDiscount: scenario.secondAdultDiscount,
      paymentMonths: scenario.paymentMonths,
      localAuthority: scenario.localAuthority,
    });
  }

  function deleteScenario(id: string) {
    const updated = savedScenarios.filter(s => s.id !== id);
    setSavedScenarios(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  function copyToClipboard() {
    const authorityLabel = LOCAL_AUTHORITIES[inputs.localAuthority]?.label ?? inputs.localAuthority;
    const text = `Council Tax Calculation
Band: ${inputs.band}
Local Authority: ${authorityLabel}
Annual: ${formatGBP(result.annual)}
Monthly (${inputs.paymentMonths} months): ${formatGBP(result.annual / inputs.paymentMonths)}
Weekly: ${formatGBP(result.weekly)}
Discount: ${result.discount}%
${savedScenarios.length > 0 ? `Saved scenarios: ${savedScenarios.length}` : ""}`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function downloadCSV() {
    const headers = ["Scenario", "Band", "Local Authority", "Single Occupier", "Second Adult Discount", "Annual", "Monthly", "Weekly", "Discount %"];
    const rows = savedScenarios.map(s => {
      const r = calcTax(s);
      return [
        s.label,
        s.band,
        LOCAL_AUTHORITIES[s.localAuthority]?.label ?? s.localAuthority,
        s.isSingleOccupier ? "Yes" : "No",
        s.secondAdultDiscount ? "Yes" : "No",
        r.annual.toFixed(2),
        r.monthly.toFixed(2),
        r.weekly.toFixed(2),
        r.discount.toString(),
      ];
    });
    // Add current scenario
    const authorityLabel = (key: string): string => LOCAL_AUTHORITIES[key]?.label ?? key;
    rows.push(["Current", inputs.band, authorityLabel(inputs.localAuthority), inputs.isSingleOccupier ? "Yes" : "No", inputs.secondAdultDiscount ? "Yes" : "No", result.annual.toFixed(2), result.monthly.toFixed(2), result.weekly.toFixed(2), result.discount.toString()]);
    if (compareMode) {
      rows.push(["Compare", compareInputs.band, authorityLabel(compareInputs.localAuthority), compareInputs.isSingleOccupier ? "Yes" : "No", compareInputs.secondAdultDiscount ? "Yes" : "No", compareResult?.annual.toFixed(2) ?? "0", compareResult?.monthly.toFixed(2) ?? "0", compareResult?.weekly.toFixed(2) ?? "0", compareResult?.discount.toString() ?? "0"]);
    }
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "council-tax-scenarios.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-purple-500/10 border border-primary/15 p-6 animate-fade-in-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute -top-8 -right-8 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 bg-purple-500/5 rounded-full blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-lg shadow-primary/20">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
              <path d="M3 9h18M9 21V9"/>
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-secondary mb-1">Property Costs</p>
            <h2 className="font-serif text-2xl text-primary mb-1">Council Tax Calculator</h2>
            <p className="text-sm text-secondary">Estimate your annual council tax with discounts and scenario comparison</p>
          </div>
        </div>
      </div>

      {/* Controls bar */}
      <div className="flex flex-wrap gap-3 animate-fade-in-up" style={{ animationDelay: '50ms' }}>
        <Button variant="secondary" size="sm" onClick={copyToClipboard} className="flex items-center gap-2 hover:bg-primary/10 hover:border-primary/30 transition-all">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
          {copied ? "Copied!" : "Copy Results"}
        </Button>
        <Button variant="secondary" size="sm" onClick={downloadCSV} className="flex items-center gap-2 hover:bg-primary/10 hover:border-primary/30 transition-all">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Download CSV
        </Button>
        <label className="flex items-center gap-2 text-sm text-secondary cursor-pointer hover:text-primary transition-colors">
          <input type="checkbox" checked={compareMode} onChange={e => setCompareMode(e.target.checked)} className="rounded border-primary/30 text-primary" />
          Compare Mode
        </label>
        <div className="flex items-center gap-2 ml-auto">
          <select
            value={scenarioMode}
            onChange={e => setScenarioMode(e.target.value as typeof scenarioMode)}
            className="text-sm border border-primary/20 rounded-lg px-3 py-1.5 bg-surface text-primary hover:border-primary/40 focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all cursor-pointer"
          >
            <option value="single">Single View</option>
            <option value="best">Best Case</option>
            <option value="worst">Worst Case</option>
            <option value="expected">Expected Case</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          {/* Scenario analysis panel */}
          {scenarioMode !== "single" && (
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:border-primary/30 hover:shadow-lg transition-all duration-300">
              <div className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${scenarioMode === "best" ? "bg-green-100" : scenarioMode === "worst" ? "bg-red-100" : "bg-amber-100"}`}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={scenarioMode === "best" ? "text-green-700" : scenarioMode === "worst" ? "text-red-700" : "text-amber-700"}>
                    {scenarioMode === "best" ? <><polyline points="20 6 9 17 4 12"/></> : scenarioMode === "worst" ? <><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></> : <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>}
                  </svg>
                </div>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">
                  {scenarioMode === "best" ? "Best Case Scenario" : scenarioMode === "worst" ? "Worst Case Scenario" : "Expected Case Scenario"}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-green-50 to-green-100/50 border border-green-200 rounded-xl p-3 hover:shadow-md hover:scale-[1.02] transition-all duration-200">
                  <p className="text-xs text-green-700 font-medium mb-1">Best Case</p>
                  <p className="font-serif text-xl text-green-800">{formatGBP0(scenarioResults.best.annual)}</p>
                  <p className="text-xs text-green-600">Single + 2nd adult discount</p>
                </div>
                <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 border border-amber-200 rounded-xl p-3 hover:shadow-md hover:scale-[1.02] transition-all duration-200">
                  <p className="text-xs text-amber-700 font-medium mb-1">Expected</p>
                  <p className="font-serif text-xl text-amber-800">{formatGBP0(scenarioResults.expected.annual)}</p>
                  <p className="text-xs text-amber-600">Single occupier only</p>
                </div>
                <div className="bg-gradient-to-br from-red-50 to-red-100/50 border border-red-200 rounded-xl p-3 hover:shadow-md hover:scale-[1.02] transition-all duration-200">
                  <p className="text-xs text-red-700 font-medium mb-1">Worst Case</p>
                  <p className="font-serif text-xl text-red-800">{formatGBP0(scenarioResults.worst.annual)}</p>
                  <p className="text-xs text-red-600">No discounts</p>
                </div>
              </div>
              <div className="flex gap-4 text-xs text-secondary">
                <span>Saving vs worst case: <strong className="text-green-700">{formatGBP0(scenarioDiff.bestVsWorst)}/yr</strong></span>
                <span>Expected range: <strong>{formatGBP0(scenarioResults.best.annual)} - {formatGBP0(scenarioResults.worst.annual)}</strong></span>
              </div>
            </div>
          )}

          {/* Primary inputs */}
          <div className="flex flex-col gap-4 animate-slide-up" style={{ animationDelay: '50ms' }}>
            <div className="rounded-xl bg-surface border border-primary/15 p-4 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
              <SelectField
                label="Council tax band"
                value={inputs.band}
                onChange={(e) => updateInput("band", e.target.value)}
                options={Object.keys(BAND_RATES).map(b => ({ value: b, label: `Band ${b} (avg £${BAND_RATES[b].annual.toLocaleString()}/yr)` }))}
              />
            </div>
            <div className="rounded-xl bg-surface border border-primary/15 p-4 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
              <SelectField
                label="Local authority area"
                value={inputs.localAuthority}
                onChange={(e) => updateInput("localAuthority", e.target.value)}
                options={Object.entries(LOCAL_AUTHORITIES).map(([key, val]) => ({ value: key, label: `${val.label} (×${val.multiplier})` }))}
                helper="Rates vary significantly by location. Inner London is typically highest."
              />
            </div>
          </div>

          {/* Discount toggles */}
          <div className="rounded-xl bg-surface border border-primary/15 p-4 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 animate-slide-up" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Discounts</p>
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-primary">Single occupier discount (25%)</span>
                <button
                  onClick={() => updateInput("isSingleOccupier", !inputs.isSingleOccupier)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-200 ${inputs.isSingleOccupier ? "bg-primary shadow-lg shadow-primary/30" : "bg-primary/20"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-all duration-200 ${inputs.isSingleOccupier ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-primary">Second adult discount (25%)</span>
                <button
                  onClick={() => updateInput("secondAdultDiscount", !inputs.secondAdultDiscount)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-200 ${inputs.secondAdultDiscount ? "bg-primary shadow-lg shadow-primary/30" : "bg-primary/20"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-all duration-200 ${inputs.secondAdultDiscount ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>
            </div>
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '125ms' }}>
            <div className="rounded-xl bg-surface border border-primary/15 p-4 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
              <SliderInput
                label="Payment installments"
                value={inputs.paymentMonths}
                onChange={v => updateInput("paymentMonths", v)}
                min={1}
                max={12}
                step={1}
                formatValue={v => `${v} months`}
                helper="Most councils offer 10 monthly payments (Sept-June). 12 monthly spreads cost more."
              />
            </div>
          </div>

          {/* Save scenario */}
          <div className="rounded-xl bg-surface border border-primary/15 p-4 animate-slide-up" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/>
                <polyline points="17 21 17 13 7 13 7 21"/>
                <polyline points="7 3 7 8 15 8"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Save Scenario</p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Scenario name..."
                value={scenarioLabel}
                onChange={e => setScenarioLabel(e.target.value)}
                className="flex-1 text-sm border border-primary/20 rounded-lg px-3 py-2 bg-surface text-primary focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
              />
              <Button variant="primary" size="sm" onClick={saveScenario} className="whitespace-nowrap hover:scale-[1.02] active:scale-[0.98] transition-transform">
                Save
              </Button>
            </div>
          </div>

          {/* Saved scenarios */}
          {savedScenarios.length > 0 && (
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-4 animate-slide-up hover:border-primary/30 transition-all duration-300">
              <div className="flex items-center gap-2 mb-3">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/>
                  <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Saved Scenarios ({savedScenarios.length})</p>
              </div>
              <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
                {savedScenarios.map(s => (
                  <div key={s.id} className="flex items-center justify-between gap-2 bg-primary/5 rounded-lg p-3 hover:bg-primary/10 hover:shadow-md transition-all duration-200 cursor-pointer" onClick={() => loadScenario(s)}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-primary truncate">{s.label}</p>
                      <p className="text-xs text-secondary">Band {s.band} · {LOCAL_AUTHORITIES[s.localAuthority]?.label.split(" ")[0] ?? s.localAuthority}</p>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); deleteScenario(s.id); }} className="text-red-400 hover:text-red-600 p-1 hover:bg-red-50 rounded transition-colors">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-gradient-to-r from-amber-50/80 to-amber-50/40 border border-amber-300/60 rounded-xl p-4 animate-slide-up hover:shadow-md transition-shadow" style={{ animationDelay: '175ms' }}>
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Bands explained:</strong> Band A (lowest value, up to £40k) to Band H (£320k+). Your band is on your property listing from 1991. Check on gov.uk/council-tax-bands. These figures are UK averages — your actual bill varies by local authority.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {compareMode ? (
            /* Comparison view */
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-4 hover:border-primary/30 hover:shadow-lg transition-all duration-300">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    </div>
                    <p className="text-xs uppercase tracking-wider text-primary font-medium">Primary</p>
                  </div>
                  <p className="font-serif text-2xl text-primary">{formatGBP0(result.annual)}</p>
                  <p className="text-xs text-secondary">Band {inputs.band}</p>
                  <p className="text-xs text-secondary">{LOCAL_AUTHORITIES[inputs.localAuthority]?.label.split("(")[0].trim()}</p>
                </div>
                <div className="rounded-2xl border border-purple-300/40 bg-gradient-to-br from-purple-50/50 to-purple-50/20 p-4 hover:border-purple-400/60 hover:shadow-lg transition-all duration-300">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-lg bg-purple-100 flex items-center justify-center">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-purple-600">
                        <path d="M18 20V10M12 20V4M6 20v-6"/>
                      </svg>
                    </div>
                    <p className="text-xs uppercase tracking-wider text-purple-700 font-medium">Compare</p>
                  </div>
                  <p className="font-serif text-2xl text-primary">{formatGBP0(compareResult?.annual ?? 0)}</p>
                  <p className="text-xs text-secondary">Band {compareInputs.band}</p>
                  <p className="text-xs text-secondary">{LOCAL_AUTHORITIES[compareInputs.localAuthority]?.label.split("(")[0].trim()}</p>
                </div>
              </div>
              <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 hover:border-primary/30 hover:shadow-lg transition-all duration-300">
                <div className="flex items-center gap-2 mb-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 8v4M12 16h.01"/>
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">Difference</p>
                </div>
                <p className={`font-serif text-2xl ${(result.annual - (compareResult?.annual ?? 0)) > 0 ? "text-red-600" : "text-green-700"}`}>
                  {(result.annual - (compareResult?.annual ?? 0)) > 0 ? "+" : ""}{formatGBP0(result.annual - (compareResult?.annual ?? 0))}/yr
                </p>
              </div>
              <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 hover:border-primary/30 hover:shadow-lg transition-all duration-300">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-primary/10">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">Compare Settings</p>
                </div>
                <div className="flex flex-col gap-3">
                  <SelectField
                    label="Band"
                    value={compareInputs.band}
                    onChange={e => updateCompareInput("band", e.target.value)}
                    options={Object.keys(BAND_RATES).map(b => ({ value: b, label: `Band ${b}` }))}
                  />
                  <SelectField
                    label="Local Authority"
                    value={compareInputs.localAuthority}
                    onChange={e => updateCompareInput("localAuthority", e.target.value)}
                    options={Object.entries(LOCAL_AUTHORITIES).map(([key, val]) => ({ value: key, label: val.label.split(" ")[0] }))}
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Single view */
            <>
              <div className="animate-fade-in-up rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '50ms' }}>
                <ResultCard
                  label="Annual Council Tax"
                  value={formatGBP0(result.annual)}
                  sublabel={result.discount > 0 ? `${result.discount}% discount applied` : "Full bill"}
                  variant="primary"
                />
              </div>

              <div className="animate-slide-up rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '100ms' }}>
                <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                      <rect x="2" y="4" width="20" height="16" rx="2"/>
                      <path d="M7 15h0M2 9.5h20"/>
                    </svg>
                  </div>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">Cost Breakdown</p>
                </div>
                <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                  <span className="text-sm text-secondary">Monthly ({inputs.paymentMonths}x)</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(result.annual / inputs.paymentMonths)}</span>
                </div>
                <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                  <span className="text-sm text-secondary">Monthly (12x)</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(result.monthly)}</span>
                </div>
                <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                  <span className="text-sm text-secondary">Weekly</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(result.weekly)}</span>
                </div>
                <div className="border-t border-primary/10 pt-2 mt-1 flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                  <span className="text-sm text-secondary">Band D equivalent</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP0(BAND_RATES["D"].annual * (LOCAL_AUTHORITIES[inputs.localAuthority]?.multiplier ?? 1))}</span>
                </div>
              </div>
            </>
          )}

          {/* Band comparison bar chart */}
          <div className="animate-fade-in-up rounded-xl border border-primary/10 bg-gradient-to-b from-surface to-primary/[0.02] p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/20 transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M18 20V10M12 20V4M6 20v-6"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Band Comparison</p>
            </div>
            <div className="flex flex-col gap-2 mt-1">
              {Object.entries(BAND_RATES).map(([b, rates]) => {
                const maxAnnual = Math.max(...Object.values(BAND_RATES).map(r => r.annual));
                const locMultiplier = LOCAL_AUTHORITIES[inputs.localAuthority]?.multiplier ?? 1;
                const adjustedAnnual = rates.annual * locMultiplier;
                const barWidth = (adjustedAnnual / (maxAnnual * locMultiplier)) * 100;
                const isSelected = b === inputs.band;
                return (
                  <div
                    key={b}
                    onClick={() => updateInput("band", b)}
                    className={`flex items-center gap-3 group cursor-pointer transition-all duration-200 ${isSelected ? "bg-primary/5 px-2 py-1.5 rounded-lg" : "hover:bg-primary/5 -mx-2 px-2 py-1 rounded-lg"}`}
                  >
                    <span className={`text-xs w-7 text-right flex-shrink-0 ${isSelected ? "font-semibold text-primary" : "text-secondary"}`}>Band {b}</span>
                    <div className="flex-1 h-5 bg-primary/10 rounded overflow-hidden relative">
                      <div
                        className={`h-full rounded transition-all duration-500 ${isSelected ? "bg-gradient-to-r from-primary to-primary/80 shadow-sm" : "bg-primary/30 group-hover:bg-primary/50"}`}
                        style={{ width: `${barWidth}%` }}
                      />
                      {isSelected && (
                        <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white drop-shadow-sm">
                          {formatGBP0(result.annual)}/yr
                        </span>
                      )}
                    </div>
                    <span className={`text-xs w-20 text-right flex-shrink-0 tabular-nums ${isSelected ? "font-semibold text-primary" : "text-secondary"}`}>
                      {formatGBP0(adjustedAnnual)}/yr
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="bg-primary/5 rounded-lg p-2.5 mt-1">
              <p className="text-xs text-primary">
                <span className="inline-block w-3 h-3 bg-gradient-to-r from-primary to-primary/80 rounded-sm mr-1.5 align-middle" />
                <strong>Your band (Band {inputs.band})</strong> — {formatGBP0(result.annual)}/yr in {LOCAL_AUTHORITIES[inputs.localAuthority]?.label.split("(")[0].trim()}
              </p>
            </div>
          </div>

          {/* Payment options */}
          <div className="animate-fade-in-up rounded-xl border border-primary/10 bg-gradient-to-b from-surface to-primary/[0.02] p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/20 transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <rect x="2" y="4" width="20" height="16" rx="2"/>
                <path d="M7 15h0M2 9.5h20"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Payment Options</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Monthly (×10 months)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(result.annual / 10)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Monthly (×12 months)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(result.annual / 12)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Weekly</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(result.weekly)}</span>
            </div>
            <div className="bg-amber-50/70 border border-amber-200/70 rounded-lg p-2.5 mt-1">
              <p className="text-xs text-amber-800">
                <strong>Tip:</strong> Paying over 12 months instead of 10 means spreading the same annual cost — but some councils charge more for 12 payments.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
