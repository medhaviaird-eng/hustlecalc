"use client";

import { useState, useEffect, useCallback } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

type ViewMode = "single" | "compare" | "scenarios";
type ScenarioType = "best" | "expected" | "worst";

interface PropertyInputs {
  propertyValue: number;
  monthlyRent: number;
  voidWeeks: number;
  mortgagePayment: number;
  annualMaintenance: number;
  insurance: number;
  lettingFees: number;
  incomeTaxBand: string;
}

interface SavedProperty {
  name: string;
  inputs: PropertyInputs;
}

interface CashFlowYear {
  year: number;
  grossRent: number;
  voidLoss: number;
  netRent: number;
  mortgage: number;
  maintenance: number;
  insurance: number;
  lettingFees: number;
  netProfit: number;
  tax: number;
  netAfterTax: number;
}

const RATES: Record<string, number> = { basic: 0.20, higher: 0.40, additional: 0.45 };

function calculatePropertyProfit(inputs: PropertyInputs): {
  grossRentAnnual: number;
  voidLoss: number;
  netRent: number;
  mortgageAnnual: number;
  lettingFeeAnnual: number;
  allowableDeductions: number;
  netProfit: number;
  taxOnProfit: number;
  netAfterTax: number;
  grossYield: number;
  netYield: number;
} {
  const { propertyValue, monthlyRent, voidWeeks, mortgagePayment, annualMaintenance, insurance, lettingFees, incomeTaxBand } = inputs;
  const grossRentAnnual = monthlyRent * 12;
  const voidLoss = (monthlyRent * voidWeeks) / 52 * 12;
  const netRent = grossRentAnnual - voidLoss;
  const mortgageAnnual = mortgagePayment * 12;
  const lettingFeeAnnual = netRent * (lettingFees / 100);
  const allowableDeductions = mortgageAnnual + annualMaintenance + insurance + lettingFeeAnnual;
  const netProfit = netRent - allowableDeductions;
  const taxOnProfit = netProfit > 0 ? netProfit * (RATES[incomeTaxBand] ?? 0.20) : 0;
  const netAfterTax = netProfit - taxOnProfit;
  const grossYield = (grossRentAnnual / propertyValue) * 100;
  const netYield = (netAfterTax / propertyValue) * 100;

  return { grossRentAnnual, voidLoss, netRent, mortgageAnnual, lettingFeeAnnual, allowableDeductions, netProfit, taxOnProfit, netAfterTax, grossYield, netYield };
}

function generateCashFlow(inputs: PropertyInputs, years: number): CashFlowYear[] {
  const data: CashFlowYear[] = [];
  let runningVoidWeeks = inputs.voidWeeks;
  let runningMaintenance = inputs.annualMaintenance;

  for (let year = 1; year <= years; year++) {
    // Scenario variations
    if (year > 1) {
      runningVoidWeeks = Math.max(0, inputs.voidWeeks + Math.floor(Math.random() * 3) - 1);
      runningMaintenance = inputs.annualMaintenance * (1 + (year - 1) * 0.02);
    }

    const yearInputs = { ...inputs, voidWeeks: runningVoidWeeks, annualMaintenance: runningMaintenance };
    const { grossRentAnnual, voidLoss, netRent, mortgageAnnual, lettingFeeAnnual, netProfit, taxOnProfit, netAfterTax } = calculatePropertyProfit(yearInputs);

    data.push({
      year,
      grossRent: grossRentAnnual,
      voidLoss,
      netRent,
      mortgage: mortgageAnnual,
      maintenance: runningMaintenance,
      insurance: inputs.insurance,
      lettingFees: lettingFeeAnnual,
      netProfit,
      tax: taxOnProfit,
      netAfterTax,
    });
  }
  return data;
}

