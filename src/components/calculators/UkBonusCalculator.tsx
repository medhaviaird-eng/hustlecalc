"use client";

import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2, getMarginalRate } from "@/lib/uk-tax-engine";
import { NI_BANDS, EMPLOYER_NI_BANDS } from "@/lib/uk-tax-data";
import { validateCurrency, validatePositiveNumber, clampNumber } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";

type Country = 'england' | 'scotland' | 'wales' | 'northern_ireland';

const NI_UPPER_EARNINGS_LIMIT = NI_BANDS.upperEarningsLimit;
const NI_PRIMARY_THRESHOLD = NI_BANDS.primaryThreshold;
const NI_EMPLOYEE_RATE = NI_BANDS.rate;
const NI_EMPLOYEE_UPPER_RATE = NI_BANDS.upperRate;
const EMPLOYER_NI_SECONDARY_THRESHOLD = EMPLOYER_NI_BANDS.secondaryThreshold;
const EMPLOYER_NI_RATE = EMPLOYER_NI_BANDS.rate;

const STORAGE_KEY = "uk_bonus_scenarios";

interface BonusScenario {
  id: string;
  name: string;
  salary: number;
  bonus: number;
  country: Country;
}

function calcBonusMetrics(salary: number, bonus: number, country: Country, marginalRateOverride?: number) {
  if (!Number.isFinite(salary) || !Number.isFinite(bonus) || salary < 0 || bonus < 0) {
    return {
      marginalRate: 0.2,
      taxOnBonus: 0,
      niOnLower: 0,
      niOnUpper: 0,
      totalNiOnBonus: 0,
      netBonus: 0,
      employerNIOnBonus: 0,
      keepPercentage: 0,
      taxPercentage: 0,
    };
  }

  const totalIncome = salary + bonus;
  const marginalRate = marginalRateOverride ?? getMarginalRate(totalIncome, country);
  const taxOnBonus = bonus * marginalRate;

  const niOnLower = Math.min(bonus, Math.max(0, NI_UPPER_EARNINGS_LIMIT - salary)) * NI_EMPLOYEE_RATE;
  const niOnUpper = Math.max(0, bonus - Math.max(0, NI_UPPER_EARNINGS_LIMIT - salary)) * NI_EMPLOYEE_UPPER_RATE;
  const totalNiOnBonus = niOnLower + niOnUpper;

  const netBonus = bonus - taxOnBonus - totalNiOnBonus;

  const salaryAboveThreshold = Math.max(0, salary - EMPLOYER_NI_SECONDARY_THRESHOLD);
  const combinedAboveThreshold = Math.max(0, salary + bonus - EMPLOYER_NI_SECONDARY_THRESHOLD);
  const employerNIOnBonus = (combinedAboveThreshold - salaryAboveThreshold) * EMPLOYER_NI_RATE;

  const keepPercentage = bonus > 0 ? clampNumber((netBonus / bonus) * 100, 0, 100) : 0;
  const taxPercentage = bonus > 0 ? clampNumber(((taxOnBonus + totalNiOnBonus) / bonus) * 100, 0, 100) : 0;

  return {
    marginalRate,
    taxOnBonus,
    niOnLower,
    niOnUpper,
    totalNiOnBonus,
    netBonus,
    employerNIOnBonus,
    keepPercentage,
    taxPercentage,
  };
}

const PRESET_SCENARIOS: BonusScenario[] = [
  { id: "1", name: "Typical bonus", salary: 40000, bonus: 5000, country: "england" },
  { id: "2", name: "Large bonus", salary: 50000, bonus: 15000, country: "england" },
  { id: "3", name: "Scottish higher rate", salary: 75000, bonus: 10000, country: "scotland" },
  { id: "4", name: "Executive bonus", salary: 100000, bonus: 50000, country: "england" },
];

