"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2, getMarginalRate } from "@/lib/uk-tax-engine";
import { NI_BANDS, EMPLOYER_NI_BANDS, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { validateCurrency, validatePositiveNumber, clampNumber } from "@/lib/validation";
import { TaxBreakdownChart, TaxBreakdownData } from "@/components/ui/TaxBreakdownChart";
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
      marginalRate: UK_INCOME_TAX_BANDS.basicRate.rate,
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

  useEffect(() => {
    setScenarios(loadScenarios());
  }, []);

  const calculations = useMemo(() =>
    calcBonusMetrics(grossAnnual, bonusAmount, country),
    [grossAnnual, bonusAmount, country]
  );

  const compareCalc = useMemo(() =>
    viewMode === "comparison"
      ? calcBonusMetrics(compareSalary, compareBonus, compareCountry)
      : null,
    [viewMode, compareSalary, compareBonus, compareCountry]
  );

  const bonusChartData: TaxBreakdownData = {
    incomeTax: calculations.taxOnBonus,
    nationalInsurance: calculations.totalNiOnBonus,
    studentLoan: 0,
    pension: 0,
    netAnnual: calculations.netBonus,
  };

  const grossUpCalc = useMemo(() => {
    if (viewMode !== "grosspay" || targetNet <= 0) return null;
    let low = targetNet;
    let high = targetNet * 3;
    let result = high;

    for (let i = 0; i < 50; i++) {
      const mid = (low + high) / 2;
      const { netBonus } = calcBonusMetrics(grossAnnual, mid, country);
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
  }, [viewMode, targetNet, grossAnnual, country]);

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
    <>
      <CalculatorActions calculatorName="UK Bonus Calculator" resultsSummary={resultsSummary} />
    <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
          <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="M7 15h4M13 15h2M17 15h1M7 11h4M13 11h2M17 11h1" />
              </svg>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Income</p>
              <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Bonus Calculator</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate your net bonus after tax and National Insurance</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-5 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
            <InputField
              label="Your annual salary"
              prefix="£"
              value={grossAnnual.toString()}
              onChange={handleGrossAnnualChange}
            />
          </div>

          {viewMode === "grosspay" ? (
            <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-5 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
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
            <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-5 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
              <InputField
                label={viewMode === "comparison" ? "Bonus amount (Scenario A)" : "Bonus amount"}
                prefix="£"
                value={bonusAmount.toString()}
                onChange={handleBonusAmountChange}
              />
            </div>
          )}

          <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-5 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
            <SelectField
              label="Country"
              value={country}
              onChange={(e) => setCountry(e.target.value as Country)}
              options={COUNTRY_OPTIONS}
            />
          </div>

          <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-5 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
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
                    <button type="button"
                      key={s.id}
                      onClick={() => handleDeleteScenario(s.id)}
                      className="inline-flex items-center gap-1 text-xs bg-[var(--color-primary)]/10 text-[var(--color-text-primary)] px-2 py-0.5 rounded-full hover:bg-[var(--color-primary)]/20 transition-colors"
                    >
                      {s.name} x
                    </button>
                  ))}
              </div>
            )}
          </div>

          {viewMode === "comparison" && (
            <>
              <div className="border-t border-[var(--color-primary)]/10 pt-4">
                <p className="text-xs uppercase tracking-wider text-[var(--color-info)] font-medium mb-3">Scenario B -- compare side-by-side</p>
              </div>
              <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-5 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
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
              <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-5 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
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
              <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-5 hover:border-[var(--color-primary)]/25 hover:shadow-lg hover:shadow-[var(--color-primary)]/5 transition-all duration-300">
                <SelectField
                  label="Country (Scenario B)"
                  value={compareCountry}
                  onChange={(e) => setCompareCountry(e.target.value as Country)}
                  options={COUNTRY_OPTIONS}
                />
              </div>
            </>
          )}

          <div className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-primary)]/15 p-4 hover:border-[var(--color-primary)]/25 hover:shadow-lg transition-all duration-300">
            {!showSave ? (
              <button type="button"
                onClick={() => setShowSave(true)}
                className="flex items-center gap-2 text-sm text-[var(--color-text-primary)] hover:text-[var(--color-text-primary)]/80 transition-colors group"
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
                    className="w-full text-sm border border-[var(--color-primary)]/20 rounded-lg px-3 py-2 bg-[var(--color-surface)] focus:outline-none focus:border-[var(--color-primary)]"
                    onKeyDown={(e) => e.key === "Enter" && handleSaveScenario()}
                    autoFocus
                  />
                </div>
                <button type="button"
                  onClick={handleSaveScenario}
                  className="px-4 py-2 text-xs bg-[var(--color-primary)] text-white rounded-lg hover:bg-[var(--color-primary)]/90 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-sm"
                >
                  Save
                </button>
                <button type="button"
                  onClick={() => { setShowSave(false); setScenarioName(""); }}
                  className="px-3 py-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {viewMode === "grosspay" && (
            <div className="bg-gradient-to-r from-[var(--color-info)]/10 to-[var(--color-info)]/5 border border-[var(--color-info)]/20 rounded-xl p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-info)] mt-0.5 flex-shrink-0">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 16v-4M12 8h.01" />
                </svg>
                <p className="text-xs text-[var(--color-info)] leading-relaxed">
                  <strong>Gross-up explained:</strong> When a bonus is "grossed up", your employer calculates the pre-tax bonus amount needed so that after tax deductions, you receive a specific net amount. This is common for guaranteed bonuses, retention payments, or when employers want to compensate for a net rather than gross amount.
                </p>
              </div>
            </div>
          )}

          <div className="bg-gradient-to-r from-[var(--color-warning)]/10 to-[var(--color-warning)]/5 border border-[var(--color-warning)]/30 rounded-xl p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)] mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                <strong>BR tax code:</strong> If your bonus is paid under a BR/D0 tax code, it may all be taxed at 20% or 40% respectively -- not your true marginal rate. Use HMRC's tax checker if unsure.
              </p>
            </div>
          </div>

          {viewMode === "comparison" && compareCalc && (
            <div className="bg-gradient-to-r from-[var(--color-info)]/10 to-[var(--color-info)]/5 border border-[var(--color-info)]/20 rounded-xl p-4 hover:shadow-md transition-shadow">
              <p className="text-xs text-[var(--color-info)] font-medium mb-2">Comparison</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-[var(--color-info)]">Scenario A</p>
                  <p className="text-sm font-bold text-[var(--color-info)]">Net: {formatGBP2(calculations.netBonus)}</p>
                  <p className="text-xs text-[var(--color-info)]">Keep: {calculations.keepPercentage.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-info)]">Scenario B</p>
                  <p className="text-sm font-bold text-[var(--color-info)]">Net: {formatGBP2(compareCalc.netBonus)}</p>
                  <p className="text-xs text-[var(--color-info)]">Keep: {compareCalc.keepPercentage.toFixed(1)}%</p>
                </div>
              </div>
              <div className="border-t border-[var(--color-info)]/20 mt-2 pt-2 flex justify-between">
                <span className="text-xs text-[var(--color-info)]">Net difference</span>
                <span className="text-sm font-bold text-[var(--color-info)]">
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
              <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
                <ResultCard
                  label="Required Gross Bonus"
                  value={formatGBP2(grossUpCalc.requiredGross)}
                  sublabel={`to receive ${formatGBP2(targetNet)} net`}
                  variant="primary"
                />
              </div>

              <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-300">
                <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Deductions on Grossed-Up Bonus</p>
                </div>
                {[
                  { label: "Income tax", value: `-${formatGBP(Math.round(grossUpCalc.taxOnBonus))}`, color: "text-[var(--color-error)]" },
                  { label: "National Insurance", value: `-${formatGBP2(grossUpCalc.totalNiOnBonus)}`, color: "text-[var(--color-error)]" },
                  { label: "Total deductions", value: formatGBP(Math.round(grossUpCalc.taxOnBonus + grossUpCalc.totalNiOnBonus)), color: "text-[var(--color-error)]", bold: true },
                  { label: "Net bonus", value: formatGBP2(grossUpCalc.netBonus), color: "text-[var(--color-success)]", bold: true },
                ].map(({ label, value, color, bold }) => (
                  <div key={label} className={`flex items-start justify-between gap-3 group hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded-lg transition-colors ${bold ? "border-t border-[var(--color-primary)]/10 pt-3" : ""}`}>
                    <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${color || ""}`}>{value}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-300">
                <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                    <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Employer Cost</p>
                </div>
                {[
                  { label: "Gross bonus paid", value: formatGBP2(grossUpCalc.requiredGross) },
                  { label: "Employer's NI", value: `+${formatGBP2(grossUpCalc.employerNIOnBonus)}` },
                  { label: "Total employer cost", value: formatGBP2(grossUpCalc.requiredGross + grossUpCalc.employerNIOnBonus), bold: true },
                ].map(({ label, value, bold }) => (
                  <div key={label} className={`flex items-start justify-between gap-3 group hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded-lg transition-colors ${bold ? "border-t border-[var(--color-primary)]/10 pt-3" : ""}`}>
                    <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${bold ? "font-bold" : ""}`}>{value}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {viewMode !== "grosspay" && (
            <>
              <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
                <ResultCard
                  label="Net Bonus"
                  value={formatGBP2(calculations.netBonus)}
                  sublabel={`Taxed at ${(calculations.marginalRate * 100).toFixed(0)}% marginal rate`}
                  variant="primary"
                />
              </div>

              {bonusAmount > 0 && calculations.netBonus > 0 && (
                <TaxBreakdownChart data={bonusChartData} grossAnnual={bonusAmount} />
              )}

              <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-300">
                <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Bonus Deductions</p>
                </div>
                {[
                  { label: `Income tax (${(calculations.marginalRate * 100).toFixed(0)}%)`, value: `-${formatGBP(Math.round(calculations.taxOnBonus))}`, color: "text-[var(--color-error)]" },
                  { label: "National Insurance", value: `-${formatGBP2(calculations.totalNiOnBonus)}`, color: "text-[var(--color-error)]" },
                  { label: "Total deductions", value: formatGBP(Math.round(calculations.taxOnBonus + calculations.totalNiOnBonus)), color: "text-[var(--color-error)]", bold: true },
                ].map(({ label, value, color, bold }) => (
                  <div key={label} className={`flex items-start justify-between gap-3 group hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded-lg transition-colors ${bold ? "border-t border-[var(--color-primary)]/10 pt-3" : ""}`}>
                    <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${color || ""}`}>{value}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-300">
                <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">As a % of Gross</p>
                </div>
                {[
                  { label: "You keep", value: `${calculations.keepPercentage.toFixed(1)}%`, color: "text-[var(--color-success)]" },
                  { label: "HMRC takes", value: `${calculations.taxPercentage.toFixed(1)}%`, color: "text-[var(--color-error)]" },
                ].map(({ label, value, color }) => (
                  <div key={label} className="flex items-start justify-between gap-3 group hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded-lg transition-colors">
                    <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${color}`}>{value}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/30 hover:scale-[1.01] transition-all duration-300">
                <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                    <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
                  </svg>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Employer Cost</p>
                </div>
                {[
                  { label: "Bonus paid", value: formatGBP(bonusAmount) },
                  { label: "Employer's NI on bonus", value: `+${formatGBP2(calculations.employerNIOnBonus)}` },
                  { label: "Total employer cost", value: formatGBP2(bonusAmount + calculations.employerNIOnBonus), bold: true },
                ].map(({ label, value, bold }) => (
                  <div key={label} className={`flex items-start justify-between gap-3 group hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1.5 rounded-lg transition-colors ${bold ? "border-t border-[var(--color-primary)]/10 pt-3" : ""}`}>
                    <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${bold ? "font-bold" : ""}`}>{value}</span>
                  </div>
                ))}
              </div>

              {viewMode === "comparison" && compareCalc && (
                <div className="rounded-2xl border border-[var(--color-info)]/30 bg-gradient-to-br from-[var(--color-info)]/10 to-[var(--color-info)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
                  <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-info)]/50">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-info)]">
                      <path d="M18 20V10M12 20V4M6 20v-6" />
                    </svg>
                    <p className="text-xs uppercase tracking-wider text-[var(--color-info)] font-medium">Scenario B Results</p>
                  </div>
                  {[
                    { label: "Net bonus", value: formatGBP2(compareCalc.netBonus), color: "text-[var(--color-info)]" },
                    { label: "You keep", value: `${compareCalc.keepPercentage.toFixed(1)}%`, color: "text-[var(--color-info)]" },
                    { label: "Employer cost", value: formatGBP2(compareBonus + compareCalc.employerNIOnBonus), color: "text-[var(--color-info)]" },
                    { label: "Net difference (A - B)", value: formatGBP2(calculations.netBonus - compareCalc.netBonus), color: "text-[var(--color-info)]", bold: true },
                  ].map(({ label, value, color, bold }) => (
                    <div key={label} className={`flex items-start justify-between gap-3 group hover:bg-[var(--color-info)]/10 -mx-2 px-2 py-1.5 rounded-lg transition-colors ${bold ? "border-t border-[var(--color-info)]/20 pt-3" : ""}`}>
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
    </>
  );
}