export function UkLandlordProfitCalculator() {
  const [viewMode, setViewMode] = useState<ViewMode>("single");
  const [projectionYears, setProjectionYears] = useState(5);

  const [inputs, setInputs] = useState<PropertyInputs>({
    propertyValue: 250000,
    monthlyRent: 1200,
    voidWeeks: 2,
    mortgagePayment: 600,
    annualMaintenance: 1200,
    insurance: 200,
    lettingFees: 8,
    incomeTaxBand: "basic",
  });

  // Comparison state
  const [compareInputs, setCompareInputs] = useState<PropertyInputs>({
    propertyValue: 300000,
    monthlyRent: 1500,
    voidWeeks: 1,
    mortgagePayment: 800,
    annualMaintenance: 1500,
    insurance: 250,
    lettingFees: 6,
    incomeTaxBand: "basic",
  });

  // Scenarios state
  const [scenarios, setScenarios] = useState<Record<ScenarioType, PropertyInputs>>({
    best: { ...inputs, voidWeeks: 0, monthlyRent: inputs.monthlyRent * 1.1, annualMaintenance: inputs.annualMaintenance * 0.8 },
    expected: { ...inputs },
    worst: { ...inputs, voidWeeks: 8, monthlyRent: inputs.monthlyRent * 0.85, annualMaintenance: inputs.annualMaintenance * 1.5 },
  });

  // Saved properties
  const [savedProperties, setSavedProperties] = useState<SavedProperty[]>([]);
  const [propertyName, setPropertyName] = useState("");

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("uk-landlord-properties");
      if (saved) setSavedProperties(JSON.parse(saved));
    } catch {}
  }, []);

  const saveProperty = useCallback(() => {
    if (!propertyName.trim()) return;
    const newProperty: SavedProperty = { name: propertyName, inputs };
    const updated = [...savedProperties, newProperty].slice(-5);
    setSavedProperties(updated);
    try {
      localStorage.setItem("uk-landlord-properties", JSON.stringify(updated));
    } catch {}
    setPropertyName("");
  }, [propertyName, inputs, savedProperties]);

  const loadProperty = useCallback((property: SavedProperty) => {
    setInputs(property.inputs);
  }, []);

  const deleteProperty = useCallback((name: string) => {
    const updated = savedProperties.filter(p => p.name !== name);
    setSavedProperties(updated);
    try {
      localStorage.setItem("uk-landlord-properties", JSON.stringify(updated));
    } catch {}
  }, [savedProperties]);

  const updateInput = <K extends keyof PropertyInputs>(key: K, value: PropertyInputs[K]) => {
    setInputs(prev => ({ ...prev, [key]: value }));
    // Keep scenarios in sync for "expected"
    setScenarios(prev => ({ ...prev, expected: { ...prev.expected, [key]: value } }));
  };

  const exportCSV = useCallback(() => {
    const result = calculatePropertyProfit(inputs);
    const headers = ["Metric", "Value"];
    const rows = [
      ["Property Value", inputs.propertyValue.toString()],
      ["Monthly Rent", inputs.monthlyRent.toString()],
      ["Void Weeks", inputs.voidWeeks.toString()],
      ["Mortgage Payment", inputs.mortgagePayment.toString()],
      ["Annual Maintenance", inputs.annualMaintenance.toString()],
      ["Insurance", inputs.insurance.toString()],
      ["Letting Fees", `${inputs.lettingFees}%`],
      ["Tax Band", inputs.incomeTaxBand],
      [],
      ["Gross Rent (Annual)", result.grossRentAnnual.toFixed(2)],
      ["Void Loss", result.voidLoss.toFixed(2)],
      ["Net Rent", result.netRent.toFixed(2)],
      ["Mortgage (Annual)", result.mortgageAnnual.toFixed(2)],
      ["Letting Fees", result.lettingFeeAnnual.toFixed(2)],
      ["Net Profit (Pre-tax)", result.netProfit.toFixed(2)],
      ["Tax", result.taxOnProfit.toFixed(2)],
      ["Net Profit (After-tax)", result.netAfterTax.toFixed(2)],
      [],
      ["Gross Yield", `${result.grossYield.toFixed(2)}%`],
      ["Net Yield (After-tax)", `${result.netYield.toFixed(2)}%`],
    ];

    if (viewMode === "scenarios") {
      rows.push([], ["Scenario Comparison"]);
      (["best", "expected", "worst"] as ScenarioType[]).forEach(type => {
        const s = scenarios[type];
        const r = calculatePropertyProfit(s);
        rows.push([`${type.charAt(0).toUpperCase() + type.slice(1)} Case`, ""]);
        rows.push(["Net After Tax", r.netAfterTax.toFixed(2)]);
        rows.push(["Net Yield", `${r.netYield.toFixed(2)}%`]);
      });
    }

    const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "landlord-profit-analysis.csv";
    a.click();
    URL.revokeObjectURL(url);
  }, [inputs, viewMode, scenarios]);

  const result = calculatePropertyProfit(inputs);
  const compareResult = calculatePropertyProfit(compareInputs);

  return (
    <div className="flex flex-col gap-10">
      {/* Header with tabs */}
      <div className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        </div>
        <div className="flex-1">
          <h2 className="font-serif text-xl text-primary">Landlord Profit Calculator</h2>
          <p className="text-xs text-secondary">Calculate rental property profit after all expenses and tax</p>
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

      {viewMode === "single" && (
        <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
          <div className="flex flex-col gap-6">
            <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <InputField
              label="Property value"
              prefix="£"
              value={inputs.propertyValue.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                updateInput("propertyValue", Number(raw) || 0);
              }}
            />
            </div>
            <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <InputField
              label="Monthly rent achieved"
              prefix="£"
              value={inputs.monthlyRent.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                updateInput("monthlyRent", Number(raw) || 0);
              }}
            />
            </div>
            <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
            <SliderInput
              label="Void weeks per year"
              value={inputs.voidWeeks}
              onChange={(v) => updateInput("voidWeeks", v)}
              min={0}
              max={12}
              step={1}
              formatValue={(v) => `${v} weeks`}
            />
            </div>
            <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
            <InputField
              label="Monthly mortgage payment"
              prefix="£"
              value={inputs.mortgagePayment.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                updateInput("mortgagePayment", Number(raw) || 0);
              }}
            />
            </div>
            <div className="animate-slide-up" style={{ animationDelay: '250ms' }}>
            <InputField
              label="Annual maintenance & repairs"
              prefix="£"
              value={inputs.annualMaintenance.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                updateInput("annualMaintenance", Number(raw) || 0);
              }}
            />
            </div>
            <div className="animate-slide-up" style={{ animationDelay: '300ms' }}>
            <InputField
              label="Annual buildings insurance"
              prefix="£"
              value={inputs.insurance.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                updateInput("insurance", Number(raw) || 0);
              }}
            />
            </div>
            <div className="animate-slide-up" style={{ animationDelay: '350ms' }}>
            <SliderInput
              label="Letting agent fee"
              value={inputs.lettingFees}
              onChange={(v) => updateInput("lettingFees", v)}
              min={0}
              max={20}
              step={1}
              formatValue={(v) => `${v}% of net rent`}
            />
            </div>
            <div className="animate-slide-up" style={{ animationDelay: '400ms' }}>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-primary">Your income tax band</span>
              <select
                value={inputs.incomeTaxBand}
                onChange={(e) => updateInput("incomeTaxBand", e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary"
              >
                <option value="basic">Basic rate (20%)</option>
                <option value="higher">Higher rate (40%)</option>
                <option value="additional">Additional rate (45%)</option>
              </select>
            </div>
            </div>

            {/* Save/Load Property */}
            <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-4" style={{ animationDelay: '450ms' }}>
              <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">Saved Properties</p>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={propertyName}
                  onChange={(e) => setPropertyName(e.target.value)}
                  placeholder="Property name..."
                  className="flex-1 px-2 py-1.5 text-xs border border-primary/20 rounded bg-surface"
                />
                <button onClick={saveProperty} className="px-3 py-1.5 text-xs bg-primary text-white rounded hover:bg-primary/90">
                  Save
                </button>
              </div>
              {savedProperties.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {savedProperties.map((p) => (
                    <button
                      key={p.name}
                      onClick={() => loadProperty(p)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-primary/10 rounded hover:bg-primary/20"
                    >
                      {p.name}
                      <span onClick={(e) => { e.stopPropagation(); deleteProperty(p.name); }} className="text-primary/50 hover:text-primary ml-1">×</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-secondary">No saved properties</p>
              )}
            </div>
          </div>

          <div className="lg:sticky lg:top-8 flex flex-col gap-4">
            <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <ResultCard
              label="Net Annual Profit"
              value={formatGBP(Math.round(result.netAfterTax))}
              sublabel={`${result.netYield.toFixed(1)}% net yield on property value`}
              variant="primary"
            />
            </div>

            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '150ms' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <path d="M9 7h6m-6 4h6m-6 4h4" />
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">Rental P&L</p>
                </div>
                <button onClick={exportCSV} className="text-xs text-primary hover:text-primary/70 flex items-center gap-1">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                  </svg>
                  CSV
                </button>
              </div>
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">Gross rent</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(result.grossRentAnnual)}</span>
              </div>
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">Void loss ({inputs.voidWeeks} wks)</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP(Math.round(result.voidLoss))}</span>
              </div>
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">Mortgage payments</span>
                <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(result.mortgageAnnual)}</span>
              </div>
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">Maintenance</span>
                <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(inputs.annualMaintenance)}</span>
              </div>
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">Insurance</span>
                <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(inputs.insurance)}</span>
              </div>
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">Letting fees ({inputs.lettingFees}%)</span>
                <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(Math.round(result.lettingFeeAnnual))}</span>
              </div>
              <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Net profit (pre-tax)</span>
                <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(result.netProfit))}</span>
              </div>
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">Tax at {(RATES[inputs.incomeTaxBand] * 100).toFixed(0)}%</span>
                <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP(Math.round(result.taxOnProfit))}</span>
              </div>
              <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Net profit (after tax)</span>
                <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(result.netAfterTax))}</span>
              </div>
            </div>

            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '200ms' }}>
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Yield Analysis</p>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Gross yield</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{result.grossYield.toFixed(2)}%</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Net yield (pre-tax)</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{(result.netProfit / inputs.propertyValue * 100).toFixed(2)}%</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Net yield (after tax)</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">{result.netYield.toFixed(2)}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewMode === "compare" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Property A */}
          <div className="flex flex-col gap-6 rounded-card border border-primary/20 bg-surface p-6">
            <h3 className="font-serif text-lg text-primary">Property A</h3>
            <InputField label="Property value" prefix="£" value={inputs.propertyValue.toString()} onChange={(v) => { const raw = v.replace(/[^0-9]/g, ""); setInputs(prev => ({ ...prev, propertyValue: Number(raw) || 0 })); }} />
            <InputField label="Monthly rent" prefix="£" value={inputs.monthlyRent.toString()} onChange={(v) => { const raw = v.replace(/[^0-9]/g, ""); setInputs(prev => ({ ...prev, monthlyRent: Number(raw) || 0 })); }} />
            <SliderInput label="Void weeks" value={inputs.voidWeeks} onChange={(v) => setInputs(prev => ({ ...prev, voidWeeks: v }))} min={0} max={12} step={1} formatValue={(v) => `${v} weeks`} />
            <InputField label="Monthly mortgage" prefix="£" value={inputs.mortgagePayment.toString()} onChange={(v) => { const raw = v.replace(/[^0-9]/g, ""); setInputs(prev => ({ ...prev, mortgagePayment: Number(raw) || 0 })); }} />
            <InputField label="Annual maintenance" prefix="£" value={inputs.annualMaintenance.toString()} onChange={(v) => { const raw = v.replace(/[^0-9]/g, ""); setInputs(prev => ({ ...prev, annualMaintenance: Number(raw) || 0 })); }} />
            <select value={inputs.incomeTaxBand} onChange={(e) => setInputs(prev => ({ ...prev, incomeTaxBand: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary">
              <option value="basic">Basic rate (20%)</option>
              <option value="higher">Higher rate (40%)</option>
              <option value="additional">Additional rate (45%)</option>
            </select>

            <ResultCard label="Net Profit" value={formatGBP(Math.round(result.netAfterTax))} sublabel={`${result.netYield.toFixed(2)}% yield`} variant="primary" />
          </div>

          {/* Property B */}
          <div className="flex flex-col gap-6 rounded-card border border-primary/20 bg-surface p-6">
            <h3 className="font-serif text-lg text-primary">Property B</h3>
            <InputField label="Property value" prefix="£" value={compareInputs.propertyValue.toString()} onChange={(v) => { const raw = v.replace(/[^0-9]/g, ""); setCompareInputs(prev => ({ ...prev, propertyValue: Number(raw) || 0 })); }} />
            <InputField label="Monthly rent" prefix="£" value={compareInputs.monthlyRent.toString()} onChange={(v) => { const raw = v.replace(/[^0-9]/g, ""); setCompareInputs(prev => ({ ...prev, monthlyRent: Number(raw) || 0 })); }} />
            <SliderInput label="Void weeks" value={compareInputs.voidWeeks} onChange={(v) => setCompareInputs(prev => ({ ...prev, voidWeeks: v }))} min={0} max={12} step={1} formatValue={(v) => `${v} weeks`} />
            <InputField label="Monthly mortgage" prefix="£" value={compareInputs.mortgagePayment.toString()} onChange={(v) => { const raw = v.replace(/[^0-9]/g, ""); setCompareInputs(prev => ({ ...prev, mortgagePayment: Number(raw) || 0 })); }} />
            <InputField label="Annual maintenance" prefix="£" value={compareInputs.annualMaintenance.toString()} onChange={(v) => { const raw = v.replace(/[^0-9]/g, ""); setCompareInputs(prev => ({ ...prev, annualMaintenance: Number(raw) || 0 })); }} />
            <select value={compareInputs.incomeTaxBand} onChange={(e) => setCompareInputs(prev => ({ ...prev, incomeTaxBand: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary">
              <option value="basic">Basic rate (20%)</option>
              <option value="higher">Higher rate (40%)</option>
              <option value="additional">Additional rate (45%)</option>
            </select>

            <ResultCard label="Net Profit" value={formatGBP(Math.round(compareResult.netAfterTax))} sublabel={`${compareResult.netYield.toFixed(2)}% yield`} variant="primary" />
          </div>

          {/* Comparison Summary */}
          <div className="lg:col-span-2 rounded-card border border-primary/20 bg-surface p-6">
            <h3 className="font-serif text-lg text-primary mb-4">Comparison Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <p className="text-xs text-secondary mb-1">Profit Difference</p>
                <p className={`font-serif text-xl font-bold ${compareResult.netAfterTax > result.netAfterTax ? "text-green-700" : "text-red-600"}`}>
                  {compareResult.netAfterTax > result.netAfterTax ? "+" : ""}{formatGBP(Math.round(compareResult.netAfterTax - result.netAfterTax))}
                </p>
              </div>
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <p className="text-xs text-secondary mb-1">Yield Difference</p>
                <p className={`font-serif text-xl font-bold ${compareResult.netYield > result.netYield ? "text-green-700" : "text-red-600"}`}>
                  {compareResult.netYield > result.netYield ? "+" : ""}{(compareResult.netYield - result.netYield).toFixed(2)}%
                </p>
              </div>
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <p className="text-xs text-secondary mb-1">Better Investment</p>
                <p className="font-serif text-xl font-bold text-primary">
                  {compareResult.netYield > result.netYield ? "Property B" : "Property A"}
                </p>
              </div>
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <p className="text-xs text-secondary mb-1">Annual Cash Flow</p>
                <p className={`font-serif text-xl font-bold ${result.netAfterTax > 0 ? "text-green-700" : "text-red-600"}`}>
                  {formatGBP(Math.round(result.netAfterTax))}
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
          <div className="flex items-center gap-4 animate-slide-up" style={{ animationDelay: '0ms' }}>
            <SliderInput
              label="Projection years"
              value={projectionYears}
              onChange={setProjectionYears}
              min={1}
              max={10}
              step={1}
              formatValue={(v) => `${v} years`}
            />
            <button onClick={exportCSV} className="self-end px-4 py-2.5 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center gap-2">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
              </svg>
              Export CSV
            </button>
          </div>

          {/* Scenario Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(["best", "expected", "worst"] as ScenarioType[]).map((type) => {
              const s = scenarios[type];
              const r = calculatePropertyProfit(s);
              const cashFlow = generateCashFlow(s, projectionYears);
              const cumulativeProfit = cashFlow.reduce((sum, y) => sum + y.netAfterTax, 0);
              const isCurrent = type === "expected";

              return (
                <div key={type} className={`rounded-card border p-6 flex flex-col gap-4 ${isCurrent ? "border-primary/40 bg-primary/5" : "border-primary/20 bg-surface hover:border-primary/30"}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg text-primary capitalize">{type} case</h3>
                    {isCurrent && <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded">Current</span>}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <InputField label="Value" prefix="£" value={s.propertyValue.toString()} onChange={(v) => { const raw = v.replace(/[^0-9]/g, ""); setScenarios(prev => ({ ...prev, [type]: { ...prev[type], propertyValue: Number(raw) || 0 } })); }} />
                    <InputField label="Rent" prefix="£" value={s.monthlyRent.toString()} onChange={(v) => { const raw = v.replace(/[^0-9]/g, ""); setScenarios(prev => ({ ...prev, [type]: { ...prev[type], monthlyRent: Number(raw) || 0 } })); }} />
                    <SliderInput label="Void" value={s.voidWeeks} onChange={(v) => setScenarios(prev => ({ ...prev, [type]: { ...prev[type], voidWeeks: v } }))} min={0} max={12} step={1} formatValue={(v) => `${v}w`} />
                    <InputField label="Maint." prefix="£" value={s.annualMaintenance.toString()} onChange={(v) => { const raw = v.replace(/[^0-9]/g, ""); setScenarios(prev => ({ ...prev, [type]: { ...prev[type], annualMaintenance: Number(raw) || 0 } })); }} />
                  </div>

                  <ResultCard label="Net Profit" value={formatGBP(Math.round(r.netAfterTax))} sublabel={`${r.netYield.toFixed(2)}% yield`} variant={isCurrent ? "primary" : "neutral"} />

                  {/* Mini cash flow table */}
                  <div className="border-t border-primary/10 pt-3">
                    <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">Cash Flow ({projectionYears}yr)</p>
                    <div className="max-h-40 overflow-y-auto text-xs">
                      <table className="w-full">
                        <thead>
                          <tr className="text-secondary">
                            <th className="text-left py-1">Yr</th>
                            <th className="text-right py-1">Net</th>
                            <th className="text-right py-1">Tax</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cashFlow.map((y) => (
                            <tr key={y.year} className="hover:bg-primary/5">
                              <td className="py-1">{y.year}</td>
                              <td className={`text-right tabular-nums ${y.netAfterTax >= 0 ? "text-green-700" : "text-red-600"}`}>{formatGBP(Math.round(y.netAfterTax))}</td>
                              <td className="text-right tabular-nums text-red-600">-{formatGBP(Math.round(y.tax))}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="border-t border-primary/10 font-semibold">
                            <td className="py-1">Total</td>
                            <td className={`text-right tabular-nums ${cumulativeProfit >= 0 ? "text-green-700" : "text-red-600"}`}>{formatGBP(Math.round(cumulativeProfit))}</td>
                            <td className="text-right tabular-nums text-red-600">-{formatGBP(Math.round(cashFlow.reduce((a, y) => a + y.tax, 0)))}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  <div className="bg-amber-50 border border-amber-300 rounded p-3">
                    <p className="text-xs text-amber-800">
                      {type === "best" && "No voids, higher rent, lower maintenance"}
                      {type === "expected" && "Typical year with normal wear and occasional voids"}
                      {type === "worst" && "More voids, rent pressure, higher repairs needed"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Educational tooltip */}
          <div className="bg-blue-50 border border-blue-300 rounded-card p-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
            <div className="flex items-start gap-2">
              <svg className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 16v-4M12 8h.01"/>
              </svg>
              <p className="text-xs text-blue-800 leading-relaxed">
                <strong>Tax Tip:</strong> As a landlord, you can deduct mortgage interest (restricted to basic rate from 2020), maintenance, insurance, and letting fees from your rental income.
                At {inputs.incomeTaxBand}, you pay {(RATES[inputs.incomeTaxBand] * 100).toFixed(0)}% tax on profits. Consider setting up a limited company for your rental properties to potentially reduce tax.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
