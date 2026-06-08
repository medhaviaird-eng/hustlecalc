// src/components/calculators/UkPensionSacrificeCalculator.tsx
"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { CalculatorShell, animationDelay } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { LazyTaxBreakdownChart } from "@/components/lazy-components";
import { formatGBP, formatGBP2, getMarginalRate, computeEmployeeNI, computeEmployerNI, getTaperedPensionAllowance } from "@/lib/uk-tax-engine";
import { PENSION_ANNUAL_ALLOWANCE, PENSION_ALLOWANCE_TAPER_THRESHOLD, PENSION_TAX_FREE_LUMP_SUM_RATE, MISC_RATES, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";

interface PensionScenario {
  grossAnnual: number;
  contributionAnnual: number;
  isSalarySacrifice: boolean;
  country: Country;
  name: string;
}

interface SavedPensionScenario {
  name: string;
  scenario: PensionScenario;
  timestamp: number;
}

// Type guard to validate loaded localStorage data
function isValidSavedScenario(data: unknown): data is SavedPensionScenario[] {
  if (!Array.isArray(data)) return false;
  return data.every((item): item is SavedPensionScenario => {
    if (typeof item !== "object" || item === null) return false;
    const s = item as Record<string, unknown>;
    return (
      typeof s.name === "string" &&
      typeof s.timestamp === "number" &&
      typeof s.scenario === "object" &&
      s.scenario !== null &&
      typeof (s.scenario as Record<string, unknown>).grossAnnual === "number" &&
      typeof (s.scenario as Record<string, unknown>).contributionAnnual === "number" &&
      typeof (s.scenario as Record<string, unknown>).isSalarySacrifice === "boolean" &&
      typeof (s.scenario as Record<string, unknown>).country === "string"
    );
  });
}

// Default scenario
const DEFAULT_SCENARIO: PensionScenario = {
  grossAnnual: 45000,
  contributionAnnual: 5000,
  isSalarySacrifice: false,
  country: "england",
  name: "Standard Contribution",
};

// Compound growth projection: 5% nominal annual growth.
// Inflation (2.5%): fund is displayed in real (today's) pounds per UI text.
function computeYearByYear(salary: number, annualContribution: number, years: number, growthRate = 0.05, inflationRate = 0.025) {
  const results = [];
  let fund = 0;
  for (let y = 1; y <= years; y++) {
    fund = (fund + annualContribution) * (1 + growthRate);
    const cumulativeRealContribs = annualContribution * y / Math.pow(1 + inflationRate, y);
    results.push({ year: y, fund: Math.round(fund), contribution: Math.round(cumulativeRealContribs), growth: Math.round(fund - annualContribution * y) });
  }
  return results;
}

export function UkPensionSacrificeCalculator() {
  const [activeScenario, setActiveScenario] = useState<"A" | "B">("A");
  const [scenarios, setScenarios] = useState<{ A: PensionScenario; B: PensionScenario }>({
    A: { ...DEFAULT_SCENARIO },
    B: { ...DEFAULT_SCENARIO, contributionAnnual: 10000, isSalarySacrifice: true, name: "Higher Sacrifice" },
  });
  const [viewMode, setViewMode] = useState<"single" | "compare" | "project">("single");
  const [projectionYears, setProjectionYears] = useState(20);
  const [savedScenarios, setSavedScenarios] = useState<SavedPensionScenario[]>([]);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveName, setSaveName] = useState("");


  // Load saved from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("uk-pension-scenarios");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (isValidSavedScenario(parsed)) {
          setSavedScenarios(parsed);
        }
      }
    } catch { /* ignore */ }
  }, []);

  const scenario = scenarios[activeScenario];
  const { grossAnnual, contributionAnnual, isSalarySacrifice, country } = scenario;
  const scenarioB = scenarios.B;

  const noPensionResult = useMemo(() => computeFullUkTaxBreakdown({
    grossAnnual, country, studentLoanPlan: "none", pensionContributionAnnual: 0, salarySacrificeAnnual: 0, giftAidAnnual: 0,
  }), [grossAnnual, country]);

  const pensionResult = useMemo(() => computeFullUkTaxBreakdown({
    grossAnnual, country, studentLoanPlan: "none",
    pensionContributionAnnual: isSalarySacrifice ? 0 : contributionAnnual,
    salarySacrificeAnnual: isSalarySacrifice ? contributionAnnual : 0,
    giftAidAnnual: 0,
  }), [grossAnnual, country, isSalarySacrifice, contributionAnnual]);

  const niSaving = useMemo(() => isSalarySacrifice
    ? computeEmployerNI(grossAnnual) - computeEmployerNI(grossAnnual - contributionAnnual)
    : 0, [isSalarySacrifice, grossAnnual, contributionAnnual]);

  const takeHomeReduction = useMemo(() => noPensionResult.netAnnual - pensionResult.netAnnual, [noPensionResult, pensionResult]);
  const taxSaving = useMemo(() => noPensionResult.incomeTax - pensionResult.incomeTax, [noPensionResult, pensionResult]);
  const niSavingAmt = useMemo(() => noPensionResult.nationalInsurance - pensionResult.nationalInsurance, [noPensionResult, pensionResult]);

  const postSacrificeIncome = Math.max(0, grossAnnual - contributionAnnual);
  const marginalRate = useMemo(() => getMarginalRate(postSacrificeIncome, country), [postSacrificeIncome, country]);
  const reliefValue = useMemo(() => contributionAnnual * marginalRate, [contributionAnnual, marginalRate]);
  const realCost = useMemo(() => Math.max(0, contributionAnnual - reliefValue - niSaving), [contributionAnnual, reliefValue, niSaving]);

  const isZeroContribution = contributionAnnual === 0;
  const isHighIncome = grossAnnual > UK_INCOME_TAX_BANDS.paTaperThreshold;

  const resultsSummary = `Salary: ${formatGBP(grossAnnual)} | Contribution: ${formatGBP(contributionAnnual)} | ${isSalarySacrifice ? "Salary sacrifice" : "Net pension"} | Real cost: ${formatGBP(Math.round(realCost))} | Tax relief: ${formatGBP(Math.round(reliefValue))}`;

  // Scenario B calculations
  const scenarioBResult = useMemo(() => computeFullUkTaxBreakdown({
    grossAnnual: scenarioB.grossAnnual, country: scenarioB.country, studentLoanPlan: "none",
    pensionContributionAnnual: scenarioB.isSalarySacrifice ? 0 : scenarioB.contributionAnnual,
    salarySacrificeAnnual: scenarioB.isSalarySacrifice ? scenarioB.contributionAnnual : 0,
    giftAidAnnual: 0,
  }), [scenarioB.grossAnnual, scenarioB.country, scenarioB.isSalarySacrifice, scenarioB.contributionAnnual]);
  const scenarioBNoPensionResult = useMemo(() => computeFullUkTaxBreakdown({
    grossAnnual: scenarioB.grossAnnual, country: scenarioB.country, studentLoanPlan: "none",
    pensionContributionAnnual: 0, salarySacrificeAnnual: 0, giftAidAnnual: 0,
  }), [scenarioB.grossAnnual, scenarioB.country]);
  const scenarioBNISaving = useMemo(() => scenarioB.isSalarySacrifice
    ? scenarioBNoPensionResult.nationalInsurance - scenarioBResult.nationalInsurance
    : 0, [scenarioB.isSalarySacrifice, scenarioBNoPensionResult, scenarioBResult]);
  const scenarioBRelief = useMemo(() => {
    const rate = getMarginalRate(Math.max(0, scenarioB.grossAnnual - scenarioB.contributionAnnual), scenarioB.country);
    return scenarioB.contributionAnnual * rate;
  }, [scenarioB.grossAnnual, scenarioB.contributionAnnual, scenarioB.country]);
  const scenarioBRealCost = useMemo(() => Math.max(0, scenarioB.contributionAnnual - scenarioBRelief), [scenarioB.contributionAnnual, scenarioBRelief]);

  // Year-by-year projection
  const projection = useMemo(() => computeYearByYear(grossAnnual, contributionAnnual, projectionYears), [grossAnnual, contributionAnnual, projectionYears]);
  const projectionB = useMemo(() => computeYearByYear(scenarioB.grossAnnual, scenarioB.contributionAnnual, projectionYears), [scenarioB.grossAnnual, scenarioB.contributionAnnual, projectionYears]);

  // Save/load/delete
  const saveScenario = useCallback(() => {
    if (!saveName.trim()) return;
    const newSaved: SavedPensionScenario = { name: saveName.trim(), scenario: { ...scenario }, timestamp: Date.now() };
    const updated = [...savedScenarios.filter(s => s.name !== saveName.trim()), newSaved];
    setSavedScenarios(updated);
    try { localStorage.setItem("uk-pension-scenarios", JSON.stringify(updated)); } catch { /* ignore */ }
    setSaveDialogOpen(false);
    setSaveName("");
  }, [saveName, scenario, savedScenarios]);

  const loadScenario = useCallback((saved: SavedPensionScenario) => {
    setScenarios(prev => ({ ...prev, [activeScenario]: { ...saved.scenario } }));
  }, [activeScenario]);

  const deleteScenario = useCallback((name: string) => {
    const updated = savedScenarios.filter(s => s.name !== name);
    setSavedScenarios(updated);
    try { localStorage.setItem("uk-pension-scenarios", JSON.stringify(updated)); } catch { /* ignore */ }
  }, [savedScenarios]);

  const exportCSV = useCallback(() => {
    const rows: string[][] = [["Type", "Gross", "Tax Relief", "NI Saving", "Real Cost", "Take-Home Monthly"]];
    rows.push([`Scenario A: ${scenarios.A.name}`, scenarios.A.grossAnnual.toString(), formatGBP(Math.round(reliefValue)), formatGBP(Math.round(niSavingAmt)), formatGBP(Math.round(realCost)), formatGBP2((pensionResult).netMonthly)]);
    rows.push([`Scenario B: ${scenarios.B.name}`, scenarios.B.grossAnnual.toString(), formatGBP(Math.round(scenarioBRelief)), "—", formatGBP(Math.round(scenarioBRealCost)), formatGBP2((scenarioBResult).netMonthly)]);
    rows.push([]);
    rows.push(["Year", "Fund Value (A)", "Fund Value (B)"]);
    projection.forEach((p, i) => {
      const pb = projectionB[i];
      rows.push([`Year ${p.year}`, formatGBP(p.fund), formatGBP(pb.fund)]);
    });
    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `pension-sacrifice-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  }, [scenarios, reliefValue, niSavingAmt, realCost, pensionResult, scenarioBRelief, scenarioBRealCost, scenarioBResult, projection, projectionB]);

  const updateScenario = useCallback(<K extends keyof PensionScenario>(key: K, value: PensionScenario[K]) => {
    setScenarios(prev => ({ ...prev, [activeScenario]: { ...prev[activeScenario], [key]: value } }));
  }, [activeScenario]);

  const maxContribution = useMemo(() => Math.min(getTaperedPensionAllowance(grossAnnual), grossAnnual), [grossAnnual]);
  const maxContributionB = useMemo(() => Math.min(getTaperedPensionAllowance(scenarioB.grossAnnual), scenarioB.grossAnnual), [scenarioB.grossAnnual]);

  // Repeated breakdown row data for single view
  const savingsBreakdownRows: { label: string; value: string; className?: string }[] = [
    { label: "Gross contribution", value: formatGBP(contributionAnnual) },
    { label: "Income tax saved", value: `-${formatGBP(Math.round(taxSaving))}`, className: "text-[var(--color-success)]" },
    { label: "NI saved (you)", value: `-${formatGBP(Math.round(niSavingAmt))}`, className: "text-[var(--color-success)]" },
    ...(isSalarySacrifice && niSaving > 0 ? [{ label: "Employer NI saved", value: `-${formatGBP(Math.round(niSaving))}`, className: "text-[var(--color-success)]" }] : []),
  ];

  const takeHomeRows: { label: string; value: string; isBold?: boolean }[] = [
    { label: "Without pension", value: `${formatGBP2(noPensionResult.netMonthly)}/mo` },
    { label: "With pension", value: `${formatGBP2((pensionResult).netMonthly)}/mo` },
    { label: "Monthly difference", value: `-${formatGBP2(takeHomeReduction / 12)}/mo`, isBold: true },
  ];

  // Compare view side-by-side rows
  const compareRows: { label: string; a: number; b: number }[] = [
    { label: "Gross Contribution", a: contributionAnnual, b: scenarioB.contributionAnnual },
    { label: "Tax Relief", a: Math.round(reliefValue), b: Math.round(scenarioBRelief) },
    { label: "NI Saved (you)", a: Math.round(niSavingAmt), b: Math.round(scenarioBNISaving) },
    { label: "Real Cost to You", a: Math.round(realCost), b: Math.round(scenarioBRealCost) },
  ];

  // Milestone rows for projection view
  const milestoneRows = [
    { years: 10, fundA: projection[9]?.fund ?? 0, fundB: projectionB[9]?.fund ?? 0 },
    { years: 20, fundA: projection[19]?.fund ?? 0, fundB: projectionB[19]?.fund ?? 0 },
    { years: projectionYears, fundA: projection[projection.length - 1]?.fund ?? 0, fundB: projectionB[projectionB.length - 1]?.fund ?? 0 },
  ];

  return (
    <>
      <CalculatorActions calculatorName="Pension Salary Sacrifice" resultsSummary={resultsSummary} />
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
        <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
        <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
        <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20 text-white">
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Retirement Planning</p>
            <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Pension Salary Sacrifice Calculator</h2>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">See the true net cost of pension contributions after tax relief and NI savings</p>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-[var(--color-primary)]/20 overflow-hidden shadow-sm">
          {(["single", "compare", "project"] as const).map((mode) => (
            <button type="button"
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-4 py-2 text-xs font-medium transition-all duration-200 ${viewMode === mode ? "bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary)]/80 text-white shadow-sm" : "bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-primary)]/5 active:scale-95"}`}
            >
              {mode === "single" ? "Single View" : mode === "compare" ? "Compare" : "Projection"}
            </button>
          ))}
        </div>

        {viewMode === "compare" && (
          <div className="flex items-center gap-1.5">
            {(["A", "B"] as const).map((key) => (
              <button type="button"
                key={key}
                onClick={() => setActiveScenario(key as "A" | "B")}
                className={`px-2.5 py-1 text-xs font-medium rounded-full border transition-all ${activeScenario === key ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]" : "bg-[var(--color-surface)] text-[var(--color-text-primary)] border-[var(--color-primary)]/20 hover:border-[var(--color-primary)]/40"}`}
              >
                {scenarios[key as keyof typeof scenarios].name}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 ml-auto">
          <button type="button" onClick={() => setSaveDialogOpen(true)} className="inline-flex items-center gap-1.5 text-xs font-medium rounded-full border border-[var(--color-primary)]/30 bg-[var(--color-surface)] text-[var(--color-text-primary)] px-4 py-2 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/10 hover:shadow-sm active:scale-95 transition-all duration-200">
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg>
            Save
          </button>
          <button type="button" onClick={exportCSV} className="inline-flex items-center gap-1.5 text-xs font-medium rounded-full border border-[var(--color-primary)]/30 bg-[var(--color-surface)] text-[var(--color-text-primary)] px-4 py-2 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/10 hover:shadow-sm active:scale-95 transition-all duration-200">
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Export CSV
          </button>
        </div>
      </div>

      {/* Save Dialog */}
      {saveDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-modal-overlay)] backdrop-blur-sm animate-in fade-in">
          <div className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-primary)]/20 shadow-xl p-6 w-full max-w-sm mx-4">
            <h3 className="font-serif text-lg text-[var(--color-text-primary)] mb-4">Save Scenario</h3>
            <InputField label="Scenario name" value={saveName} onChange={(v) => setSaveName(v)} placeholder="e.g. 10% salary sacrifice" />
            <div className="flex gap-2 mt-4">
              <button type="button" onClick={saveScenario} className="flex-1 rounded-lg bg-[var(--color-primary)] text-white text-sm font-medium py-2 hover:bg-[var(--color-primary)]/90 transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50">Save</button>
              <button type="button" onClick={() => { setSaveDialogOpen(false); setSaveName(""); }} className="flex-1 rounded-lg border border-[var(--color-primary)]/20 text-[var(--color-text-primary)] text-sm font-medium py-2 hover:bg-[var(--color-primary)]/5 transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Saved Scenarios */}
      {savedScenarios.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <span className="text-xs text-[var(--color-text-secondary)] self-center">Saved:</span>
          {savedScenarios.map((s) => (
            <div key={s.name} className="flex items-center gap-1 rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-surface)] px-2.5 py-1 group">
              <button type="button" onClick={() => loadScenario(s)} className="text-xs text-[var(--color-text-primary)] font-medium hover:text-[var(--color-text-primary)]/70 transition-colors">{s.name}</button>
              <button type="button" onClick={() => deleteScenario(s.name)} className="text-[var(--color-text-secondary)] opacity-0 group-hover:opacity-100 transition-opacity text-xs hover:text-[var(--color-error)]">×</button>
            </div>
          ))}
        </div>
      )}

      {/* Section divider with gradient line */}
      <div className="relative flex items-center gap-4 py-2">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
        <div className="w-2 h-2 rounded-full bg-[var(--color-primary)]/30" />
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
      </div>

      <CalculatorShell
        header={null}
        leftGap={5}
        leftStartDelay={0}
        leftDelayStep={50}
        rightStartDelay={0}
        rightDelayStep={50}
        left={
          <>
            <InputField
              label="Gross annual salary"
              prefix="£"
              value={grossAnnual.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                updateScenario("grossAnnual", validateCurrency(Number(raw) || 0, 1000000));
              }}
              max={1000000}
            />

            <SliderInput
              label="Annual pension contribution"
              value={contributionAnnual}
              onChange={(v) => updateScenario("contributionAnnual", v)}
              min={0}
              max={maxContribution}
              step={500}
              formatValue={(v) => `£${v.toLocaleString()}`}
            />

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[var(--color-text-primary)]">Salary Sacrifice</span>
                <button type="button"
                  onClick={() => updateScenario("isSalarySacrifice", !isSalarySacrifice)}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition-all duration-200 shadow-sm ${isSalarySacrifice ? "bg-[var(--color-primary)]" : "bg-[var(--color-primary)]/20 hover:bg-[var(--color-primary)]/30"}`}
                >
                  <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-all duration-200 ${isSalarySacrifice ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {isSalarySacrifice ? "Reduces gross — saves income tax AND NI. Employer also saves NI." : "Relief at source: pension provider reclaims basic rate. NI still paid on full salary."}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-[var(--color-text-primary)]">Country</span>
              <select
                value={country}
                onChange={(e) => updateScenario("country", e.target.value as Country)}
                className="w-full px-3 py-2.5 rounded-lg border border-[var(--color-primary)]/20 bg-[var(--color-surface)] text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/30 focus-visible:border-[var(--color-primary)]/40 hover:border-[var(--color-primary)]/30 transition-all duration-200 cursor-pointer"
              >
                <option value="england">England & Wales</option>
                <option value="scotland">Scotland</option>
                <option value="northern_ireland">Northern Ireland</option>
              </select>
            </div>

            {isHighIncome && (
              <div className="bg-gradient-to-r from-[var(--color-success)]/10 to-[var(--color-success)]/5 border border-[var(--color-success)]/20 rounded-card p-4 hover:shadow-md transition-all duration-300">
                <div className="flex items-start gap-2">
                  <svg aria-hidden="true" className="w-4 h-4 text-[var(--color-success)] mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-xs text-[var(--color-success)] font-medium">Pension more valuable at this income</p>
                    <p className="text-xs text-[var(--color-success)]/80 mt-1">Personal allowance tapers above {formatGBP(UK_INCOME_TAX_BANDS.paTaperThreshold)}. Pension contributions reduce taxable income, potentially restoring your PA.</p>
                  </div>
                </div>
              </div>
            )}

            {/* Scenario B Inputs (compare mode) */}
            {viewMode === "compare" && (
              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]"><path d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Scenario B: {scenarios.B.name}</p>
                </div>
                <InputField label="Name" value={scenarios.B.name} onChange={(v) => setScenarios(prev => ({ ...prev, B: { ...prev.B, name: v } }))} placeholder="e.g. Higher contribution" />
                <InputField label="Gross salary" prefix="£" value={scenarios.B.grossAnnual.toString()} onChange={(v) => { const raw = v.replace(/[^0-9]/g, ""); setScenarios(prev => ({ ...prev, B: { ...prev.B, grossAnnual: validateCurrency(Number(raw) || 0, 1000000) } })); }} max={1000000} />
                <SliderInput label="Contribution" value={scenarios.B.contributionAnnual} onChange={(v) => setScenarios(prev => ({ ...prev, B: { ...prev.B, contributionAnnual: v } }))} min={0} max={maxContributionB} step={500} formatValue={(v) => `£${v.toLocaleString()}`} />
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={scenarios.B.isSalarySacrifice} onChange={(e) => setScenarios(prev => ({ ...prev, B: { ...prev.B, isSalarySacrifice: e.target.checked } }))} className="accent-[var(--color-primary)]" />
                  <span className="text-sm text-[var(--color-text-primary)]">Salary Sacrifice</span>
                </label>
              </div>
            )}

            {/* Projection controls */}
            {viewMode === "project" && (
              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Projection Settings</p>
                </div>
                <SliderInput label="Projection years" value={projectionYears} onChange={setProjectionYears} min={5} max={40} step={5} formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`} />
                <div className="flex flex-col gap-2 text-xs text-[var(--color-text-secondary)]">
                  <p>Assumes 5% annual investment growth (pre-retirement). Fund shown is at today&apos;s purchasing power (pre-inflation adjustment). 25% of the fund can be taken as a tax-free lump sum at retirement.</p>
                </div>
              </div>
            )}

            {/* Educational info */}
            <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">How It Works</p>
              </div>
              <details className="group">
                <summary className="text-sm font-medium text-[var(--color-text-primary)] cursor-pointer hover:text-[var(--color-text-primary)]/70 flex items-center gap-2">
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-secondary)] group-open:rotate-90 transition-transform"><path d="M9 18l6-6-6-6"/></svg>
                  Salary Sacrifice vs Relief at Source
                </summary>
                <div className="mt-2 space-y-1.5 text-xs text-[var(--color-text-secondary)] leading-relaxed pl-4">
                  <p><strong>Salary Sacrifice:</strong> You give up part of your gross salary. Your employer pays it into your pension instead. This reduces both your income tax AND your National Insurance. Your employer also saves NI, which they may pass on as higher contributions.</p>
                  <p><strong>Relief at Source:</strong> You pay contributions from your after-tax salary. The pension provider claims basic-rate tax relief (20%) and adds it to your pension. You still pay NI on your full salary.</p>
                </div>
              </details>
              <details className="group">
                <summary className="text-sm font-medium text-[var(--color-text-primary)] cursor-pointer hover:text-[var(--color-text-primary)]/70 flex items-center gap-2">
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-secondary)] group-open:rotate-90 transition-transform"><path d="M9 18l6-6-6-6"/></svg>
                  Annual Allowance &amp; Taper
                </summary>
                <p className="mt-1.5 text-xs text-[var(--color-text-secondary)] leading-relaxed pl-4">The standard annual pension allowance is £{PENSION_ANNUAL_ALLOWANCE.toLocaleString()} (2026-27). If your adjusted income exceeds £{PENSION_ALLOWANCE_TAPER_THRESHOLD.toLocaleString()}, the allowance reduces by £1 for every £2 over the threshold, down to a minimum of £10,000. Your contribution is capped at your salary.</p>
              </details>
            </div>
          </>
        }
        right={
          viewMode === "compare" ? (
            <>
              <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-primary)]/8 to-[var(--color-accent)]/8 p-5 hover:shadow-lg hover:scale-[1.01] transition-all duration-200">
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3 text-center">Scenario Comparison</p>
                <div className="flex gap-4 text-center">
                  <div className="flex-1">
                    <p className="text-xs text-[var(--color-text-secondary)] mb-1">{scenarios.A.name}</p>
                    <p className="font-serif text-2xl text-[var(--color-text-primary)]">{formatGBP(Math.round(realCost))}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">real cost/yr</p>
                  </div>
                  <div className="w-px bg-[var(--color-primary)]/20" />
                  <div className="flex-1">
                    <p className="text-xs text-[var(--color-text-secondary)] mb-1">{scenarios.B.name}</p>
                    <p className="font-serif text-2xl text-[var(--color-text-primary)]">{formatGBP(Math.round(scenarioBRealCost))}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">real cost/yr</p>
                  </div>
                </div>
                <div className="border-t border-[var(--color-primary)]/10 mt-3 pt-3 flex items-center justify-center gap-2">
                  <span className="text-xs text-[var(--color-text-secondary)]">Difference:</span>
                  <span className={`text-xs font-semibold ${scenarioBRealCost <= realCost ? "text-[var(--color-success)]" : "text-[var(--color-error)]"}`}>
                    {scenarioBRealCost <= realCost ? "Saved" : "Cost"} {formatGBP(Math.abs(scenarioBRealCost - realCost))}/yr
                  </span>
                </div>
              </div>

              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <svg aria-hidden="true" className="w-4 h-4 text-[var(--color-text-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Side-by-Side Savings</p>
                </div>
                {compareRows.map(({ label, a, b }) => (
                  <div key={label} className="flex items-center justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                    <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                    <div className="flex gap-3 text-xs tabular-nums">
                      <span className="text-[var(--color-text-primary)] font-medium">A: {formatGBP(a)}</span>
                      <span className="text-[var(--color-text-secondary)]">B: {formatGBP(b)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Mini projection comparison */}
              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">Fund After {projectionYears} Years</p>
                <div className="flex gap-4 text-center">
                  <div className="flex-1">
                    <p className="text-xs text-[var(--color-text-secondary)] mb-1">A: {scenarios.A.name}</p>
                    <p className="font-serif text-xl text-[var(--color-text-primary)]">{formatGBP(projection[projection.length - 1]?.fund ?? 0)}</p>
                  </div>
                  <div className="w-px bg-[var(--color-primary)]/20" />
                  <div className="flex-1">
                    <p className="text-xs text-[var(--color-text-secondary)] mb-1">B: {scenarios.B.name}</p>
                    <p className="font-serif text-xl text-[var(--color-text-primary)]">{formatGBP(projectionB[projectionB.length - 1]?.fund ?? 0)}</p>
                  </div>
                </div>
              </div>
            </>
          ) : viewMode === "project" ? (
            <>
              <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-b from-[var(--color-primary)]/5 to-[var(--color-surface)] p-5">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Pension Fund Projection</p>
                  <span className="text-xs text-[var(--color-text-secondary)]">{projectionYears} years at 5% growth</span>
                </div>
                <p className="font-serif text-4xl text-[var(--color-text-primary)] mb-1">{formatGBP(projection[projection.length - 1]?.fund ?? 0)}</p>
                <p className="text-xs text-[var(--color-text-secondary)] mb-4">Projected fund value (today&apos;s money)</p>
                <div className="flex gap-4 text-xs text-[var(--color-text-secondary)]">
                  <span>Total contributions: {formatGBP(contributionAnnual * projectionYears)}</span>
                  <span>Investment growth: {formatGBP((projection[projection.length - 1]?.fund ?? 0) - contributionAnnual * projectionYears)}</span>
                </div>
                <div className="mt-3 pt-3 border-t border-[var(--color-primary)]/10 text-xs text-[var(--color-text-secondary)]">
                  Tax-free lump sum (25%): {formatGBP((projection[projection.length - 1]?.fund ?? 0) * PENSION_TAX_FREE_LUMP_SUM_RATE)}
                </div>
              </div>

              {/* Year-by-year bars */}
              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">Year-by-Year Growth</p>
                <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                  {projection.map((p, i) => {
                    const maxFund = projection[projection.length - 1]?.fund ?? 1;
                    const pct = maxFund > 0 ? (p.fund / maxFund) * 100 : 0;
                    const pctB = maxFund > 0 ? ((projectionB[i]?.fund ?? 0) / maxFund) * 100 : 0;
                    return (
                      <div key={p.year} className="flex items-center gap-2">
                        <span className="text-xs text-[var(--color-text-secondary)] w-8 tabular-nums">Yr {p.year}</span>
                        <div className="flex-1 flex gap-0.5 h-5 rounded-full overflow-hidden">
                          <div className="bg-[var(--color-primary)]/60 rounded-l-full" style={{ width: `${pct}%` }} />
                          <div className="bg-[var(--color-accent)]/60" style={{ width: `${pctB}%` }} />
                        </div>
                        <span className="text-xs text-[var(--color-text-primary)] font-medium tabular-nums w-14 text-right">{formatGBP(p.fund)}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-4 mt-3 pt-2 border-t border-[var(--color-primary)]/10">
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-[var(--color-primary)]/60"/><span className="text-xs text-[var(--color-text-secondary)]">Current Scenario</span></div>
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-[var(--color-accent)]/60"/><span className="text-xs text-[var(--color-text-secondary)]">Scenario B</span></div>
                </div>
              </div>

              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">Milestones</p>
                {milestoneRows.map(({ years, fundA, fundB }) => (
                  <div key={years} className="flex items-center justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                    <span className="text-sm text-[var(--color-text-secondary)]">{years} year{years !== 1 ? "s" : ""}</span>
                    <div className="flex gap-3 text-xs tabular-nums">
                      <span className="text-[var(--color-text-primary)]">A: {formatGBP(fundA)}</span>
                      <span className="text-[var(--color-text-secondary)]">B: {formatGBP(fundB)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            /* -- SINGLE VIEW -- */
            <>
              <ResultCard
                label="Real Cost to You"
                value={isZeroContribution ? "£0" : formatGBP(Math.round(Math.max(0, contributionAnnual - reliefValue - niSaving)))}
                sublabel={isZeroContribution ? "Set a contribution above" : `£${contributionAnnual.toLocaleString()} gross → ${formatGBP(Math.round(Math.max(0, contributionAnnual - reliefValue - niSaving)))} net after ${formatGBP(Math.round(reliefValue + niSaving))} savings`}
                variant={isZeroContribution ? "neutral" : "primary"}
              />

              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 shadow-sm hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:bg-gradient-to-br from-[var(--color-primary)]/5 to-[var(--color-primary)]/0 transition-all duration-300">
                <div className="flex items-center gap-2">
                  <svg aria-hidden="true" className="w-4 h-4 text-[var(--color-text-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Savings Breakdown</p>
                </div>
                {savingsBreakdownRows.map((row) => (
                  <div key={row.label} className="flex items-start justify-between gap-3 group">
                    <span className="text-sm text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] transition-colors">{row.label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${row.className ?? "text-[var(--color-text-primary)]"}`}>{row.value}</span>
                  </div>
                ))}
                <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-[var(--color-text-primary)]">Net cost (take-home loss)</span>
                  <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">-{formatGBP(Math.round(takeHomeReduction))}</span>
                </div>
              </div>

              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 shadow-sm hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:bg-gradient-to-br from-[var(--color-primary)]/5 to-[var(--color-primary)]/0 transition-all duration-300">
                <div className="flex items-center gap-2">
                  <svg aria-hidden="true" className="w-4 h-4 text-[var(--color-text-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Take-Home Impact</p>
                </div>
                {takeHomeRows.map((row) => (
                  <div key={row.label} className="flex items-start justify-between gap-3 group">
                    <span className={`text-sm ${"isBold" in row && row.isBold ? "font-semibold text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]"} group-hover:text-[var(--color-text-primary)] transition-colors`}>{row.label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${"isBold" in row && row.isBold ? "text-[var(--color-text-primary)]" : "text-[var(--color-text-primary)]"}`}>{row.value}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 shadow-sm hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:bg-gradient-to-br from-[var(--color-primary)]/5 to-[var(--color-primary)]/0 transition-all duration-300">
                <LazyTaxBreakdownChart
                  data={{
                    incomeTax: (pensionResult).incomeTax,
                    nationalInsurance: (pensionResult).nationalInsurance,
                    studentLoan: (pensionResult).studentLoanRepayment,
                    pension: contributionAnnual,
                    netAnnual: (pensionResult).netAnnual,
                  }}
                  grossAnnual={postSacrificeIncome}
                />
              </div>

              <div className="rounded-card border border-[var(--color-accent)]/30 bg-gradient-to-br from-[var(--color-accent)]/5 to-[var(--color-accent)]/0 p-5 text-center shadow-sm hover:shadow-lg hover:border-[var(--color-accent)]/40 hover:from-[var(--color-accent)]/10 hover:to-[var(--color-accent)]/5 transition-all duration-300">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <svg aria-hidden="true" className="w-4 h-4 text-[var(--color-accent)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium">Relief Efficiency</p>
                </div>
                {isZeroContribution ? (
                  <div className="py-2"><p className="text-sm text-[var(--color-text-secondary)] italic">Enter a contribution above</p></div>
                ) : (
                  <>
                    <p className="font-serif text-3xl text-[var(--color-text-primary)] leading-tight">{(marginalRate * 100).toFixed(0)}%</p>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1">You save {(marginalRate * 100).toFixed(0)}p per £1 contributed as a {(marginalRate >= UK_INCOME_TAX_BANDS.higherRate.rate ? "higher" : "basic")} rate taxpayer</p>
                  </>
                )}
              </div>
            </>
          )
        }
      />
    </>
  );
}