function isValidBonusScenario(val: unknown): val is BonusScenario {
  if (typeof val !== "object" || val === null) return false;
  const s = val as Record<string, unknown>;
  return (
    typeof s.id === "string" &&
    typeof s.name === "string" &&
    typeof s.salary === "number" &&
    typeof s.bonus === "number" &&
    typeof s.country === "string" &&
    Number.isFinite(s.salary) &&
    Number.isFinite(s.bonus) &&
    s.salary >= 0 &&
    s.bonus >= 0
  );
}

function loadScenarios(): BonusScenario[] {
  if (typeof window === "undefined") return PRESET_SCENARIOS;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.every(isValidBonusScenario)) {
        return parsed;
      }
    }
  } catch {}
  return PRESET_SCENARIOS;
}

function persistScenarios(scenarios: BonusScenario[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scenarios));
  } catch {}
}

export function UkBonusCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(40000);
  const [bonusAmount, setBonusAmount] = useState(5000);
  const [country, setCountry] = useState<Country>("england");
  const [viewMode, setViewMode] = useState<"single" | "comparison" | "grosspay">("single");
  const [compareBonus, setCompareBonus] = useState(10000);
  const [compareSalary, setCompareSalary] = useState(50000);
  const [compareCountry, setCompareCountry] = useState<Country>("england");
  const [targetNet, setTargetNet] = useState(5000);
  const [scenarios, setScenarios] = useState<BonusScenario[]>(PRESET_SCENARIOS);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("1");
  const [scenarioName, setScenarioName] = useState("");
  const [showSave, setShowSave] = useState(false);
  const [copied, setCopied] = useState(false);

  const [marginalRateApi, setMarginalRateApi] = useState<number | null>(null);
  const [compareMarginalRateApi, setCompareMarginalRateApi] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const compareAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setScenarios(loadScenarios());
  }, []);

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const income = grossAnnual + bonusAmount;
    fetch(`/api/uk-tax/marginal-rate?income=${income}&country=${country}`, {
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (data.marginalRate) setMarginalRateApi(data.marginalRate); })
      .catch((err) => { if (err.name === "AbortError") return; });

    return () => controller.abort();
  }, [grossAnnual, bonusAmount, country]);

  useEffect(() => {
    if (viewMode !== "comparison") return;
    compareAbortRef.current?.abort();
    const controller = new AbortController();
    compareAbortRef.current = controller;

    const income = compareSalary + compareBonus;
    fetch(`/api/uk-tax/marginal-rate?income=${income}&country=${compareCountry}`, { signal: controller.signal })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (data.marginalRate) setCompareMarginalRateApi(data.marginalRate); })
      .catch((err) => { if (err.name === "AbortError") return; });

    return () => controller.abort();
  }, [viewMode, compareSalary, compareBonus, compareCountry]);

  const calculations = useMemo(() =>
    calcBonusMetrics(grossAnnual, bonusAmount, country, marginalRateApi ?? undefined),
    [grossAnnual, bonusAmount, country, marginalRateApi]
  );

  const compareCalc = useMemo(() =>
    viewMode === "comparison"
      ? calcBonusMetrics(compareSalary, compareBonus, compareCountry, compareMarginalRateApi ?? undefined)
      : null,
    [viewMode, compareSalary, compareBonus, compareCountry, compareMarginalRateApi]
  );

  const grossUpCalc = useMemo(() => {
    if (viewMode !== "grosspay" || targetNet <= 0) return null;
    let low = targetNet;
    let high = targetNet * 3;
    let result = high;

    for (let i = 0; i < 50; i++) {
      const mid = (low + high) / 2;
      const { netBonus } = calcBonusMetrics(grossAnnual, mid, country, marginalRateApi ?? undefined);
      if (Math.abs(netBonus - targetNet) < 0.01) {
        result = mid;
        break;
      }
      if (netBonus < targetNet) {
        low = mid;
      } else {
        high = mid;
      }
      result = mid;
    }

    const { netBonus, taxOnBonus, totalNiOnBonus, keepPercentage, employerNIOnBonus } = calcBonusMetrics(grossAnnual, result, country);
    return { requiredGross: result, taxOnBonus, totalNiOnBonus, netBonus, keepPercentage, employerNIOnBonus };
  }, [viewMode, targetNet, grossAnnual, country, marginalRateApi]);

  const handleGrossAnnualChange = useCallback((value: string) => {
    const raw = value.replace(/[^0-9]/g, "");
    setGrossAnnual(validateCurrency(Number(raw) || 0));
  }, []);

  const handleBonusAmountChange = useCallback((value: string) => {
    const raw = value.replace(/[^0-9]/g, "");
    setBonusAmount(validatePositiveNumber(Number(raw) || 0));
  }, []);

  const handleLoadScenario = (id: string) => {
    const VALID_COUNTRIES: Country[] = ["england", "scotland", "wales", "northern_ireland"];
    const s = scenarios.find(s => s.id === id);
    if (s && VALID_COUNTRIES.includes(s.country as Country)) {
      setGrossAnnual(s.salary);
      setBonusAmount(s.bonus);
      setCountry(s.country as Country);
      setSelectedScenarioId(id);
    }
  };

  const handleSaveScenario = () => {
    const trimmed = scenarioName.trim();
    if (!trimmed || scenarios.find(s => s.name === trimmed)) return;
    const newScenario: BonusScenario = {
      id: Date.now().toString(),
      name: trimmed,
      salary: grossAnnual,
      bonus: bonusAmount,
      country,
    };
    const updated = [...scenarios, newScenario];
    setScenarios(updated);
    persistScenarios(updated);
    setScenarioName("");
    setShowSave(false);
    setSelectedScenarioId(newScenario.id);
  };

  const handleDeleteScenario = (id: string) => {
    const updated = scenarios.filter(s => s.id !== id);
    setScenarios(updated);
    persistScenarios(updated);
    if (selectedScenarioId === id) setSelectedScenarioId("1");
  };

  const handleCopyToClipboard = () => {
    const text = [
      "UK Bonus Calculator Results",
      "=".repeat(40),
      `Salary: £${grossAnnual.toLocaleString()}`,
      `Bonus: £${bonusAmount.toLocaleString()}`,
      `Country: ${country}`,
      `Marginal Tax Rate: ${(calculations.marginalRate * 100).toFixed(0)}%`,
      "",
      `Gross Bonus: £${bonusAmount.toLocaleString()}`,
      `Income Tax: -${formatGBP(Math.round(calculations.taxOnBonus))}`,
      `National Insurance: -${formatGBP2(calculations.totalNiOnBonus)}`,
      `Total Deductions: -${formatGBP(Math.round(calculations.taxOnBonus + calculations.totalNiOnBonus))}`,
      "",
      `Net Bonus: ${formatGBP2(calculations.netBonus)}`,
      `You Keep: ${calculations.keepPercentage.toFixed(1)}%`,
      `HMRC Takes: ${calculations.taxPercentage.toFixed(1)}%`,
      "",
      `Employer NI on bonus: +${formatGBP2(calculations.employerNIOnBonus)}`,
      `Total Employer Cost: ${formatGBP2(bonusAmount + calculations.employerNIOnBonus)}`,
      "",
      `Generated: ${new Date().toLocaleDateString("en-GB")}`,
    ].join("\n");
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleExportCSV = () => {
    const rows = [
      ["Metric", "Value"],
      ["Salary", grossAnnual],
      ["Bonus", bonusAmount],
      ["Country", country],
      ["Marginal Rate", `${(calculations.marginalRate * 100).toFixed(0)}%`],
      ["Gross Bonus", bonusAmount],
      ["Income Tax", Math.round(calculations.taxOnBonus)],
      ["National Insurance", Math.round(calculations.totalNiOnBonus)],
      ["Total Deductions", Math.round(calculations.taxOnBonus + calculations.totalNiOnBonus)],
      ["Net Bonus", Math.round(calculations.netBonus)],
      ["Keep Percentage", `${calculations.keepPercentage.toFixed(1)}%`],
      ["Tax Percentage", `${calculations.taxPercentage.toFixed(1)}%`],
      ["Employer NI", Math.round(calculations.employerNIOnBonus)],
      ["Total Employer Cost", Math.round(bonusAmount + calculations.employerNIOnBonus)],
    ];
    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `uk-bonus-calculator-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resultsSummary = `Salary: £${grossAnnual.toLocaleString()} | Bonus: £${bonusAmount.toLocaleString()} | Net: ${formatGBP2(calculations.netBonus)}`;

  const COUNTRY_OPTIONS = [
    { value: "england" as Country, label: "England & Wales" },
    { value: "scotland" as Country, label: "Scotland" },
    { value: "wales" as Country, label: "Wales" },
    { value: "northern_ireland" as Country, label: "Northern Ireland" },
  ];

  return (
    <CalculatorShell
      header={
        <>
          <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-amber-50/50 to-primary/[0.04] p-6">
            <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-br from-amber-200/30 to-transparent rounded-full -translate-y-1/2 translate-x-1/4" />
            <div className="absolute bottom-0 left-0 w-20 h-20 bg-gradient-to-tr from-primary/8 to-transparent rounded-full translate-y-1/2 -translate-x-1/4" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl" />
            <div className="relative flex items-center gap-4">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-amber-400/20 to-primary/10 flex items-center justify-center shadow-lg border border-primary/15">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="M7 15h4M13 15h2M17 15h1M7 11h4M13 11h2M17 11h1" />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-xs font-medium text-amber-700 uppercase tracking-wider">Income</span>
                </div>
                <h2 className="font-serif text-2xl md:text-3xl text-primary">Bonus Calculator</h2>
                <p className="text-sm text-secondary mt-1">Calculate your net bonus after tax and National Insurance</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex gap-1 bg-surface border border-primary/20 rounded-xl p-1 shadow-sm">
              <button
                onClick={() => setViewMode("single")}
                className={`px-3 py-1.5 text-xs rounded transition-all ${viewMode === "single" ? "bg-primary text-white" : "text-secondary hover:text-primary"}`}
              >
                Single Bonus
              </button>
              <button
                onClick={() => setViewMode("comparison")}
                className={`px-3 py-1.5 text-xs rounded transition-all ${viewMode === "comparison" ? "bg-primary text-white" : "text-secondary hover:text-primary"}`}
              >
                Compare
              </button>
              <button
                onClick={() => setViewMode("grosspay")}
                className={`px-3 py-1.5 text-xs rounded transition-all ${viewMode === "grosspay" ? "bg-primary text-white" : "text-secondary hover:text-primary"}`}
              >
                Gross-Up
              </button>
            </div>

            <div className="flex items-center gap-3">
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
              <CalculatorActions calculatorName="UK Bonus Calculator" resultsSummary={resultsSummary} />
            </div>
          </div>
        </>
      }
      left={
        <>
          <div className="rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
            <InputField
              label="Your annual salary"
              prefix="£"
              value={grossAnnual.toString()}
              onChange={handleGrossAnnualChange}
            />
          </div>

          {viewMode === "grosspay" ? (
            <div className="rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
              <InputField
                label="Target net bonus amount"
                prefix="£"
                value={targetNet > 0 ? targetNet.toString() : ""}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  setTargetNet(validateCurrency(Number(raw) || 0));
                }}
                helper="Calculate what gross bonus you need to receive a specific net amount"
              />
            </div>
          ) : (
            <div className="rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
              <InputField
                label={viewMode === "comparison" ? "Bonus amount (Scenario A)" : "Bonus amount"}
                prefix="£"
                value={bonusAmount.toString()}
                onChange={handleBonusAmountChange}
              />
            </div>
          )}

          <div className="rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
            <SelectField
              label="Country"
              value={country}
              onChange={(e) => setCountry(e.target.value as Country)}
              options={COUNTRY_OPTIONS}
            />
          </div>

          <div className="rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
            <SelectField
              label="Load saved scenario"
              value={selectedScenarioId}
              onChange={(e) => handleLoadScenario(e.target.value)}
              options={scenarios.map(s => ({
                value: s.id,
                label: `${s.name} -- £${s.salary.toLocaleString()} + £${s.bonus.toLocaleString()}`,
              }))}
            />
            {scenarios.length > PRESET_SCENARIOS.length && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {scenarios
                  .filter(s => !PRESET_SCENARIOS.find(p => p.id === s.id))
                  .map(s => (
                    <button
                      key={s.id}
                      onClick={() => handleDeleteScenario(s.id)}
                      className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full hover:bg-primary/20 transition-colors"
                    >
                      {s.name} x
                    </button>
                  ))}
              </div>
            )}
          </div>

          {viewMode === "comparison" && (
            <>
              <div className="border-t border-primary/10 pt-4">
                <p className="text-xs uppercase tracking-wider text-blue-700 font-medium mb-3">Scenario B -- compare side-by-side</p>
              </div>
              <div className="rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
                <InputField
                  label="Salary (Scenario B)"
                  prefix="£"
                  value={compareSalary > 0 ? compareSalary.toString() : ""}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9]/g, "");
                    setCompareSalary(validateCurrency(Number(raw) || 0));
                  }}
                />
              </div>
              <div className="rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
                <InputField
                  label="Bonus amount (Scenario B)"
                  prefix="£"
                  value={compareBonus > 0 ? compareBonus.toString() : ""}
                  onChange={(v) => {
                    const raw = v.replace(/[^0-9]/g, "");
                    setCompareBonus(validatePositiveNumber(Number(raw) || 0));
                  }}
                />
              </div>
              <div className="rounded-xl bg-surface border border-primary/15 p-5 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
                <SelectField
                  label="Country (Scenario B)"
                  value={compareCountry}
                  onChange={(e) => setCompareCountry(e.target.value as Country)}
                  options={COUNTRY_OPTIONS}
                />
              </div>
            </>
          )}

          <div className="rounded-xl bg-surface border border-primary/15 p-4 hover:border-primary/25 hover:shadow-lg transition-all duration-300">
            {!showSave ? (
              <button
                onClick={() => setShowSave(true)}
                className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors group"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                Save current as scenario
              </button>
            ) : (
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <input
                    type="text"
                    value={scenarioName}
                    onChange={(e) => setScenarioName(e.target.value)}
                    placeholder="Scenario name..."
                    className="w-full text-sm border border-primary/20 rounded-lg px-3 py-2 bg-surface focus:outline-none focus:border-primary"
                    onKeyDown={(e) => e.key === "Enter" && handleSaveScenario()}
                    autoFocus
                  />
                </div>
                <button
                  onClick={handleSaveScenario}
                  className="px-4 py-2 text-xs bg-primary text-white rounded-lg hover:bg-primary/90 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-sm"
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

          {viewMode === "grosspay" && (
            <div className="bg-gradient-to-r from-blue-50/80 to-blue-50/40 border border-blue-200/60 rounded-xl p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-600 mt-0.5 flex-shrink-0">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 16v-4M12 8h.01" />
                </svg>
                <p className="text-xs text-blue-800 leading-relaxed">
                  <strong>Gross-up explained:</strong> When a bonus is "grossed up", your employer calculates the pre-tax bonus amount needed so that after tax deductions, you receive a specific net amount. This is common for guaranteed bonuses, retention payments, or when employers want to compensate for a net rather than gross amount.
                </p>
              </div>
            </div>
          )}

          <div className="bg-gradient-to-r from-amber-50/80 to-amber-50/40 border border-amber-200/60 rounded-xl p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>BR tax code:</strong> If your bonus is paid under a BR/D0 tax code, it may all be taxed at 20% or 40% respectively -- not your true marginal rate. Use HMRC's tax checker if unsure.
              </p>
            </div>
          </div>

          {viewMode === "comparison" && compareCalc && (
            <div className="bg-gradient-to-r from-blue-50/80 to-blue-50/40 border border-blue-200/60 rounded-xl p-4 hover:shadow-md transition-shadow">
              <p className="text-xs text-blue-800 font-medium mb-2">Comparison</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-blue-600">Scenario A</p>
                  <p className="text-sm font-bold text-blue-900">Net: {formatGBP2(calculations.netBonus)}</p>
                  <p className="text-xs text-blue-700">Keep: {calculations.keepPercentage.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-xs text-blue-600">Scenario B</p>
                  <p className="text-sm font-bold text-blue-900">Net: {formatGBP2(compareCalc.netBonus)}</p>
                  <p className="text-xs text-blue-700">Keep: {compareCalc.keepPercentage.toFixed(1)}%</p>
                </div>
              </div>
              <div className="border-t border-blue-200/50 mt-2 pt-2 flex justify-between">
                <span className="text-xs text-blue-700">Net difference</span>
                <span className="text-sm font-bold text-blue-900">
                  {formatGBP2(Math.abs(calculations.netBonus - compareCalc.netBonus))}
                </span>
              </div>
            </div>
          )}
        </>
      }
      right={
        <>
          {viewMode === "grosspay" && grossUpCalc && (
            <>
              <div className="rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300">
                <ResultCard
                  label="Required Gross Bonus"
                  value={formatGBP2(grossUpCalc.requiredGross)}
                  sublabel={`to receive ${formatGBP2(targetNet)} net`}
                  variant="primary"
                />
              </div>

              <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/30 hover:scale-[1.01] transition-all duration-300">
                <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">Deductions on Grossed-Up Bonus</p>
                </div>
                {[
                  { label: "Income tax", value: `-${formatGBP(Math.round(grossUpCalc.taxOnBonus))}`, color: "text-red-600" },
                  { label: "National Insurance", value: `-${formatGBP2(grossUpCalc.totalNiOnBonus)}`, color: "text-red-600" },
                  { label: "Total deductions", value: formatGBP(Math.round(grossUpCalc.taxOnBonus + grossUpCalc.totalNiOnBonus)), color: "text-red-600", bold: true },
                  { label: "Net bonus", value: formatGBP2(grossUpCalc.netBonus), color: "text-green-700", bold: true },
                ].map(({ label, value, color, bold }) => (
                  <div key={label} className={`flex items-start justify-between gap-3 group hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg transition-colors ${bold ? "border-t border-primary/10 pt-3" : ""}`}>
                    <span className="text-sm text-secondary">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${color || ""}`}>{value}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/30 hover:scale-[1.01] transition-all duration-300">
                <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">Employer Cost</p>
                </div>
                {[
                  { label: "Gross bonus paid", value: formatGBP2(grossUpCalc.requiredGross) },
                  { label: "Employer's NI", value: `+${formatGBP2(grossUpCalc.employerNIOnBonus)}` },
                  { label: "Total employer cost", value: formatGBP2(grossUpCalc.requiredGross + grossUpCalc.employerNIOnBonus), bold: true },
                ].map(({ label, value, bold }) => (
                  <div key={label} className={`flex items-start justify-between gap-3 group hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg transition-colors ${bold ? "border-t border-primary/10 pt-3" : ""}`}>
                    <span className="text-sm text-secondary">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${bold ? "font-bold" : ""}`}>{value}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {viewMode !== "grosspay" && (
            <>
              <div className="rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300">
                <ResultCard
                  label="Net Bonus"
                  value={formatGBP2(calculations.netBonus)}
                  sublabel={`Taxed at ${(calculations.marginalRate * 100).toFixed(0)}% marginal rate`}
                  variant="primary"
                />
              </div>

              <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/30 hover:scale-[1.01] transition-all duration-300">
                <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">Bonus Deductions</p>
                </div>
                {[
                  { label: `Income tax (${(calculations.marginalRate * 100).toFixed(0)}%)`, value: `-${formatGBP(Math.round(calculations.taxOnBonus))}`, color: "text-red-600" },
                  { label: "National Insurance", value: `-${formatGBP2(calculations.totalNiOnBonus)}`, color: "text-red-600" },
                  { label: "Total deductions", value: formatGBP(Math.round(calculations.taxOnBonus + calculations.totalNiOnBonus)), color: "text-red-600", bold: true },
                ].map(({ label, value, color, bold }) => (
                  <div key={label} className={`flex items-start justify-between gap-3 group hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg transition-colors ${bold ? "border-t border-primary/10 pt-3" : ""}`}>
                    <span className="text-sm text-secondary">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${color || ""}`}>{value}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/30 hover:scale-[1.01] transition-all duration-300">
                <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">As a % of Gross</p>
                </div>
                {[
                  { label: "You keep", value: `${calculations.keepPercentage.toFixed(1)}%`, color: "text-green-700" },
                  { label: "HMRC takes", value: `${calculations.taxPercentage.toFixed(1)}%`, color: "text-red-600" },
                ].map(({ label, value, color }) => (
                  <div key={label} className="flex items-start justify-between gap-3 group hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg transition-colors">
                    <span className="text-sm text-secondary">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${color}`}>{value}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/30 hover:scale-[1.01] transition-all duration-300">
                <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-primary font-medium">Employer Cost</p>
                </div>
                {[
                  { label: "Bonus paid", value: formatGBP(bonusAmount) },
                  { label: "Employer's NI on bonus", value: `+${formatGBP2(calculations.employerNIOnBonus)}` },
                  { label: "Total employer cost", value: formatGBP2(bonusAmount + calculations.employerNIOnBonus), bold: true },
                ].map(({ label, value, bold }) => (
                  <div key={label} className={`flex items-start justify-between gap-3 group hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg transition-colors ${bold ? "border-t border-primary/10 pt-3" : ""}`}>
                    <span className="text-sm text-secondary">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${bold ? "font-bold" : ""}`}>{value}</span>
                  </div>
                ))}
              </div>

              {viewMode === "comparison" && compareCalc && (
                <div className="rounded-2xl border border-blue-300/60 bg-gradient-to-br from-blue-50/80 to-blue-50/40 p-5 flex flex-col gap-3 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
                  <div className="flex items-center gap-2 pb-2 border-b border-blue-200/50">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-600">
                      <path d="M18 20V10M12 20V4M6 20v-6" />
                    </svg>
                    <p className="text-xs uppercase tracking-wider text-blue-700 font-medium">Scenario B Results</p>
                  </div>
                  {[
                    { label: "Net bonus", value: formatGBP2(compareCalc.netBonus), color: "text-blue-900" },
                    { label: "You keep", value: `${compareCalc.keepPercentage.toFixed(1)}%`, color: "text-blue-900" },
                    { label: "Employer cost", value: formatGBP2(compareBonus + compareCalc.employerNIOnBonus), color: "text-blue-900" },
                    { label: "Net difference (A - B)", value: formatGBP2(calculations.netBonus - compareCalc.netBonus), color: "text-blue-900", bold: true },
                  ].map(({ label, value, color, bold }) => (
                    <div key={label} className={`flex items-start justify-between gap-3 group hover:bg-blue-100/40 -mx-2 px-2 py-1.5 rounded-lg transition-colors ${bold ? "border-t border-blue-200/50 pt-3" : ""}`}>
                      <span className={`text-sm ${color}`}>{label}</span>
                      <span className={`text-sm font-semibold tabular-nums ${color} ${bold ? "font-bold" : ""}`}>{value}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      }
    />
  );
}
