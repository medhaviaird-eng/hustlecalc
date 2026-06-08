"use client";

import { useState, useEffect } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { Button } from "@/components/ui/Button";
import { CalculatorActions } from "@/components/CalculatorActions";
import { MISC_RATES } from "@/lib/uk-tax-data";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";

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
  if (input.isSingleOccupier) discount += MISC_RATES.councilTaxSingleOccupierDiscount;
  if (input.secondAdultDiscount) discount += MISC_RATES.councilTaxSingleOccupierDiscount;
  const afterDiscount = baseAnnual * (1 - Math.min(discount, MISC_RATES.councilTaxMaxDiscount));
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

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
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
    if (key === "band" && typeof value === "string" && !BAND_RATES[value]) return;
    if (key === "localAuthority" && typeof value === "string" && !LOCAL_AUTHORITIES[value]) return;
    if (key === "paymentMonths" && typeof value === "number" && (value < 1 || value > 12)) return;
    setInputs(prev => ({ ...prev, [key]: value }));
  }

  function updateCompareInput<K extends keyof CouncilTaxInputs>(key: K, value: CouncilTaxInputs[K]) {
    if (key === "band" && typeof value === "string" && !BAND_RATES[value]) return;
    if (key === "localAuthority" && typeof value === "string" && !LOCAL_AUTHORITIES[value]) return;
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
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch { /* storage full */ }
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
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch { /* storage full */ }
  }

  function copyToClipboard() {
    const authorityLabel = LOCAL_AUTHORITIES[inputs.localAuthority]?.label ?? inputs.localAuthority;
    const text = `Council Tax Calculation
Band: ${inputs.band}
Local Authority: ${authorityLabel}
Annual: ${formatGBP(result.annual)}
Monthly (${inputs.paymentMonths} months): ${formatGBP2(result.annual / inputs.paymentMonths)}
Weekly: ${formatGBP2(result.weekly)}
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

  const maxAnnual = Math.max(...Object.values(BAND_RATES).map(r => r.annual));
  const locMultiplier = LOCAL_AUTHORITIES[inputs.localAuthority]?.multiplier ?? 1;

  const resultsSummary = `Band: ${inputs.band}, Local authority: ${LOCAL_AUTHORITIES[inputs.localAuthority]?.label ?? inputs.localAuthority}, Annual: ${formatGBP(result.annual)}, Monthly: ${formatGBP2(result.annual / inputs.paymentMonths)}, Discount: ${result.discount}%`;

  return (
    <CalculatorShell
      header={
        <>
          <CalculatorActions calculatorName="Council Tax" resultsSummary={resultsSummary} />
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-purple)]/10 border border-[var(--color-primary)]/15 p-6">
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-primary)]/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-purple)]/10 rounded-full blur-2xl" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 bg-[var(--color-purple)]/5 rounded-full blur-3xl" />
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-purple)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <path d="M3 9h18M9 21V9"/>
                </svg>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Property Costs</p>
                <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Council Tax Calculator</h2>
                <p className="text-sm text-[var(--color-text-secondary)]">Estimate your annual council tax with discounts and scenario comparison</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" size="sm" onClick={copyToClipboard} className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
              {copied ? "Copied!" : "Copy Results"}
            </Button>
            <Button variant="secondary" size="sm" onClick={downloadCSV} className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Download CSV
            </Button>
            <label className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)] cursor-pointer hover:text-[var(--color-text-primary)] transition-colors">
              <input type="checkbox" checked={compareMode} onChange={e => setCompareMode(e.target.checked)} className="rounded border-[var(--color-primary)]/30 text-[var(--color-text-primary)]" />
              Compare Mode
            </label>
            <div className="flex items-center gap-2 ml-auto">
              <select
                value={scenarioMode}
                onChange={e => setScenarioMode(e.target.value as typeof scenarioMode)}
                className="text-sm border border-[var(--color-primary)]/20 rounded-lg px-3 py-1.5 bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-primary)]/40 focus-visible:border-[var(--color-primary)] focus-visible:ring-1 focus-visible:ring-[var(--color-primary)]/20 transition-all cursor-pointer"
                aria-label="Scenario mode"
              >
                <option value="single">Single View</option>
                <option value="best">Best Case</option>
                <option value="worst">Worst Case</option>
                <option value="expected">Expected Case</option>
              </select>
            </div>
          </div>
        </>
      }
      left={
        <>
          {scenarioMode !== "single" && (
            <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/30 hover:shadow-lg transition-all duration-300">
              <div className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${scenarioMode === "best" ? "bg-[var(--color-success)]/10" : scenarioMode === "worst" ? "bg-[var(--color-error)]/10" : "bg-[var(--color-warning)]/10"}`}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={scenarioMode === "best" ? "text-[var(--color-success)]" : scenarioMode === "worst" ? "text-[var(--color-error)]" : "text-[var(--color-warning)]"}>
                    {scenarioMode === "best" ? <polyline points="20 6 9 17 4 12"/> : scenarioMode === "worst" ? <><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></> : <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>}
                  </svg>
                </div>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
                  {scenarioMode === "best" ? "Best Case Scenario" : scenarioMode === "worst" ? "Worst Case Scenario" : "Expected Case Scenario"}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: "Best Case", value: scenarioResults.best.annual, note: "Single + 2nd adult discount", bg: "bg-[var(--color-success)]/10", border: "border-[var(--color-success)]/40", textColor: "text-[var(--color-success)]" },
                  { label: "Expected", value: scenarioResults.expected.annual, note: "Single occupier only", bg: "bg-[var(--color-warning)]/10", border: "border-[var(--color-warning)]/40", textColor: "text-[var(--color-warning)]" },
                  { label: "Worst Case", value: scenarioResults.worst.annual, note: "No discounts", bg: "bg-[var(--color-error)]/10", border: "border-[var(--color-error)]/40", textColor: "text-[var(--color-error)]" },
                ].map(({ label, value, note, bg, border, textColor }) => (
                  <div key={label} className={`${bg} border ${border} rounded-xl p-3 hover:shadow-md hover:scale-[1.02] transition-all duration-200`}>
                    <p className={`text-xs ${textColor} font-medium mb-1`}>{label}</p>
                    <p className={`font-serif text-xl ${textColor}`}>{formatGBP(value)}</p>
                    <p className={`text-xs ${textColor}`}>{note}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-4 text-xs text-[var(--color-text-secondary)]">
                <span>Saving vs worst case: <strong className="text-[var(--color-success)]">{formatGBP(scenarioDiff.bestVsWorst)}/yr</strong></span>
                <span>Expected range: <strong>{formatGBP(scenarioResults.best.annual)} - {formatGBP(scenarioResults.worst.annual)}</strong></span>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-4">
            <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-4 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
              <SelectField
                label="Council tax band"
                value={inputs.band}
                onChange={(e) => updateInput("band", e.target.value)}
                options={Object.keys(BAND_RATES).map(b => ({ value: b, label: `Band ${b} (avg £${BAND_RATES[b].annual.toLocaleString()}/yr)` }))}
              />
            </div>
            <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-4 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
              <SelectField
                label="Local authority area"
                value={inputs.localAuthority}
                onChange={(e) => updateInput("localAuthority", e.target.value)}
                options={Object.entries(LOCAL_AUTHORITIES).map(([key, val]) => ({ value: key, label: `${val.label} (×${val.multiplier})` }))}
                helper="Rates vary significantly by location. Inner London is typically highest."
              />
            </div>
          </div>

          <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-4 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Discounts</p>
            </div>
            <div className="flex flex-col gap-3">
              {[
                { label: "Single occupier discount (25%)", key: "isSingleOccupier" as const },
                { label: "Second adult discount (25%)", key: "secondAdultDiscount" as const },
              ].map(({ label, key }) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm text-[var(--color-text-primary)]">{label}</span>
                  <button type="button"
                    onClick={() => updateInput(key, !inputs[key])}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-200 ${inputs[key] ? "bg-[var(--color-primary)] shadow-lg shadow-[var(--color-primary)]/30" : "bg-[var(--color-primary)]/20"}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-all duration-200 ${inputs[key] ? "translate-x-6" : "translate-x-1"}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-4 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
            <SliderInput
              label="Payment installments"
              value={inputs.paymentMonths}
              onChange={v => updateInput("paymentMonths", v)}
              min={1}
              max={12}
              step={1}
              formatValue={v => `${v} month${v !== 1 ? 's' : ''}`}
              helper="Most councils offer 10 monthly payments (Sept-June). 12 monthly spreads cost more."
            />
          </div>

          <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-4">
            <div className="flex items-center gap-2 mb-3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/>
                <polyline points="17 21 17 13 7 13 7 21"/>
                <polyline points="7 3 7 8 15 8"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Save Scenario</p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Scenario name..."
                value={scenarioLabel}
                onChange={e => setScenarioLabel(e.target.value)}
                className="flex-1 text-sm border border-[var(--color-primary)]/20 rounded-lg px-3 py-2 bg-[var(--color-surface)] text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:border-[var(--color-primary)] focus-visible:ring-1 focus-visible:ring-[var(--color-primary)]/20"
              />
              <Button variant="primary" size="sm" onClick={saveScenario} className="whitespace-nowrap">
                Save
              </Button>
            </div>
          </div>

          {savedScenarios.length > 0 && (
            <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-4 hover:border-[var(--color-primary)]/30 transition-all duration-300">
              <div className="flex items-center gap-2 mb-3">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/>
                  <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Saved Scenarios ({savedScenarios.length})</p>
              </div>
              <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
                {savedScenarios.map(s => (
                  <div key={s.id} className="flex items-center justify-between gap-2 bg-[var(--color-primary)]/5 rounded-lg p-3 hover:bg-[var(--color-primary)]/10 hover:shadow-md transition-all duration-200 cursor-pointer" onClick={() => loadScenario(s)}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">{s.label}</p>
                      <p className="text-xs text-[var(--color-text-secondary)]">Band {s.band} · {LOCAL_AUTHORITIES[s.localAuthority]?.label.split(" ")[0] ?? s.localAuthority}</p>
                    </div>
                    <button type="button" onClick={(e) => { e.stopPropagation(); deleteScenario(s.id); }} className="text-[var(--color-error)]/60 hover:text-[var(--color-error)] p-1 hover:bg-[var(--color-error)]/10 rounded transition-colors">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/40 rounded-xl p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)] mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01"/>
              </svg>
              <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                <strong>Bands explained:</strong> Band A (lowest value, up to £40k) to Band H (£320k+). Your band is on your property listing from 1991. Check on gov.uk/council-tax-bands. These figures are UK averages — your actual bill varies by local authority.
              </p>
            </div>
          </div>
        </>
      }
      right={
        <>
          {compareMode ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "Primary", value: result.annual, band: inputs.band, authority: LOCAL_AUTHORITIES[inputs.localAuthority]?.label.split("(")[0].trim() ?? "", isPrimary: true },
                  { label: "Compare", value: compareResult?.annual ?? 0, band: compareInputs.band, authority: LOCAL_AUTHORITIES[compareInputs.localAuthority]?.label.split("(")[0].trim() ?? "", isPrimary: false },
                ].map(({ label, value, band, authority, isPrimary }) => (
                  <div key={label} className={`rounded-2xl border p-4 hover:shadow-lg transition-all duration-300 ${isPrimary ? "border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5" : "border-[var(--color-special)]/30 bg-gradient-to-br from-[var(--color-special)]/10 to-[var(--color-special)]/5"}`}>
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${isPrimary ? "bg-[var(--color-primary)]/10" : "bg-[var(--color-special)]/10"}`}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={isPrimary ? "text-[var(--color-text-primary)]" : "text-[var(--color-special)]"}>
                          {isPrimary ? <polyline points="20 6 9 17 4 12"/> : <path d="M18 20V10M12 20V4M6 20v-6"/>}
                        </svg>
                      </div>
                      <p className={`text-xs uppercase tracking-wider font-medium ${isPrimary ? "text-[var(--color-text-primary)]" : "text-[var(--color-special)]"}`}>{label}</p>
                    </div>
                    <p className="font-serif text-2xl text-[var(--color-text-primary)]">{formatGBP(value)}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">Band {band}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">{authority}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 hover:border-[var(--color-primary)]/30 hover:shadow-lg transition-all duration-300">
                <div className="flex items-center gap-2 mb-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 8v4M12 16h.01"/>
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Difference</p>
                </div>
                <p className={`font-serif text-2xl ${(result.annual - (compareResult?.annual ?? 0)) > 0 ? "text-[var(--color-error)]" : "text-[var(--color-success)]"}`}>
                  {(result.annual - (compareResult?.annual ?? 0)) > 0 ? "+" : ""}{formatGBP(result.annual - (compareResult?.annual ?? 0))}/yr
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 hover:border-[var(--color-primary)]/30 hover:shadow-lg transition-all duration-300">
                <div className="flex items-center gap-3 pb-2 border-b border-[var(--color-primary)]/10">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Compare Settings</p>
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
            <>
              <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
                <ResultCard
                  label="Annual Council Tax"
                  value={formatGBP(result.annual)}
                  sublabel={result.discount > 0 ? `${result.discount}% discount applied` : "Full bill"}
                  variant="primary"
                />
              </div>

              <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:border-[var(--color-primary)]/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
                <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
                  <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)]/10 flex items-center justify-center">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                      <rect x="2" y="4" width="20" height="16" rx="2"/>
                      <path d="M7 15h0M2 9.5h20"/>
                    </svg>
                  </div>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Cost Breakdown</p>
                </div>
                {[
                  { label: `Monthly (${inputs.paymentMonths}x)`, value: formatGBP2(result.annual / inputs.paymentMonths) },
                  { label: "Monthly (12x)", value: formatGBP2(result.monthly) },
                  { label: "Weekly", value: formatGBP2(result.weekly) },
                  { label: "Band D equivalent", value: formatGBP(BAND_RATES["D"].annual * locMultiplier), bold: true },
                ].map(({ label, value, bold }) => (
                  <div key={label} className={`flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded ${bold ? 'border-t border-[var(--color-primary)]/10 pt-2 mt-1' : ''}`}>
                    <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                    <span className={`text-sm ${bold ? 'font-bold text-[var(--color-text-primary)]' : 'font-semibold text-[var(--color-text-primary)]'} tabular-nums`}>{value}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="rounded-xl border border-[var(--color-primary)]/10 bg-gradient-to-b from-[var(--color-surface)] to-[var(--color-primary)]/2 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/20 transition-all duration-300">
            <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M18 20V10M12 20V4M6 20v-6"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Band Comparison</p>
            </div>
            <div className="flex flex-col gap-2 mt-1">
              {Object.entries(BAND_RATES).map(([b, rates]) => {
                const adjustedAnnual = rates.annual * locMultiplier;
                const barWidth = (adjustedAnnual / (maxAnnual * locMultiplier)) * 100;
                const isSelected = b === inputs.band;
                return (
                  <div
                    key={b}
                    onClick={() => updateInput("band", b)}
                    className={`flex items-center gap-3 group cursor-pointer transition-all duration-200 ${isSelected ? "bg-[var(--color-primary)]/5 px-2 py-1.5 rounded-lg" : "hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded-lg"}`}
                  >
                    <span className={`text-xs w-7 text-right flex-shrink-0 ${isSelected ? "font-semibold text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]"}`}>Band {b}</span>
                    <div className="flex-1 h-5 bg-[var(--color-primary)]/10 rounded overflow-hidden relative">
                      <div
                        className={`h-full rounded transition-all duration-500 ${isSelected ? "bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary)]/80 shadow-sm" : "bg-[var(--color-primary)]/30 group-hover:bg-[var(--color-primary)]/50"}`}
                        style={{ width: `${barWidth}%` }}
                      />
                      {isSelected && (
                        <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white drop-shadow-sm">
                          {formatGBP(result.annual)}/yr
                        </span>
                      )}
                    </div>
                    <span className={`text-xs w-20 text-right flex-shrink-0 tabular-nums ${isSelected ? "font-semibold text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]"}`}>
                      {formatGBP(adjustedAnnual)}/yr
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="bg-[var(--color-primary)]/5 rounded-lg p-2.5 mt-1">
              <p className="text-xs text-[var(--color-text-primary)]">
                <span className="inline-block w-3 h-3 bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary)]/80 rounded-sm mr-1.5 align-middle" />
                <strong>Your band (Band {inputs.band})</strong> — {formatGBP(result.annual)}/yr in {LOCAL_AUTHORITIES[inputs.localAuthority]?.label.split("(")[0].trim()}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--color-primary)]/10 bg-gradient-to-b from-[var(--color-surface)] to-[var(--color-primary)]/2 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/20 transition-all duration-300">
            <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <rect x="2" y="4" width="20" height="16" rx="2"/>
                <path d="M7 15h0M2 9.5h20"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Payment Options</p>
            </div>
            {[
              { label: "Monthly (×10 months)", value: formatGBP2(result.annual / 10) },
              { label: "Monthly (×12 months)", value: formatGBP2(result.annual / 12) },
              { label: "Weekly", value: formatGBP2(result.weekly) },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-150 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
              </div>
            ))}
            <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 rounded-lg p-2.5 mt-1">
              <p className="text-xs text-[var(--color-warning)]">
                <strong>Tip:</strong> Paying over 12 months instead of 10 means spreading the same annual cost — but some councils charge more for 12 payments.
              </p>
            </div>
          </div>
        </>
      }
    />
  );
}
