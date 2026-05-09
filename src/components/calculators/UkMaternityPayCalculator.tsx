"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { SMP_RATES } from "@/lib/uk-tax-data";
import { clampNumber, validateCurrency, validatePositiveNumber } from "@/lib/validation";

type EmploymentStatus = "employed" | "self_employed" | "freelancer";
type SmPReclaimRate = "92" | "103";
type ScenarioKey = "scenarioA" | "scenarioB";

interface MaternityInputs {
  avgWeeklyEarnings: number;
  weeksOff: number;
  partnerAlsoClaiming: boolean;
  reclaimRate: SmPReclaimRate;
  employmentStatus: EmploymentStatus;
  annualSalary: number;
}

interface SavedScenario {
  name: string;
  inputs: MaternityInputs;
  timestamp: number;
}

// Shared computation helper
function computeSmpCalc(awe: number, weeksOff: number) {
  const effectiveWeeks = Math.min(weeksOff, SMP_TOTAL_WEEKS);
  if (effectiveWeeks <= 0 || !Number.isFinite(effectiveWeeks)) {
    return { smp90PctWeekly: 0, smpFlatWeekly: 0, smpWeeks90Pct: 0, smpWeeksFlat: 0, smpWeeksUnpaid: 0, smpFrom90Pct: 0, smpFromFlat: 0, smpTotal: 0, effectiveWeeks: 0 };
  }
  const smp90PctWeekly = awe * 0.90;
  const smpFlatWeekly = SMP_RATE;
  const smpWeeks90Pct = Math.min(effectiveWeeks, SMP_WEEKS_90PCT);
  const remainingWeeks = Math.max(0, effectiveWeeks - smpWeeks90Pct);
  const smpWeeksFlat = Math.min(remainingWeeks, SMP_WEEKS_FLAT);
  const smpWeeksUnpaid = Math.max(0, effectiveWeeks - smpWeeks90Pct - smpWeeksFlat);
  const smpFrom90Pct = smp90PctWeekly * smpWeeks90Pct;
  const smpFromFlat = smpFlatWeekly * smpWeeksFlat;
  return { smp90PctWeekly, smpFlatWeekly, smpWeeks90Pct, smpWeeksFlat, smpWeeksUnpaid, smpFrom90Pct, smpFromFlat, smpTotal: smpFrom90Pct + smpFromFlat, effectiveWeeks };
}

const DEFAULT_INPUTS: MaternityInputs = {
  avgWeeklyEarnings: 600,
  weeksOff: 52,
  partnerAlsoClaiming: false,
  reclaimRate: "92",
  employmentStatus: "employed",
  annualSalary: 31200,
};

// -- Constants from uk-tax-data ----------------------------------------------
const SMP_RATE = SMP_RATES.flatRate;                   // £184.03/week (2024-25)
const SMP_WEEKS_90PCT = SMP_RATES.standardRateWeeks;   // 6 weeks at 90%
const SMP_WEEKS_FLAT = SMP_RATES.flatRateWeeks;         // 33 weeks at flat rate
const SMP_WEEKS_UNPAID = 13;                           // Weeks 40-52 unpaid
const SMP_TOTAL_WEEKS = SMP_WEEKS_90PCT + SMP_WEEKS_FLAT + SMP_WEEKS_UNPAID; // 52
const SMP_THRESHOLD = 123;                              // Lower earnings limit £/week (2024-25)
const SMP_RECLAIM_92 = 0.92;
const SMP_RECLAIM_103 = 1.03;

// SSP rates (self-employed not eligible — for comparison)
const SSP_DAILY_RATE = 118.75 / 5;                     // approx £23.75/day (2024)
const SSP_WEEKS = 28;

const RECLAIM_OPTIONS = [
  { value: "92", label: "92% reclaim (standard)" },
  { value: "103", label: "103% reclaim (small employers)" },
];

const EMPLOYMENT_OPTIONS = [
  { value: "employed", label: "Employed (eligible for SMP)" },
  { value: "self_employed", label: "Self-employed (not eligible for SMP)" },
  { value: "freelancer", label: "Freelancer / contractor" },
];

