"use client";

import { useState, useEffect, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { Button } from "@/components/ui/Button";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { clampNumber } from "@/lib/validation";

// Tax-Free Childcare annual limit per child (2024-25)
const TAX_FREE_CHILDCARE_ANNUAL_LIMIT = 10000;
const TAX_FREE_CHILDCARE_RATE = 0.20;

// UK bank holidays for free hours context
const UK_BANK_HOLIDAYS_ENGLAND = 8;

type NurseryType = "nursery" | "childminder" | "au_pair";
type Region = "london" | "rest_of_uk";

interface ChildcareInputs {
  childAge: number;
  nurseryType: NurseryType;
  hoursPerWeek: number;
  hourlyRate: number;
  numChildren: number;
  region: Region;
  eligible30Hours: boolean;
  useTaxFreeChildcare: boolean;
  employerVoucherWeekly: number;
  annualInflation: number;
}

const INITIAL: ChildcareInputs = {
  childAge: 2,
  nurseryType: "nursery",
  hoursPerWeek: 40,
  hourlyRate: 7.25,
  numChildren: 1,
  region: "london",
  eligible30Hours: false,
  useTaxFreeChildcare: true,
  employerVoucherWeekly: 0,
  annualInflation: 4,
};

const STORAGE_KEY = "uk-childcare-cost-scenarios";

interface ChildcareScenario {
  id: string;
  label: string;
  inputs: ChildcareInputs;
}

const NURSERY_TYPE_OPTIONS = [
  { value: "nursery", label: "Nursery" },
  { value: "childminder", label: "Childminder" },
  { value: "au_pair", label: "Au pair / nanny" },
];

const REGION_OPTIONS = [
  { value: "london", label: "London" },
  { value: "rest_of_uk", label: "Rest of UK" },
];

const AVERAGE_RATES: Record<Region, number> = {
  london: 290,
  rest_of_uk: 140,
};

function computeCosts(inputs: ChildcareInputs) {
  // Guard against non-finite values - return zero results
  if (!Number.isFinite(inputs.hourlyRate) ||
      !Number.isFinite(inputs.hoursPerWeek) ||
      !Number.isFinite(inputs.numChildren) ||
      !Number.isFinite(inputs.employerVoucherWeekly)) {
    return {
      weeklyGrossCost: 0,
      monthlyGrossCost: 0,
      annualGrossCost: 0,
      weeklyNetCost: 0,
      monthlyNetCost: 0,
      annualNetCost: 0,
      freeHoursSaving: 0,
      taxFreeSaving: 0,
      voucherAnnualSaving: 0,
      totalSupport: 0,
      effectiveHourlyRate: 0,
    };
  }

  // Clamp inputs to valid ranges
  const childAge = clampNumber(inputs.childAge, 0, 17);
  const hoursPerWeek = clampNumber(inputs.hoursPerWeek, 0, 168);
  const hourlyRate = Math.max(0, inputs.hourlyRate);
  const numChildren = clampNumber(inputs.numChildren, 1, 10);
  const employerVoucherWeekly = Math.max(0, inputs.employerVoucherWeekly);

  const effectiveHourlyRate = hourlyRate > 0
    ? hourlyRate
    : AVERAGE_RATES[inputs.region] / 40;

  const weeklyGrossCost = inputs.nurseryType === "au_pair"
    ? hourlyRate * hoursPerWeek * numChildren
    : effectiveHourlyRate * hoursPerWeek * numChildren;

  const monthlyGrossCost = weeklyGrossCost * (52 / 12);
  const annualGrossCost = weeklyGrossCost * 52;

  // 15 free hours (England, age 3-4)
  const ageEligible15 = childAge >= 3 && childAge <= 4;
  const free15WeeklyHours = ageEligible15 ? Math.min(hoursPerWeek, 15) : 0;
  const free15WeeklySaving = ageEligible15
    ? free15WeeklyHours * effectiveHourlyRate * numChildren
    : 0;

  // 30 free hours (income-eligible, age 3-4)
  const ageEligible30 = childAge >= 3 && childAge <= 4;
  const free30WeeklyHours = ageEligible30 && inputs.eligible30Hours
    ? Math.min(hoursPerWeek, 30)
    : 0;
  const free30WeeklySaving = ageEligible30 && inputs.eligible30Hours
    ? free30WeeklyHours * effectiveHourlyRate * numChildren
    : 0;

  const freeHoursSaving = Math.max(free15WeeklySaving, free30WeeklySaving);

  // Tax-Free Childcare: 20% on up to £10,000/child/year (max £2,000 saved per child)
  const taxFreeAnnualEligible = Math.min(annualGrossCost, TAX_FREE_CHILDCARE_ANNUAL_LIMIT * numChildren);
  const taxFreeSaving = inputs.useTaxFreeChildcare ? taxFreeAnnualEligible * TAX_FREE_CHILDCARE_RATE : 0;

  // Employer childcare vouchers reduce net cost
  const voucherAnnualSaving = employerVoucherWeekly * 52;

  // Net cost after all support
  const annualNetCost = Math.max(0, annualGrossCost - freeHoursSaving * 52 - taxFreeSaving - voucherAnnualSaving);
  const monthlyNetCost = annualNetCost / 12;
  const weeklyNetCost = annualNetCost / 52;

  return {
    weeklyGrossCost,
    monthlyGrossCost,
    annualGrossCost,
    weeklyNetCost,
    monthlyNetCost,
    annualNetCost,
    freeHoursSaving,
    taxFreeSaving,
    voucherAnnualSaving,
    totalSupport: freeHoursSaving * 52 + taxFreeSaving + voucherAnnualSaving,
    effectiveHourlyRate,
  };
}

function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

export function UkChildcareCostCalculator() {
  const [inputs, setInputs] = useState<ChildcareInputs>(INITIAL);
  const [compareInputs, setCompareInputs] = useState<ChildcareInputs>({ ...INITIAL, hoursPerWeek: 25, numChildren: 2 });
  const [compareMode, setCompareMode] = useState(false);
  const [scenarioMode, setScenarioMode] = useState<"single" | "best" | "worst" | "expected">("single");
  const [savedScenarios, setSavedScenarios] = useState<ChildcareScenario[]>([]);
  const [scenarioLabel, setScenarioLabel] = useState("");
  const [copied, setCopied] = useState(false);
  const [yearsToProject, setYearsToProject] = useState(5);

  // Load scenarios from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setSavedScenarios(JSON.parse(saved));
      }
    } catch {
      // corrupt data — ignore
    }
  }, []);

  const update = <K extends keyof ChildcareInputs>(key: K, value: ChildcareInputs[K]) =>
    setInputs(prev => ({ ...prev, [key]: value }));

  const updateCompare = <K extends keyof ChildcareInputs>(key: K, value: ChildcareInputs[K]) =>
    setCompareInputs(prev => ({ ...prev, [key]: value }));

  const result = computeCosts(inputs);
  const compareResult = compareMode ? computeCosts(compareInputs) : null;

  // Scenario analysis
  const scenarioConfigs = {
    best: { ...inputs, useTaxFreeChildcare: true, eligible30Hours: true, employerVoucherWeekly: 55, annualInflation: 2 },
    worst: { ...inputs, useTaxFreeChildcare: false, eligible30Hours: false, employerVoucherWeekly: 0, annualInflation: 8 },
    expected: { ...inputs, useTaxFreeChildcare: true, eligible30Hours: false, employerVoucherWeekly: 28, annualInflation: 4 },
  };
  const scenarios = {
    best: computeCosts(scenarioConfigs.best),
    worst: computeCosts(scenarioConfigs.worst),
    expected: computeCosts(scenarioConfigs.expected),
  };

  // Multi-year projection
  const projectYear = (base: number, year: number) =>
    base * Math.pow(1 + inputs.annualInflation / 100, year - 1);

  const projectionData = Array.from({ length: yearsToProject }, (_, i) => {
    const yr = i + 1;
    return {
      year: yr,
      gross: Math.round(projectYear(result.annualGrossCost, yr)),
      net: Math.round(projectYear(result.annualNetCost, yr)),
      support: Math.round(projectYear(result.totalSupport, yr)),
    };
  });

  // Chart data
  const chartData = [
    { name: "Gross Cost", value: result.annualGrossCost, color: "#1e3a5f" },
    { name: "Free Hours", value: result.freeHoursSaving * 52, color: "#22c55e" },
    { name: "Tax-Free", value: result.taxFreeSaving, color: "#3b82f6" },
    { name: "Vouchers", value: result.voucherAnnualSaving, color: "#8b5cf6" },
  ].filter(d => d.value > 0);

  function saveScenario() {
    const scenario: ChildcareScenario = { id: generateId(), label: scenarioLabel || `Scenario ${savedScenarios.length + 1}`, inputs: { ...inputs } };
    const updated = [...savedScenarios, scenario];
    setSavedScenarios(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setScenarioLabel("");
  }

  function loadScenario(s: ChildcareScenario) {
    setInputs(s.inputs);
  }

  function deleteScenario(id: string) {
    const updated = savedScenarios.filter(s => s.id !== id);
    setSavedScenarios(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  function copyToClipboard() {
    const text = `Childcare Cost Calculation
Children: ${inputs.numChildren} × ${inputs.hoursPerWeek}h/week
Nursery: ${inputs.nurseryType} · ${inputs.region}
Gross: ${formatGBP(result.annualGrossCost)}/year
Net: ${formatGBP(result.annualNetCost)}/year
Support: ${formatGBP(result.totalSupport)}/year
  Free hours: ${formatGBP(result.freeHoursSaving * 52)}
  Tax-Free: ${formatGBP(result.taxFreeSaving)}
  Vouchers: ${formatGBP(result.voucherAnnualSaving)}`;
    navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }

  function downloadCSV() {
    const headers = ["Year", "Gross Cost", "Net Cost", "Government Support"];
    const rows = projectionData.map(d => [d.year, d.gross, d.net, d.support]);
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "childcare-cost-projection.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-pink-500/10 border border-primary/15 p-6 animate-fade-in-up">
        <div className="absolute -top-8 -right-8 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-pink-500/10 rounded-full blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-pink-600 flex items-center justify-center shadow-lg shadow-primary/20">
            <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-secondary mb-1">Family Planning</p>
            <h2 className="font-serif text-2xl text-primary mb-1">Childcare Cost Calculator</h2>
            <p className="text-sm text-secondary leading-relaxed">Calculate the true cost of childcare with government support, free hours, and projections</p>
          </div>
        </div>
      </div>

      {/* Controls bar */}
      <div className="flex flex-wrap gap-3 animate-slide-up" style={{ animationDelay: '25ms' }}>
        <Button variant="secondary" size="sm" onClick={copyToClipboard} className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
          {copied ? "Copied!" : "Copy Results"}
        </Button>
        <Button variant="secondary" size="sm" onClick={downloadCSV} className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Download CSV
        </Button>
        <label className="flex items-center gap-2 text-sm text-secondary cursor-pointer">
          <input type="checkbox" checked={compareMode} onChange={e => setCompareMode(e.target.checked)} className="rounded border-primary/30 text-primary" />
          Compare Mode
        </label>
        <div className="flex items-center gap-2 ml-auto">
          <select
            value={scenarioMode}
            onChange={e => setScenarioMode(e.target.value as typeof scenarioMode)}
            className="text-sm border border-primary/20 rounded px-2 py-1 bg-surface text-primary"
          >
            <option value="single">Single View</option>
            <option value="best">Best Case</option>
            <option value="worst">Worst Case</option>
            <option value="expected">Expected Case</option>
          </select>
        </div>
      </div>

      {/* Scenario analysis panel */}
      {scenarioMode !== "single" && (
        <div className="rounded-2xl border border-primary/15 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg transition-all duration-300">
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${scenarioMode === "best" ? "bg-green-100" : scenarioMode === "worst" ? "bg-red-100" : "bg-amber-100"}`}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={scenarioMode === "best" ? "text-green-700" : scenarioMode === "worst" ? "text-red-700" : "text-amber-700"}>
                {scenarioMode === "best" ? <><polyline points="20 6 9 17 4 12"/></> : scenarioMode === "worst" ? <><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></> : <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>}
              </svg>
            </div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              {scenarioMode === "best" ? "Best Case" : scenarioMode === "worst" ? "Worst Case" : "Expected Case"} Scenario
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-xs text-green-700 font-medium mb-1">Best Case</p>
              <p className="font-serif text-lg text-green-800">{formatGBP(scenarios.best.annualNetCost)}/yr</p>
              <p className="text-xs text-green-600">TFC + 30h + vouchers</p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-xs text-amber-700 font-medium mb-1">Expected</p>
              <p className="font-serif text-lg text-amber-800">{formatGBP(scenarios.expected.annualNetCost)}/yr</p>
              <p className="text-xs text-amber-600">TFC + partial vouchers</p>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-xs text-red-700 font-medium mb-1">Worst Case</p>
              <p className="font-serif text-lg text-red-800">{formatGBP(scenarios.worst.annualNetCost)}/yr</p>
              <p className="text-xs text-red-600">No support</p>
            </div>
          </div>
          <div className="flex gap-4 text-xs text-secondary">
            <span>Saving vs worst case: <strong className="text-green-700">{formatGBP(scenarios.worst.annualNetCost - scenarios.best.annualNetCost)}/yr</strong></span>
            <span>Expected range: <strong>{formatGBP(scenarios.best.annualNetCost)} - {formatGBP(scenarios.worst.annualNetCost)}</strong></span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          {/* Visual divider */}
          <div className="lg:hidden flex items-center gap-4 animate-fade-in-up" style={{ animationDelay: '280ms' }}>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
            <span className="text-xs text-secondary/60 uppercase tracking-widest font-medium">Inputs</span>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
          </div>
          {compareMode && (
            <div className="rounded-card border-2 border-dashed border-primary/30 bg-primary/5 p-4 animate-slide-up">
              <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">Comparison Scenario</p>
              <div className="grid grid-cols-2 gap-4">
                <InputField
                  label="Hours per week"
                  value={compareInputs.hoursPerWeek > 0 ? compareInputs.hoursPerWeek.toString() : ""}
                  onChange={v => { const raw = v.replace(/[^0-9]/g, ""); updateCompare("hoursPerWeek", Math.min(50, Math.max(5, Number(raw) || 40))); }}
                />
                <InputField
                  label="Number of children"
                  value={compareInputs.numChildren > 0 ? compareInputs.numChildren.toString() : ""}
                  onChange={v => { const raw = v.replace(/[^0-9]/g, ""); updateCompare("numChildren", Math.min(10, Math.max(1, Number(raw) || 1))); }}
                />
              </div>
              <div className="mt-2 text-sm text-secondary">
                Net cost: <strong className="text-primary">{formatGBP(compareResult?.annualNetCost ?? 0)}/yr</strong>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 animate-slide-up" style={{ animationDelay: '50ms' }}>
            <SelectField
              label="Child's age"
              value={inputs.childAge.toString()}
              onChange={e => update("childAge", Number(e.target.value))}
              options={[
                { value: "0", label: "Under 1" }, { value: "1", label: "1 year old" },
                { value: "2", label: "2 years old" }, { value: "3", label: "3 years old" },
                { value: "4", label: "4 years old" }, { value: "5", label: "5 years old (Reception)" },
              ]}
            />
            <SelectField
              label="Childcare type"
              value={inputs.nurseryType}
              onChange={e => update("nurseryType", e.target.value as NurseryType)}
              options={NURSERY_TYPE_OPTIONS}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 animate-slide-up" style={{ animationDelay: '100ms' }}>
            <SelectField
              label="Region"
              value={inputs.region}
              onChange={e => update("region", e.target.value as Region)}
              options={REGION_OPTIONS}
            />
            <InputField
              label="Number of children"
              value={inputs.numChildren > 0 ? inputs.numChildren.toString() : ""}
              onChange={v => { const raw = v.replace(/[^0-9]/g, ""); update("numChildren", Math.min(10, Math.max(1, Number(raw) || 1))); }}
              helper="Sibling discount may apply"
              max={10}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '125ms' }}>
            <SliderInput
              label="Hours per week"
              value={inputs.hoursPerWeek}
              onChange={v => update("hoursPerWeek", v)}
              min={5}
              max={50}
              step={1}
              formatValue={v => `${v}h`}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
            <InputField
              label="Hourly rate"
              prefix="£"
              value={inputs.hourlyRate > 0 ? inputs.hourlyRate.toFixed(2) : ""}
              onChange={v => { const raw = v.replace(/[^0-9.]/g, ""); const parsed = Math.min(200, Number(raw) || 0); update("hourlyRate", parsed); }}
              helper={inputs.hourlyRate === 0 ? `Average: £${AVERAGE_RATES[inputs.region]}/week nursery` : undefined}
              max={200}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '175ms' }}>
            <SliderInput
              label="Annual cost inflation"
              value={inputs.annualInflation}
              onChange={v => update("annualInflation", v)}
              min={0}
              max={12}
              step={0.5}
              formatValue={v => `${v}%`}
              helper="Childcare costs have historically outpaced general inflation"
            />
          </div>

          {/* Government Support */}
          <div className="rounded-2xl border border-primary/15 bg-gradient-to-br from-surface to-green-50/30 p-5 flex flex-col gap-4 animate-slide-up hover:border-green-500/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Government Support</p>
            </div>
            <label className="flex items-start gap-3 cursor-pointer hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <input type="checkbox" checked={inputs.eligible30Hours} onChange={e => update("eligible30Hours", e.target.checked)} className="mt-0.5 accent-primary" />
              <div>
                <span className="text-sm font-medium text-primary">30 Hours Free Childcare</span>
                <p className="text-xs text-secondary mt-0.5">Income-based. Children aged 3-4 in England. Both parents working min. 16h/week at NLW.</p>
              </div>
            </label>
            <label className="flex items-start gap-3 cursor-pointer hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <input type="checkbox" checked={inputs.useTaxFreeChildcare} onChange={e => update("useTaxFreeChildcare", e.target.checked)} className="mt-0.5 accent-primary" />
              <div>
                <span className="text-sm font-medium text-primary">Tax-Free Childcare</span>
                <p className="text-xs text-secondary mt-0.5">20% top-up on childcare costs up to £10,000/child/year (£2,000 saved max).</p>
              </div>
            </label>
            <InputField
              label="Employer childcare vouchers (weekly)"
              prefix="£"
              value={inputs.employerVoucherWeekly > 0 ? inputs.employerVoucherWeekly.toFixed(2) : ""}
              onChange={v => { const raw = v.replace(/[^0-9.]/g, ""); const parsed = Math.min(500, Number(raw) || 0); update("employerVoucherWeekly", parsed); }}
              helper="If your employer offers childcare vouchers"
              max={500}
            />
          </div>

          {/* Save scenario */}
          <div className="flex gap-2 animate-slide-up" style={{ animationDelay: '210ms' }}>
            <input
              type="text"
              placeholder="Scenario name..."
              value={scenarioLabel}
              onChange={e => setScenarioLabel(e.target.value)}
              className="flex-1 text-sm border border-primary/20 rounded px-3 py-2 bg-surface text-primary"
            />
            <Button variant="primary" size="sm" onClick={saveScenario} className="whitespace-nowrap">
              Save Scenario
            </Button>
          </div>

          {/* Saved scenarios */}
          {savedScenarios.length > 0 && (
            <div className="rounded-card border border-primary/20 bg-surface p-4 animate-slide-up">
              <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">Saved Scenarios ({savedScenarios.length})</p>
              <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
                {savedScenarios.map(s => (
                  <div key={s.id} className="flex items-center justify-between gap-2 bg-primary/5 rounded p-2 hover:bg-primary/10 transition-colors">
                    <div className="flex-1 min-w-0 cursor-pointer" onClick={() => loadScenario(s)}>
                      <p className="text-sm font-medium text-primary truncate">{s.label}</p>
                      <p className="text-xs text-secondary">{s.inputs.numChildren} child(ren) · {s.inputs.region}</p>
                    </div>
                    <button onClick={() => deleteScenario(s.id)} className="text-red-500 hover:text-red-700 p-1">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {inputs.childAge >= 3 && !inputs.eligible30Hours && (
            <div className="bg-green-50 border border-green-300 rounded-card p-4 animate-slide-up">
              <p className="text-xs text-green-800 leading-relaxed">
                <strong>15 free hours:</strong> Your child (age 3-4) qualifies for 15 free hours/week in England.
                {inputs.region === "london" ? " London's higher nursery rates mean the saving is more valuable." : " Combined with Tax-Free Childcare, this covers most part-time nursery needs."}
              </p>
            </div>
          )}
          {inputs.eligible30Hours && (
            <div className="bg-green-50 border border-green-300 rounded-card p-4 animate-slide-up">
              <p className="text-xs text-green-800 leading-relaxed">
                <strong>30 free hours active:</strong> {formatGBP(result.freeHoursSaving)}/week saving. Note: only applies during term-time; some providers charge a top-up fee during holidays.
              </p>
            </div>
          )}
          {inputs.childAge < 3 && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4 animate-slide-up">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Free hours:</strong> Available for children aged 3-4 in England. Under 3s may qualify for 15 free hours if the parent is working 16h+/week.
              </p>
            </div>
          )}
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {compareMode ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-4 hover:border-primary/30 hover:shadow-lg hover:scale-[1.02] transition-all duration-300">
                  <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">Primary</p>
                  <p className="font-serif text-2xl text-primary">{formatGBP(result.annualNetCost)}</p>
                  <p className="text-xs text-secondary">Net/year</p>
                </div>
                <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-4 hover:border-primary/30 hover:shadow-lg hover:scale-[1.02] transition-all duration-300">
                  <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">Compare</p>
                  <p className="font-serif text-2xl text-primary">{formatGBP(compareResult?.annualNetCost ?? 0)}</p>
                  <p className="text-xs text-secondary">Net/year</p>
                </div>
              </div>
              <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 hover:border-primary/30 hover:shadow-lg hover:scale-[1.02] transition-all duration-300">
                <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">Difference</p>
                <p className={`font-serif text-2xl ${(result.annualNetCost - (compareResult?.annualNetCost ?? 0)) > 0 ? "text-red-600" : "text-green-700"}`}>
                  {(result.annualNetCost - (compareResult?.annualNetCost ?? 0)) > 0 ? "+" : ""}{formatGBP(result.annualNetCost - (compareResult?.annualNetCost ?? 0))}/yr
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '100ms' }}>
                <ResultCard
                  label="Weekly Net Cost"
                  value={formatGBP2(result.weeklyNetCost)}
                  sublabel={`${formatGBP2(result.monthlyNetCost)}/month · ${formatGBP2(result.annualNetCost)}/year`}
                  variant="primary"
                />
              </div>

              {/* Cost breakdown chart */}
              {chartData.length > 0 && (
                <div className="rounded-2xl border border-primary/15 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:border-primary/25 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '125ms' }}>
                  <div className="flex items-center gap-2">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                      <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
                    </svg>
                    <p className="text-xs uppercase tracking-wider text-primary font-medium">Cost Breakdown</p>
                  </div>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 10, left: 60, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis type="number" tickFormatter={v => `£${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10, fill: '#6b7280' }} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} width={60} />
                        <Tooltip formatter={(value: number) => formatGBP(value)} contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '12px' }} />
                        <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Government support breakdown */}
              <div className="rounded-2xl border border-primary/15 bg-gradient-to-br from-surface to-green-50/30 p-5 flex flex-col gap-3 animate-slide-up hover:border-green-500/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '150ms' }}>
                <div className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">Government Support</p>
                </div>
                <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">15/30 free hours</span>
                  <span className="text-sm font-semibold text-green-700 tabular-nums">{formatGBP2(result.freeHoursSaving * 52)}/yr</span>
                </div>
                {inputs.useTaxFreeChildcare && (
                  <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                    <span className="text-sm text-secondary">Tax-Free Childcare (20%)</span>
                    <span className="text-sm font-semibold text-green-700 tabular-nums">{formatGBP2(result.taxFreeSaving)}/yr</span>
                  </div>
                )}
                {inputs.employerVoucherWeekly > 0 && (
                  <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                    <span className="text-sm text-secondary">Employer vouchers</span>
                    <span className="text-sm font-semibold text-green-700 tabular-nums">{formatGBP2(result.voucherAnnualSaving)}/yr</span>
                  </div>
                )}
                <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-primary">Total support</span>
                  <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP2(result.totalSupport)}/yr</span>
                </div>
              </div>

              {/* Annual summary */}
              <div className="rounded-2xl border border-primary/15 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:border-primary/25 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '200ms' }}>
                <div className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">Annual Summary</p>
                </div>
                <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">Gross annual cost</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(result.annualGrossCost)}</span>
                </div>
                <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">Government support</span>
                  <span className="text-sm font-semibold text-green-700 tabular-nums">-{formatGBP2(result.totalSupport)}</span>
                </div>
                <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-primary">Net annual cost</span>
                  <span className="text-sm font-bold text-primary tabular-nums">{formatGBP2(result.annualNetCost)}</span>
                </div>
                <div className="bg-primary/5 rounded-lg p-3 mt-1">
                  <p className="text-xs text-secondary">
                    Effective hourly rate: <strong className="text-primary">{formatGBP(result.effectiveHourlyRate)}/hr</strong> (after all support)
                  </p>
                </div>
              </div>
            </>
          )}

          {/* Multi-year projection */}
          <div className="rounded-2xl border border-primary/15 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:border-primary/25 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">{yearsToProject}-Year Cost Projection</p>
            </div>
            <SliderInput
              label="Years to project"
              value={yearsToProject}
              onChange={setYearsToProject}
              min={1}
              max={10}
              step={1}
              formatValue={v => `${v}yr`}
            />
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={projectionData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="year" tickFormatter={v => `Yr ${v}`} tick={{ fontSize: 10, fill: '#6b7280' }} />
                  <YAxis tickFormatter={v => `£${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10, fill: '#6b7280' }} width={50} />
                  <Tooltip formatter={(value: number) => formatGBP(value)} labelFormatter={l => `Year ${l}`} contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar dataKey="gross" name="Gross Cost" fill="#1e3a5f" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="net" name="Net Cost" fill="#22c55e" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex gap-4 text-xs text-secondary">
              <span className="flex items-center gap-1"><span className="w-3 h-3 bg-primary rounded" />Gross</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 bg-green-500 rounded" />Net</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
