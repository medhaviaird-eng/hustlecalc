"use client";

import { useState, useEffect } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { Button } from "@/components/ui/Button";
import dynamic from "next/dynamic";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { UK_INCOME_TAX_BANDS, TAX_FREE_CHILDCARE } from "@/lib/uk-tax-data";
import { clampNumber } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";

const LazyChildcareCostChart = dynamic(() => import("./charts/ChildcareCostChart").then((m) => m.ChildcareCostChart), { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-xl bg-[var(--color-primary)]/5" /> });
const LazyChildcareProjectionChart = dynamic(() => import("./charts/ChildcareProjectionChart").then((m) => m.ChildcareProjectionChart), { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-xl bg-[var(--color-primary)]/5" /> });

const TAX_FREE_CHILDCARE_ANNUAL_LIMIT = TAX_FREE_CHILDCARE.maxAnnualCostPerChild;
const TAX_FREE_CHILDCARE_RATE = UK_INCOME_TAX_BANDS.basicRate.rate;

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
  if (!Number.isFinite(inputs.hourlyRate) ||
      !Number.isFinite(inputs.hoursPerWeek) ||
      !Number.isFinite(inputs.numChildren) ||
      !Number.isFinite(inputs.employerVoucherWeekly)) {
    return {
      weeklyGrossCost: 0, monthlyGrossCost: 0, annualGrossCost: 0,
      weeklyNetCost: 0, monthlyNetCost: 0, annualNetCost: 0,
      freeHoursSaving: 0, taxFreeSaving: 0, voucherAnnualSaving: 0,
      totalSupport: 0, effectiveHourlyRate: 0,
    };
  }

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

  const ageEligible15 = childAge >= 3 && childAge <= 4;
  const free15WeeklyHours = ageEligible15 ? Math.min(hoursPerWeek, 15) : 0;
  const free15WeeklySaving = ageEligible15
    ? free15WeeklyHours * effectiveHourlyRate * numChildren
    : 0;

  const ageEligible30 = childAge >= 3 && childAge <= 4;
  const free30WeeklyHours = ageEligible30 && inputs.eligible30Hours
    ? Math.min(hoursPerWeek, 30)
    : 0;
  const free30WeeklySaving = ageEligible30 && inputs.eligible30Hours
    ? free30WeeklyHours * effectiveHourlyRate * numChildren
    : 0;

  const freeHoursSaving = Math.max(free15WeeklySaving, free30WeeklySaving);

  const taxFreeAnnualEligible = Math.min(annualGrossCost, TAX_FREE_CHILDCARE_ANNUAL_LIMIT * numChildren);
  const taxFreeSaving = inputs.useTaxFreeChildcare ? taxFreeAnnualEligible * TAX_FREE_CHILDCARE_RATE : 0;

  const voucherAnnualSaving = employerVoucherWeekly * 52;

  const annualNetCost = Math.max(0, annualGrossCost - freeHoursSaving * 52 - taxFreeSaving - voucherAnnualSaving);
  const monthlyNetCost = annualNetCost / 12;
  const weeklyNetCost = annualNetCost / 52;

  return {
    weeklyGrossCost, monthlyGrossCost, annualGrossCost,
    weeklyNetCost, monthlyNetCost, annualNetCost,
    freeHoursSaving, taxFreeSaving, voucherAnnualSaving,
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

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setSavedScenarios(JSON.parse(saved));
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

  const chartData = [
    { name: "Gross Cost", value: result.annualGrossCost, color: "var(--color-chart-gross)" },
    { name: "Free Hours", value: result.freeHoursSaving * 52, color: "var(--color-chart-free-hours)" },
    { name: "Tax-Free", value: result.taxFreeSaving, color: "var(--color-chart-tax-free)" },
    { name: "Vouchers", value: result.voucherAnnualSaving, color: "var(--color-chart-vouchers)" },
  ].filter(d => d.value > 0);

  function saveScenario() {
    const scenario: ChildcareScenario = { id: generateId(), label: scenarioLabel || `Scenario ${savedScenarios.length + 1}`, inputs: { ...inputs } };
    const updated = [...savedScenarios, scenario];
    setSavedScenarios(updated);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch { /* storage full */ }
    setScenarioLabel("");
  }

  function loadScenario(s: ChildcareScenario) { setInputs(s.inputs); }
  function deleteScenario(id: string) {
    const updated = savedScenarios.filter(s => s.id !== id);
    setSavedScenarios(updated);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch { /* storage full */ }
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

  const scenarioPanels = scenarioMode !== "single" ? (
    <div className="rounded-2xl border border-[var(--color-primary)]/15 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${scenarioMode === "best" ? "bg-[var(--color-success)]/20" : scenarioMode === "worst" ? "bg-[var(--color-error)]/20" : "bg-[var(--color-warning)]/20"}`}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={scenarioMode === "best" ? "text-[var(--color-success)]" : scenarioMode === "worst" ? "text-[var(--color-error)]" : "text-[var(--color-warning)]"}>
            {scenarioMode === "best" ? <><polyline points="20 6 9 17 4 12"/></> : scenarioMode === "worst" ? <><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></> : <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>}
          </svg>
        </div>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          {scenarioMode === "best" ? "Best Case" : scenarioMode === "worst" ? "Worst Case" : "Expected Case"} Scenario
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { key: "best", label: "Best Case", cost: scenarios.best.annualNetCost, note: "TFC + 30h + vouchers", bg: "bg-[var(--color-success)]/10 border-[var(--color-success)]/30", text: "text-[var(--color-success)]", subtext: "text-[var(--color-success)]" },
          { key: "expected", label: "Expected", cost: scenarios.expected.annualNetCost, note: "TFC + partial vouchers", bg: "bg-[var(--color-warning)]/10 border-[var(--color-warning)]/30", text: "text-[var(--color-warning)]", subtext: "text-[var(--color-warning)]" },
          { key: "worst", label: "Worst Case", cost: scenarios.worst.annualNetCost, note: "No support", bg: "bg-[var(--color-error)]/10 border-[var(--color-error)]/30", text: "text-[var(--color-error)]", subtext: "text-[var(--color-error)]" },
        ].map(({ key, label, cost, note, bg, text, subtext }) => (
          <div key={key} className={`${bg} border rounded-lg p-3`}>
            <p className={`text-xs font-medium mb-1 ${text}`}>{label}</p>
            <p className={`font-serif text-lg ${text}`}>{formatGBP(cost)}/yr</p>
            <p className={`text-xs ${subtext}`}>{note}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-4 text-xs text-[var(--color-text-secondary)]">
        <span>Saving vs worst case: <strong className="text-[var(--color-success)]">{formatGBP(scenarios.worst.annualNetCost - scenarios.best.annualNetCost)}/yr</strong></span>
        <span>Expected range: <strong>{formatGBP(scenarios.best.annualNetCost)} - {formatGBP(scenarios.worst.annualNetCost)}</strong></span>
      </div>
    </div>
  ) : null;

  const resultsSummary = `Children: ${inputs.numChildren}, Age: ${inputs.childAge}, Type: ${inputs.nurseryType}, Region: ${inputs.region}, Hours: ${inputs.hoursPerWeek}/week, Annual gross: ${formatGBP(result.annualGrossCost)}, Net: ${formatGBP(result.annualNetCost)}`;

  return (
    <>
      <CalculatorActions calculatorName="Childcare Cost" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-rose)]/10 border border-[var(--color-primary)]/15 p-6">
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-rose)]10 rounded-full blur-3xl" />
            <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
            <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-rose)]30 rounded-full" />
            <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-rose)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
                <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
                </svg>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Family Planning</p>
                <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Childcare Cost Calculator</h2>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate the true cost of childcare with government support, free hours, and projections</p>
              </div>
            </div>
          </div>
        }
        left={
          <>
            {/* Controls bar */}
            <div className="flex flex-wrap gap-3 mb-2">
              <Button variant="secondary" size="sm" onClick={copyToClipboard} className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                {copied ? "Copied!" : "Copy Results"}
              </Button>
              <Button variant="secondary" size="sm" onClick={downloadCSV} className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                Download CSV
              </Button>
              <label className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)] cursor-pointer">
                <input type="checkbox" checked={compareMode} onChange={e => setCompareMode(e.target.checked)} className="rounded border-[var(--color-primary)]/30 text-[var(--color-text-primary)]" />
                Compare Mode
              </label>
              <div className="flex items-center gap-2 ml-auto">
                <select
                  aria-label="Scenario mode"
                  value={scenarioMode}
                  onChange={e => setScenarioMode(e.target.value as typeof scenarioMode)}
                  className="text-sm border border-[var(--color-primary)]/20 rounded px-2 py-1 bg-[var(--color-surface)] text-[var(--color-text-primary)]"
                >
                  <option value="single">Single View</option>
                  <option value="best">Best Case</option>
                  <option value="worst">Worst Case</option>
                  <option value="expected">Expected Case</option>
                </select>
              </div>
            </div>

            {compareMode && (
              <div className="rounded-card border-2 border-dashed border-[var(--color-primary)]/30 bg-[var(--color-primary)]/5 p-4">
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">Comparison Scenario</p>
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
                <div className="mt-2 text-sm text-[var(--color-text-secondary)]">
                  Net cost: <strong className="text-[var(--color-text-primary)]">{formatGBP(compareResult?.annualNetCost ?? 0)}/yr</strong>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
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

            <div className="grid grid-cols-2 gap-4">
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

            <SliderInput
              label="Hours per week"
              value={inputs.hoursPerWeek}
              onChange={v => update("hoursPerWeek", v)}
              min={5}
              max={50}
              step={1}
              formatValue={v => `${v}h`}
            />

            <InputField
              label="Hourly rate"
              prefix="£"
              value={inputs.hourlyRate > 0 ? inputs.hourlyRate.toFixed(2) : ""}
              onChange={v => { const raw = v.replace(/[^0-9.]/g, ""); const parsed = Math.min(200, Number(raw) || 0); update("hourlyRate", parsed); }}
              helper={inputs.hourlyRate === 0 ? `Average: £${AVERAGE_RATES[inputs.region]}/week nursery` : undefined}
              max={200}
            />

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

            {/* Government Support */}
            <div className="rounded-2xl border border-[var(--color-primary)]/15 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-success)]/30 p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Government Support</p>
              </div>
              <label className="flex items-start gap-3 cursor-pointer hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                <input type="checkbox" checked={inputs.eligible30Hours} onChange={e => update("eligible30Hours", e.target.checked)} className="mt-0.5 accent-[var(--color-primary)]" />
                <div>
                  <span className="text-sm font-medium text-[var(--color-text-primary)]">30 Hours Free Childcare</span>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">Income-based. Children aged 3-4 in England. Both parents working min. 16h/week at NLW.</p>
                </div>
              </label>
              <label className="flex items-start gap-3 cursor-pointer hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                <input type="checkbox" checked={inputs.useTaxFreeChildcare} onChange={e => update("useTaxFreeChildcare", e.target.checked)} className="mt-0.5 accent-[var(--color-primary)]" />
                <div>
                  <span className="text-sm font-medium text-[var(--color-text-primary)]">Tax-Free Childcare</span>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">20% top-up on childcare costs up to {formatGBP(TAX_FREE_CHILDCARE.maxAnnualCostPerChild)}/child/year ({formatGBP(TAX_FREE_CHILDCARE.maxAnnualCostPerChild * TAX_FREE_CHILDCARE_RATE)} saved max).</p>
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
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Scenario name..."
                value={scenarioLabel}
                onChange={e => setScenarioLabel(e.target.value)}
                className="flex-1 text-sm border border-[var(--color-primary)]/20 rounded px-3 py-2 bg-[var(--color-surface)] text-[var(--color-text-primary)]"
              />
              <Button variant="primary" size="sm" onClick={saveScenario} className="whitespace-nowrap">
                Save Scenario
              </Button>
            </div>

            {/* Saved scenarios */}
            {savedScenarios.length > 0 && (
              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-4">
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">Saved Scenarios ({savedScenarios.length})</p>
                <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
                  {savedScenarios.map(s => (
                    <div key={s.id} className="flex items-center justify-between gap-2 bg-[var(--color-primary)]/5 rounded p-2 hover:bg-[var(--color-primary)]/10 transition-colors">
                      <div className="flex-1 min-w-0 cursor-pointer" onClick={() => loadScenario(s)}>
                        <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">{s.label}</p>
                        <p className="text-xs text-[var(--color-text-secondary)]">{s.inputs.numChildren} child(ren) · {s.inputs.region}</p>
                      </div>
                      <button type="button" onClick={() => deleteScenario(s.id)} className="text-[var(--color-error)] hover:text-[var(--color-error)] p-1">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {inputs.childAge >= 3 && !inputs.eligible30Hours && (
              <div className="bg-[var(--color-success)]/10 border border-[var(--color-success)]/40 rounded-card p-4">
                <p className="text-xs text-[var(--color-success)] leading-relaxed">
                  <strong>15 free hours:</strong> Your child (age 3-4) qualifies for 15 free hours/week in England.
                  {inputs.region === "london" ? " London's higher nursery rates mean the saving is more valuable." : " Combined with Tax-Free Childcare, this covers most part-time nursery needs."}
                </p>
              </div>
            )}
            {inputs.eligible30Hours && (
              <div className="bg-[var(--color-success)]/10 border border-[var(--color-success)]/40 rounded-card p-4">
                <p className="text-xs text-[var(--color-success)] leading-relaxed">
                  <strong>30 free hours active:</strong> {formatGBP(result.freeHoursSaving)}/week saving. Note: only applies during term-time; some providers charge a top-up fee during holidays.
                </p>
              </div>
            )}
            {inputs.childAge < 3 && (
              <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/40 rounded-card p-4">
                <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                  <strong>Free hours:</strong> Available for children aged 3-4 in England. Under 3s may qualify for 15 free hours if the parent is working 16h+/week.
                </p>
              </div>
            )}
          </>
        }
        right={
          <>
            {compareMode ? (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Primary", cost: result.annualNetCost },
                    { label: "Compare", cost: compareResult?.annualNetCost ?? 0 },
                  ].map(({ label, cost }) => (
                    <div key={label} className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-4">
                      <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">{label}</p>
                      <p className="font-serif text-2xl text-[var(--color-text-primary)]">{formatGBP(cost)}</p>
                      <p className="text-xs text-[var(--color-text-secondary)]">Net/year</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5">
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">Difference</p>
                  <p className={`font-serif text-2xl ${(result.annualNetCost - (compareResult?.annualNetCost ?? 0)) > 0 ? "text-[var(--color-error)]" : "text-[var(--color-success)]"}`}>
                    {(result.annualNetCost - (compareResult?.annualNetCost ?? 0)) > 0 ? "+" : ""}{formatGBP(result.annualNetCost - (compareResult?.annualNetCost ?? 0))}/yr
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
                  <ResultCard
                    label="Weekly Net Cost"
                    value={formatGBP2(result.weeklyNetCost)}
                    sublabel={`${formatGBP2(result.monthlyNetCost)}/month · ${formatGBP2(result.annualNetCost)}/year`}
                    variant="primary"
                  />
                </div>

                {/* Cost breakdown chart */}
                {chartData.length > 0 && (
                  <div className="rounded-2xl border border-[var(--color-primary)]/15 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                        <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
                      </svg>
                      <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Cost Breakdown</p>
                    </div>
                    <div className="h-48">
                      <LazyChildcareCostChart data={chartData} />
                    </div>
                  </div>
                )}

                {/* Government support breakdown */}
                <div className="rounded-2xl border border-[var(--color-primary)]/15 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-success)]/30 p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                      <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                    </svg>
                    <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Government Support</p>
                  </div>
                  {[
                    { label: "15/30 free hours", value: result.freeHoursSaving * 52 },
                    ...(inputs.useTaxFreeChildcare ? [{ label: "Tax-Free Childcare (20%)", value: result.taxFreeSaving }] : []),
                    ...(inputs.employerVoucherWeekly > 0 ? [{ label: "Employer vouchers", value: result.voucherAnnualSaving }] : []),
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                      <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                      <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">{formatGBP2(value)}/yr</span>
                    </div>
                  ))}
                  <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">Total support</span>
                    <span className="text-sm font-bold text-[var(--color-success)] tabular-nums">{formatGBP2(result.totalSupport)}/yr</span>
                  </div>
                </div>

                {/* Annual summary */}
                <div className="rounded-2xl border border-[var(--color-primary)]/15 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                      <rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" />
                    </svg>
                    <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Annual Summary</p>
                  </div>
                  {[
                    { label: "Gross annual cost", value: result.annualGrossCost },
                    { label: "Government support", value: -result.totalSupport },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                      <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                      <span className={`text-sm font-semibold tabular-nums ${label === "Government support" ? "text-[var(--color-success)]" : "text-[var(--color-text-primary)]"}`}>{label === "Government support" ? `-${formatGBP2(result.totalSupport)}` : formatGBP2(result.annualGrossCost)}</span>
                    </div>
                  ))}
                  <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">Net annual cost</span>
                    <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">{formatGBP2(result.annualNetCost)}</span>
                  </div>
                  <div className="bg-[var(--color-primary)]/5 rounded-lg p-3 mt-1">
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      Effective hourly rate: <strong className="text-[var(--color-text-primary)]">{formatGBP(result.effectiveHourlyRate)}/hr</strong> (after all support)
                    </p>
                  </div>
                </div>
              </>
            )}

            {/* Multi-year projection */}
            <div className="rounded-2xl border border-[var(--color-primary)]/15 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">{yearsToProject}-Year Cost Projection</p>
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
                <LazyChildcareProjectionChart data={projectionData} />
              </div>
              <div className="flex gap-4 text-xs text-[var(--color-text-secondary)]">
                <span className="flex items-center gap-1"><span className="w-3 h-3 bg-[var(--color-primary)] rounded" />Gross</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 bg-[var(--color-success)] rounded" />Net</span>
              </div>
            </div>
          </>
        }
      />

      {scenarioPanels}
    </>
  );
}