export function UkMaternityPayCalculator() {
  const [viewMode, setViewMode] = useState<"single" | "compare">("single");
  const [activeScenario, setActiveScenario] = useState<ScenarioKey>("scenarioA");
  const [scenarios, setScenarios] = useState<Record<ScenarioKey, MaternityInputs>>({
    scenarioA: { ...DEFAULT_INPUTS },
    scenarioB: { ...DEFAULT_INPUTS, avgWeeklyEarnings: 400, weeksOff: 26, employmentStatus: "employed" },
  });
  const [scenarioNames, setScenarioNames] = useState<Record<ScenarioKey, string>>({ scenarioA: "Standard SMP", scenarioB: "Lower Earnings" });
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [caseMode, setCaseMode] = useState<"expected" | "best" | "worst">("expected");
  const [tooltipOpen, setTooltipOpen] = useState<string | null>(null);

  // Load saved from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("uk-maternity-scenarios");
      if (saved) setSavedScenarios(JSON.parse(saved));
    } catch { /* ignore */ }
  }, []);

  const inputs = scenarios[activeScenario];

  // -- Input validation helpers -----------------------------------------------
  const validateAwe = useCallback((value: number): number => {
    // Guard against NaN, Infinity, and negative values
    if (!Number.isFinite(value)) return 0;
    return validateCurrency(value, 10000); // Cap at £10,000/week
  }, []);

  const validateWeeksOff = useCallback((value: number): number => {
    return clampNumber(Math.round(value), 1, 52);
  }, []);

  // -- Validated inputs --------------------------------------------------------
  const validatedAwe = useMemo(() => validateAwe(inputs.avgWeeklyEarnings), [inputs.avgWeeklyEarnings, validateAwe]);
  const validatedWeeks = useMemo(() => validateWeeksOff(inputs.weeksOff), [inputs.weeksOff, validateWeeksOff]);

  // Case-mode AWE adjustment
  const adjustedAwe = useMemo(() => {
    if (caseMode === "best") return validatedAwe;
    if (caseMode === "worst") return Math.min(validatedAwe, SMP_RATE);
    return validatedAwe;
  }, [validatedAwe, caseMode]);

  const update = useCallback(<K extends keyof MaternityInputs>(key: K, value: MaternityInputs[K]) => {
    setScenarios((prev) => ({ ...prev, [activeScenario]: { ...prev[activeScenario], [key]: value } }));
  }, [activeScenario]);

  // -- Memoized calculations ---------------------------------------------------
  const eligible = useMemo(() => adjustedAwe >= SMP_THRESHOLD, [adjustedAwe]);

  const smpCalc = useMemo(() => computeSmpCalc(adjustedAwe, validatedWeeks), [adjustedAwe, validatedWeeks]);

  // Scenario B calc (compare mode)
  const scenarioBInputs = scenarios.scenarioB;
  const scenarioBAwe = useMemo(() => {
    if (caseMode === "best") return validateAwe(scenarioBInputs.avgWeeklyEarnings);
    if (caseMode === "worst") return Math.min(validateAwe(scenarioBInputs.avgWeeklyEarnings), SMP_RATE);
    return validateAwe(scenarioBInputs.avgWeeklyEarnings);
  }, [scenarioBInputs.avgWeeklyEarnings, caseMode, validateAwe]);
  const scenarioBWeeks = useMemo(() => validateWeeksOff(scenarioBInputs.weeksOff), [scenarioBInputs.weeksOff, validateWeeksOff]);
  const scenarioBResult = useMemo(() => computeSmpCalc(scenarioBAwe, scenarioBWeeks), [scenarioBAwe, scenarioBWeeks]);
  const scenarioBMonthly = useMemo(() => scenarioBResult.effectiveWeeks > 0 ? scenarioBResult.smpTotal / (scenarioBResult.effectiveWeeks / 4.33) : 0, [scenarioBResult.smpTotal, scenarioBResult.effectiveWeeks]);

  const employerReclaim = useMemo(() => {
    const reclaimPct = inputs.reclaimRate === "103" ? SMP_RECLAIM_103 : SMP_RECLAIM_92;
    return smpCalc.smpTotal * reclaimPct;
  }, [smpCalc.smpTotal, inputs.reclaimRate]);

  const sspTotal = useMemo(() => {
    const effectiveWeeks = Math.min(smpCalc.effectiveWeeks, SSP_WEEKS);
    if (effectiveWeeks <= 0) return 0;
    return SSP_DAILY_RATE * 5 * effectiveWeeks;
  }, [smpCalc.effectiveWeeks]);

  const maTotal = useMemo(() => {
    return SMP_RATE * smpCalc.smpWeeksFlat;
  }, [smpCalc.smpWeeksFlat]);

  const monthlySmp = useMemo(() => {
    if (smpCalc.effectiveWeeks <= 0) return 0;
    return smpCalc.smpTotal / (smpCalc.effectiveWeeks / 4.33);
  }, [smpCalc.smpTotal, smpCalc.effectiveWeeks]);

  const saveScenario = useCallback(() => {
    if (!saveName.trim()) return;
    const newSaved: SavedScenario = { name: saveName.trim(), inputs: { ...inputs }, timestamp: Date.now() };
    const updated = [...savedScenarios.filter(s => s.name !== saveName.trim()), newSaved];
    setSavedScenarios(updated);
    try { localStorage.setItem("uk-maternity-scenarios", JSON.stringify(updated)); } catch { /* ignore */ }
    setSaveDialogOpen(false);
    setSaveName("");
  }, [saveName, inputs, savedScenarios]);

  const loadScenario = useCallback((saved: SavedScenario) => {
    setScenarios(prev => ({ ...prev, [activeScenario]: { ...saved.inputs } }));
  }, [activeScenario]);

  const deleteScenario = useCallback((name: string) => {
    const updated = savedScenarios.filter(s => s.name !== name);
    setSavedScenarios(updated);
    try { localStorage.setItem("uk-maternity-scenarios", JSON.stringify(updated)); } catch { /* ignore */ }
  }, [savedScenarios]);

  const exportCSV = useCallback(() => {
    const rows: string[][] = [["Phase", "Weeks", "Weekly Rate", "Total"]];
    if (inputs.employmentStatus === "employed" && eligible) {
      if (smpCalc.smpWeeks90Pct > 0) rows.push([`Weeks 1-${smpCalc.smpWeeks90Pct} (90% AWE)`, smpCalc.smpWeeks90Pct.toString(), formatGBP2(adjustedAwe * 0.90), formatGBP2(smpCalc.smpFrom90Pct)]);
      if (smpCalc.smpWeeksFlat > 0) rows.push([`Weeks ${smpCalc.smpWeeks90Pct + 1}-${smpCalc.smpWeeks90Pct + smpCalc.smpWeeksFlat} (Flat Rate)`, smpCalc.smpWeeksFlat.toString(), formatGBP2(SMP_RATE), formatGBP2(smpCalc.smpFromFlat)]);
      if (smpCalc.smpWeeksUnpaid > 0) rows.push([`Weeks ${smpCalc.smpWeeks90Pct + smpCalc.smpWeeksFlat + 1}-52 (Unpaid)`, smpCalc.smpWeeksUnpaid.toString(), "£0.00", "£0.00"]);
      rows.push(["TOTAL", smpCalc.effectiveWeeks.toString(), "", formatGBP2(smpCalc.smpTotal)]);
      rows.push([]);
      rows.push(["Employer Reclaim", "", "", formatGBP2(employerReclaim)]);
      rows.push(["Net Employer Cost", "", "", formatGBP2(Math.max(0, smpCalc.smpTotal - employerReclaim))]);
    } else {
      rows.push(["Maternity Allowance", Math.min(validatedWeeks, SMP_WEEKS_FLAT).toString(), formatGBP2(SMP_RATE), formatGBP2(maTotal)]);
    }
    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `maternity-pay-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  }, [inputs, eligible, smpCalc, adjustedAwe, employerReclaim, validatedWeeks, maTotal]);

  const Tooltip = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
    <details className="group" open={tooltipOpen === id} onToggle={(e) => setTooltipOpen((e.target as HTMLDetailsElement).open ? id : null)}>
      <summary className="text-sm font-medium text-primary cursor-pointer hover:text-primary/70 transition-colors flex items-center gap-2 list-none">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-secondary group-open:rotate-90 transition-transform flex-shrink-0"><path d="M9 18l6-6-6-6"/></svg>
        {title}
      </summary>
      <p className="text-xs text-secondary leading-relaxed mt-1.5 pl-4">{children}</p>
    </details>
  );

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header */}
      <div className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
            <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
          </svg>
        </div>
        <div>
          <h2 className="font-serif text-xl text-primary">Maternity Pay Calculator</h2>
          <p className="text-xs text-secondary">Calculate your Statutory Maternity Pay (SMP) or Maternity Allowance</p>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-3 animate-slide-up" style={{ animationDelay: '50ms' }}>
        <div className="flex rounded-lg border border-primary/20 overflow-hidden">
          {([["single", "Single View"], ["compare", "Compare Scenarios"]] as const).map(([mode, label]) => (
            <button key={mode} onClick={() => setViewMode(mode)} className={`px-3 py-1.5 text-xs font-medium transition-all ${viewMode === mode ? "bg-primary text-white" : "bg-surface text-primary hover:bg-primary/5"}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-secondary">Scenario:</span>
          <div className="flex rounded-lg border border-primary/20 overflow-hidden">
            {([["expected", "Expected"], ["best", "Best Case"], ["worst", "Worst Case"]] as const).map(([mode, label]) => (
              <button key={mode} onClick={() => setCaseMode(mode)} className={`px-2.5 py-1.5 text-xs font-medium transition-all ${caseMode === mode ? "bg-primary text-white" : "bg-surface text-primary hover:bg-primary/5"}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button onClick={() => setSaveDialogOpen(true)} className="inline-flex items-center gap-1.5 text-xs font-medium rounded-full border border-primary/30 bg-surface text-primary px-3 py-1.5 hover:border-primary/60 hover:bg-primary/5 transition-all">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg>
            Save Scenario
          </button>
          <button onClick={exportCSV} className="inline-flex items-center gap-1.5 text-xs font-medium rounded-full border border-primary/30 bg-surface text-primary px-3 py-1.5 hover:border-primary/60 hover:bg-primary/5 transition-all">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Export CSV
          </button>
        </div>
      </div>

      {/* Save Dialog */}
      {saveDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface rounded-xl border border-primary/20 shadow-xl p-6 w-full max-w-sm mx-4">
            <h3 className="font-serif text-lg text-primary mb-4">Save Scenario</h3>
            <InputField label="Scenario name" value={saveName} onChange={(v) => setSaveName(v)} placeholder="e.g. Full 52 weeks at £500/wk" />
            <div className="flex gap-2 mt-4">
              <button onClick={saveScenario} className="flex-1 rounded-lg bg-primary text-white text-sm font-medium py-2 hover:bg-primary/90 transition-colors">Save</button>
              <button onClick={() => { setSaveDialogOpen(false); setSaveName(""); }} className="flex-1 rounded-lg border border-primary/20 text-primary text-sm font-medium py-2 hover:bg-primary/5 transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Saved Scenarios */}
      {savedScenarios.length > 0 && (
        <div className="flex flex-wrap gap-2 animate-slide-up" style={{ animationDelay: '75ms' }}>
          <span className="text-xs text-secondary self-center">Saved:</span>
          {savedScenarios.map((s) => (
            <div key={s.name} className="flex items-center gap-1 rounded-full border border-primary/20 bg-surface px-2.5 py-1 group">
              <button onClick={() => loadScenario(s)} className="text-xs text-primary font-medium hover:text-primary/70 transition-colors">{s.name}</button>
              <button onClick={() => deleteScenario(s.name)} className="text-secondary opacity-0 group-hover:opacity-100 transition-opacity text-xs hover:text-red-600">×</button>
            </div>
          ))}
        </div>
      )}

      {/* Case Mode Banner */}
      {caseMode !== "expected" && (
        <div className={`rounded-card p-4 border animate-slide-up ${caseMode === "best" ? "bg-green-50/80 border-green-200/60" : "bg-red-50/80 border-red-200/60"}`}>
          <p className={`text-xs font-medium ${caseMode === "best" ? "text-green-800" : "text-red-800"}`}>
            {caseMode === "best" ? "Best Case: Full 90% pay maintained throughout (e.g., employer tops up pay)." : "Worst Case: Flat rate applies from week 1 (e.g., employer pay cuts or earnings near threshold)."}
          </p>
        </div>
      )}

      {/* Scenario tabs (compare mode) */}
      {viewMode === "compare" && (
        <div className="flex gap-6 animate-slide-up" style={{ animationDelay: '75ms' }}>
          {([["scenarioA", scenarioNames.scenarioA], ["scenarioB", scenarioNames.scenarioB]] as const).map(([key, name]) => (
            <div key={key} className="flex items-center gap-2">
              <button onClick={() => setActiveScenario(key)} className={`text-sm font-medium pb-0.5 border-b-2 transition-colors ${activeScenario === key ? "border-primary text-primary" : "border-transparent text-secondary hover:text-primary"}`}>
                A: {scenarioNames.scenarioA}
              </button>
              <span className="text-secondary">/</span>
              <button onClick={() => setActiveScenario("scenarioB")} className={`text-sm font-medium pb-0.5 border-b-2 transition-colors ${activeScenario === "scenarioB" ? "border-primary text-primary" : "border-transparent text-secondary hover:text-primary"}`}>
                B: {scenarioNames.scenarioB}
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
          <SelectField
            label="Employment status"
            value={inputs.employmentStatus}
            onChange={(e) =>
              update("employmentStatus", e.target.value as EmploymentStatus)
            }
            options={EMPLOYMENT_OPTIONS}
          />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <InputField
            label="Average weekly earnings"
            prefix="£"
            value={
              validatedAwe > 0
                ? validatedAwe.toFixed(2)
                : ""
            }
            onChange={(v) => {
              const raw = v.replace(/[^0-9.]/g, "");
              update("avgWeeklyEarnings", validateAwe(Number(raw)));
            }}
            max={10000}
            helper={
              validatedAwe < SMP_THRESHOLD
                ? `Below £123/week threshold — not eligible for SMP`
                : `Must be ≥ £123/week for 8 weeks prior to due date`
            }
          />
          </div>

          {!eligible && (
            <div className="bg-red-50 border border-red-300 rounded-card p-4 animate-slide-up hover:bg-red-100/50 transition-colors" style={{ animationDelay: '150ms' }}>
              <div className="flex items-start gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-600 mt-0.5 flex-shrink-0">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4M12 16h.01" />
                </svg>
              <p className="text-xs text-red-800 leading-relaxed">
                <strong>Not eligible for SMP:</strong> You need to earn at least £123/week
                (2024-25 rate) for 8 consecutive weeks within the 15-week period before
                the due date. Check Maternity Allowance if self-employed or freelance.
              </p>
              </div>
            </div>
          )}

          <div className="animate-slide-up" style={{ animationDelay: '175ms' }}>
          <SliderInput
            label="Weeks off work"
            value={validatedWeeks}
            onChange={(v) => update("weeksOff", validateWeeksOff(v))}
            min={1}
            max={52}
            step={1}
            formatValue={(v) =>
              v === 52
                ? "52 weeks (full year)"
                : `${v} week${v !== 1 ? "s" : ""}`
            }
          />
          </div>

          {validatedWeeks > 26 && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4 animate-slide-up hover:bg-amber-100/50 transition-colors" style={{ animationDelay: '200ms' }}>
              <div className="flex items-start gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4M12 16h.01" />
                </svg>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Weeks 27-52 are unpaid.</strong> SMP covers 39 weeks total.
                You may be eligible for Extended Unpaid Parental Leave or shared parental leave.
              </p>
              </div>
            </div>
          )}

          <div className="animate-slide-up" style={{ animationDelay: '225ms' }}>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={inputs.partnerAlsoClaiming}
              onChange={(e) => update("partnerAlsoClaiming", e.target.checked)}
              className="mt-0.5 accent-primary"
            />
            <div>
              <span className="text-sm font-medium text-primary">
                Partner also claiming SMP / MA
              </span>
              <p className="text-xs text-secondary mt-0.5">
                Both partners may qualify independently if both are eligible employees,
                or one partner may claim MA while the other claims SMP.
              </p>
            </div>
          </label>
          </div>

          {inputs.employmentStatus === "employed" && eligible && (
            <div className="animate-slide-up" style={{ animationDelay: '250ms' }}>
            <SelectField
              label="SMP reclaim rate (employer)"
              value={inputs.reclaimRate}
              onChange={(e) => update("reclaimRate", e.target.value as SmPReclaimRate)}
              options={RECLAIM_OPTIONS}
            />
            </div>
          )}

          {inputs.employmentStatus === "employed" && (
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '275ms' }}>
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <path d="M2 10h20" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">
                  SMP 2024-25 Rates
                </p>
              </div>
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">Weeks 1-6</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  90% of weekly earnings
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">Weeks 7-39</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  £{SMP_RATE.toFixed(2)}/week
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                <span className="text-sm text-secondary">Weeks 40-52</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  Unpaid
                </span>
              </div>
            </div>
          )}

          {/* Educational Tooltips */}
          <div className="animate-slide-up" style={{ animationDelay: '250ms' }}>
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Key Facts &amp; Eligibility</p>
              </div>
              <Tooltip id="eligibility" title="Who is eligible for SMP?">To qualify for SMP you must: (1) be an employee (not self-employed), (2) earn at least £123/week average, (3) have worked for your employer for at least 26 weeks by the 15th week before due date, (4) still be pregnant at the due date.</Tooltip>
              <Tooltip id="reclaim" title="About the reclaim rate">Small employers (those with annual Class 1A NI bill under £45,000) can reclaim 103% of SMP from HMRC. Standard employers reclaim 92%.</Tooltip>
              <Tooltip id="tax" title="Is SMP taxable?">SMP is taxable but usually falls within your Personal Allowance, so most people pay little to no additional tax on it. The first £12,570 (2024-25) of income is tax-free.</Tooltip>
              <Tooltip id="partner" title="Partner rights &amp; Shared Parental Leave">Fathers and partners can claim Statutory Paternity Pay (ShPP) for 2 weeks and may qualify for Shared Parental Leave and pay if the mother gives up some SMP.</Tooltip>
            </div>
          </div>

          {/* Scenario B Inputs (compare mode) */}
          {viewMode === "compare" && (
            <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4" style={{ animationDelay: '275ms' }}>
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Scenario B: {scenarioNames.scenarioB}</p>
              </div>
              <InputField label="Name" value={scenarioNames.scenarioB} onChange={(v) => setScenarioNames(prev => ({ ...prev, scenarioB: v }))} placeholder="e.g. Part-time return" />
              <SelectField label="Employment" value={scenarios.scenarioB.employmentStatus} onChange={(e) => setScenarios(prev => ({ ...prev, scenarioB: { ...prev.scenarioB, employmentStatus: e.target.value as EmploymentStatus } }))} options={EMPLOYMENT_OPTIONS} />
              <InputField label="Avg weekly earnings" prefix="£" value={scenarios.scenarioB.avgWeeklyEarnings > 0 ? scenarios.scenarioB.avgWeeklyEarnings.toFixed(2) : ""} onChange={(v) => { const raw = v.replace(/[^0-9.]/g, ""); setScenarios(prev => ({ ...prev, scenarioB: { ...prev.scenarioB, avgWeeklyEarnings: validateAwe(Number(raw)) } })); }} max={10000} />
              <SliderInput label="Weeks off" value={scenarioBWeeks} onChange={(v) => setScenarios(prev => ({ ...prev, scenarioB: { ...prev.scenarioB, weeksOff: validateWeeksOff(v) } }))} min={1} max={52} step={1} formatValue={(v) => v === 52 ? "52 weeks" : v === 39 ? "39 weeks" : `${v}w`} />
            </div>
          )}
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {viewMode === "compare" ? (
            /* -- COMPARE VIEW -- */
            <>
              <div className="rounded-card border border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5 p-5 animate-slide-up" style={{ animationDelay: '0ms' }}>
                <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3 text-center">Scenario Comparison</p>
                <div className="flex gap-4 text-center">
                  <div className="flex-1">
                    <p className="text-xs text-secondary mb-1">{scenarioNames.scenarioA}</p>
                    <p className="font-serif text-2xl text-primary">{formatGBP2(smpCalc.smpTotal)}</p>
                    <p className="text-xs text-secondary">{formatGBP2(monthlySmp)}/mo × {smpCalc.effectiveWeeks}w</p>
                  </div>
                  <div className="w-px bg-primary/20" />
                  <div className="flex-1">
                    <p className="text-xs text-secondary mb-1">{scenarioNames.scenarioB}</p>
                    <p className="font-serif text-2xl text-primary">{formatGBP2(scenarioBResult.smpTotal)}</p>
                    <p className="text-xs text-secondary">{formatGBP2(scenarioBMonthly)}/mo × {scenarioBResult.effectiveWeeks}w</p>
                  </div>
                </div>
                <div className="border-t border-primary/10 mt-3 pt-3 flex items-center justify-center gap-2">
                  <span className="text-xs text-secondary">Difference:</span>
                  <span className={`text-xs font-semibold ${smpCalc.smpTotal >= scenarioBResult.smpTotal ? "text-green-700" : "text-red-700"}`}>
                    {smpCalc.smpTotal >= scenarioBResult.smpTotal ? "+" : ""}{formatGBP2(smpCalc.smpTotal - scenarioBResult.smpTotal)}
                  </span>
                </div>
              </div>

              <div className="rounded-card border border-primary/20 bg-surface p-5 animate-slide-up" style={{ animationDelay: '50ms' }}>
                <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">Phase-by-Phase Comparison</p>
                {[
                  { label: "Weeks 1-6 (90%)", valA: smpCalc.smpFrom90Pct, valB: scenarioBResult.smpFrom90Pct, color: "green" },
                  { label: "Weeks 7-39 (Flat)", valA: smpCalc.smpFromFlat, valB: scenarioBResult.smpFromFlat, color: "amber" },
                ].map(({ label, valA, valB: valBb, color }) => {
                  const max = Math.max(valA, valBb, 1);
                  const barColor = color === "green" ? "bg-green-400" : "bg-amber-400";
                  return (
                    <div key={label} className="mb-3 last:mb-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm text-primary">{label}</span>
                        <div className="flex gap-3 text-xs tabular-nums">
                          <span className="text-primary font-medium">A: {formatGBP2(valA)}</span>
                          <span className="text-secondary">B: {formatGBP2(valBb)}</span>
                        </div>
                      </div>
                      <div className="flex gap-1 h-4 rounded-full overflow-hidden">
                        <div className={`${barColor} rounded-l-full`} style={{ width: `${max > 0 ? (valA / max) * 100 : 0}%` }} />
                        <div className="bg-blue-400" style={{ width: `${max > 0 ? (valBb / max) * 100 : 0}%` }} />
                      </div>
                    </div>
                  );
                })}
                <div className="flex gap-2 mt-2 pt-2 border-t border-primary/10">
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-green-400"/><span className="text-xs text-secondary">Scenario A</span></div>
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-blue-400"/><span className="text-xs text-secondary">Scenario B</span></div>
                </div>
              </div>

              {caseMode !== "expected" && (
                <div className={`rounded-card border p-4 text-center ${caseMode === "best" ? "bg-green-50/80 border-green-200/60" : "bg-red-50/80 border-red-200/60"}`}>
                  <p className={`text-xs font-medium ${caseMode === "best" ? "text-green-800" : "text-red-800"}`}>Showing {caseMode} case for both scenarios</p>
                </div>
              )}
            </>
          ) : inputs.employmentStatus === "employed" ? (
            <>
              <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
              <ResultCard
                label="Total SMP Received"
                value={formatGBP2(smpCalc.smpTotal)}
                sublabel={`${formatGBP2(monthlySmp)}/month over ${smpCalc.effectiveWeeks} weeks`}
                variant="primary"
              />
              </div>

              <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '150ms' }}>
                <div className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">
                    SMP Breakdown ({smpCalc.effectiveWeeks} weeks)
                  </p>
                </div>
                <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">
                    Weeks 1-{smpCalc.smpWeeks90Pct} (90% of £{validatedAwe.toFixed(2)})
                  </span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {formatGBP2(smpCalc.smpFrom90Pct)}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">
                    Weeks {smpCalc.smpWeeks90Pct + 1}-{smpCalc.smpWeeks90Pct + smpCalc.smpWeeksFlat} (£{SMP_RATE.toFixed(2)}/wk)
                  </span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {formatGBP2(smpCalc.smpFromFlat)}
                  </span>
                </div>
                {smpCalc.smpWeeksUnpaid > 0 && (
                  <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                    <span className="text-sm text-secondary">
                      Weeks {smpCalc.smpWeeks90Pct + smpCalc.smpWeeksFlat + 1}-{smpCalc.effectiveWeeks} (unpaid)
                    </span>
                    <span className="text-sm font-semibold text-red-400 tabular-nums">
                      £0.00
                    </span>
                  </div>
                )}
                <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-primary">Total SMP</span>
                  <span className="text-sm font-bold text-primary tabular-nums">
                    {formatGBP2(smpCalc.smpTotal)}
                  </span>
                </div>
              </div>

              <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
              <ResultCard
                label="Employer SMP Reclaim"
                value={formatGBP2(employerReclaim)}
                sublabel={
                  inputs.reclaimRate === "103"
                    ? "Small employer rate (103%)"
                    : "Standard rate (92%)"
                }
                variant="neutral"
              />
              </div>

              <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-2 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '250ms' }}>
                <div className="flex items-center gap-2 mb-1">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium mb-1">
                    Net Cost to Employer
                  </p>
                </div>
                <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">Gross SMP paid</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {formatGBP2(smpCalc.smpTotal)}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">Reclaim ({inputs.reclaimRate}%)</span>
                  <span className="text-sm font-semibold text-green-700 tabular-nums">
                    -{formatGBP2(employerReclaim)}
                  </span>
                </div>
                <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-primary">Net employer cost</span>
                  <span className="text-sm font-bold text-primary tabular-nums">
                    {formatGBP2(Math.max(0, smpCalc.smpTotal - employerReclaim))}
                  </span>
                </div>
              </div>

              {/* -- SMP vs Actual Pay Comparison -- */}
              <div className="border-t border-primary/10 pt-5 mt-1">
                <h3 className="font-serif text-base text-primary mb-3 flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary flex-shrink-0">
                    <path d="M18 20V10M12 20V4M6 20v-6"/>
                  </svg>
                  SMP vs Your Actual Pay
                </h3>
                <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
                  <p className="text-xs text-secondary leading-relaxed">
                    Compare what you would earn at work versus what SMP pays during each phase of maternity leave.
                  </p>
                  {[
                    {
                      phase: "Weeks 1–6",
                      description: "90% of your normal weekly pay",
                      actualPay: validatedAwe,
                      smpPay: smpCalc.smp90PctWeekly,
                      color: "green",
                    },
                    {
                      phase: "Weeks 7–39",
                      description: "Standard SMP rate",
                      actualPay: validatedAwe,
                      smpPay: SMP_RATE,
                      color: "amber",
                    },
                    {
                      phase: "Weeks 40–52",
                      description: "Unpaid leave",
                      actualPay: 0,
                      smpPay: 0,
                      color: "red",
                    },
                  ].map(({ phase, description, actualPay, smpPay, color }) => {
                    const gap = actualPay - smpPay;
                    const barMax = validatedAwe;
                    return (
                      <div key={phase} className="flex flex-col gap-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="text-sm font-medium text-primary">{phase}</span>
                            <p className="text-xs text-secondary">{description}</p>
                          </div>
                          <div className="text-right">
                            {actualPay > 0 ? (
                              <>
                                <span className={`text-xs font-semibold block ${color === "green" ? "text-green-700" : "text-amber-700"}`}>
                                  SMP: {formatGBP2(smpPay)}/wk
                                </span>
                                <span className="text-xs text-secondary">
                                  vs {formatGBP2(actualPay)}/wk normal
                                </span>
                              </>
                            ) : (
                              <span className="text-xs text-secondary">No pay</span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1 h-3 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-l-full ${color === "green" ? "bg-green-400" : color === "amber" ? "bg-amber-400" : "bg-red-300"}`}
                            style={{ width: barMax > 0 ? `${(smpPay / barMax) * 100}%` : "0%" }}
                          />
                          {gap > 0 && (
                            <div
                              className="h-full bg-red-300 rounded-r-full flex items-center justify-end pr-1"
                              style={{ width: barMax > 0 ? `${(gap / barMax) * 100}%` : "0%" }}
                            >
                              {gap > 0 && barMax > 0 && (gap / barMax) * 100 > 12 && (
                                <span className="text-[8px] text-red-700 font-medium whitespace-nowrap">-{formatGBP2(gap)}</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div className="mt-2 pt-3 border-t border-primary/10 flex items-start gap-2">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-secondary mt-0.5 flex-shrink-0">
                      <circle cx="12" cy="12" r="10"/>
                      <path d="M12 8v4M12 16h.01"/>
                    </svg>
                    <p className="text-xs text-secondary leading-relaxed">
                      SMP is taxable but usually within your Personal Allowance, so most people owe little to no extra tax on SMP. The coloured portion shows SMP pay; the red portion shows the earnings gap versus your normal salary.
                    </p>
                  </div>
                </div>
              </div>
            </>
          ) : inputs.employmentStatus === "self_employed" ? (
            <>
              <div className="bg-red-50 border border-red-300 rounded-card p-4">
                <p className="text-xs text-red-800 leading-relaxed">
                  <strong>Self-employed: No SMP eligibility.</strong> You pay Class 2 NICs
                  (voluntary) and Class 3 (voluntary) — neither qualifies for SMP. You
                  can check Maternity Allowance if you have sufficient NICs.
                </p>
              </div>

              <ResultCard
                label="Statutory Sick Pay (SSP) — comparison"
                value={formatGBP2(sspTotal)}
                sublabel="£23.75/day × 5 days × up to 28 weeks"
                variant="neutral"
              />

              <ResultCard
                label="Maternity Allowance (if eligible)"
                value={formatGBP2(maTotal)}
                sublabel={`£${SMP_RATE.toFixed(2)}/wk × ${smpCalc.smpWeeksFlat} weeks (with sufficient NICs)`}
                variant="primary"
              />
            </>
          ) : (
            <>
              <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
                <p className="text-xs text-amber-800 leading-relaxed">
                  <strong>Freelancer / contractor:</strong> No SMP eligibility as a
                  self-employed worker. Maternity Allowance may be available if you have paid
                  enough Class 2 NICs.
                </p>
              </div>

              <ResultCard
                label="Maternity Allowance"
                value={formatGBP2(maTotal)}
                sublabel={`£${SMP_RATE.toFixed(2)}/wk × ${smpCalc.smpWeeksFlat} qualifying weeks`}
                variant="primary"
              />
            </>
          )}

          {inputs.partnerAlsoClaiming && (
            <div className="bg-green-50 border border-green-300 rounded-card p-4">
              <p className="text-xs text-green-800 leading-relaxed">
                <strong>Shared claim:</strong> Partners who both qualify can split SMP/MA
                claims, or one partner can claim while the other takes Shared Parental Leave.
                This may increase total household income during the leave period.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
