"use client";

import { useState, useEffect } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { Button } from "@/components/ui/Button";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { copyToClipboard } from "@/lib/sharing";
import { CalculatorActions } from "@/components/CalculatorActions";

interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
}

interface WhatIfScenario {
  id: string;
  name: string;
  rent: number;
  bills: number;
  food: number;
  transport: number;
  subscriptions: number;
  discretionary: number;
  savings: number;
}

function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

function validateBudgetInput(value: number, max: number = 1_000_000): number {
  if (!Number.isFinite(value) || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(value, max));
}

export function UkBudgetCalculator() {
  const [netMonthly, setNetMonthly] = useState(2500);
  const [rent, setRent] = useState(900);
  const [bills, setBills] = useState(300);
  const [food, setFood] = useState(250);
  const [transport, setTransport] = useState(100);
  const [subscriptions, setSubscriptions] = useState(80);
  const [discretionary, setDiscretionary] = useState(300);
  const [savings, setSavings] = useState(300);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [newGoalName, setNewGoalName] = useState("");
  const [newGoalTarget, setNewGoalTarget] = useState(1000);
  const [newGoalCurrent, setNewGoalCurrent] = useState(0);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [whatIfMode, setWhatIfMode] = useState(false);
  const [whatIfScenarios, setWhatIfScenarios] = useState<WhatIfScenario[]>([]);
  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [showActual, setShowActual] = useState(false);
  const [actualRent, setActualRent] = useState(0);
  const [actualBills, setActualBills] = useState(0);
  const [actualFood, setActualFood] = useState(0);
  const [actualTransport, setActualTransport] = useState(0);
  const [actualSubscriptions, setActualSubscriptions] = useState(0);
  const [actualDiscretionary, setActualDiscretionary] = useState(0);
  const [actualSavings, setActualSavings] = useState(0);

  // Populate preset goals and what-if scenarios on mount (client-only to avoid hydration mismatch)
  useEffect(() => {
    setGoals([
      { id: "goal-emergency-fund", name: "Emergency Fund", targetAmount: 3000, currentAmount: 1200 },
      { id: "goal-holiday-fund", name: "Holiday Fund", targetAmount: 1500, currentAmount: 400 },
    ]);
    setWhatIfScenarios([
      { id: "whatif-current-plan", name: "Current Plan", rent, bills, food, transport, subscriptions, discretionary, savings },
      { id: "whatif-cut-discretionary", name: "Cut Discretionary 20%", rent, bills, food, transport, subscriptions, discretionary: discretionary * 0.8, savings: savings + discretionary * 0.2 },
    ]);
  }, []);

  function sanitizeGoalName(name: string): string {
    return name
      .replace(/<[^>]*>/g, "")
      .replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] || c));
  }

  function addGoal() {
    const sanitizedName = sanitizeGoalName(newGoalName.trim());
    if (sanitizedName && newGoalTarget > 0) {
      setGoals([...goals, {
        id: generateId(),
        name: sanitizedName,
        targetAmount: newGoalTarget,
        currentAmount: newGoalCurrent,
      }]);
      setNewGoalName("");
      setNewGoalTarget(1000);
      setNewGoalCurrent(0);
      setShowGoalForm(false);
    }
  }

  function removeGoal(id: string) {
    setGoals(goals.filter(g => g.id !== id));
  }

  function updateGoalProgress(id: string, currentAmount: number) {
    setGoals(goals.map(g => g.id === id ? { ...g, currentAmount } : g));
  }

  function updateScenarioAmount(scenarioIndex: number, field: keyof WhatIfScenario, value: number) {
    const validated = validateBudgetInput(value);
    setWhatIfScenarios(scenarios => scenarios.map((s, i) =>
      i === scenarioIndex ? { ...s, [field]: validated } : s
    ));
  }

  function addScenario() {
    const newScenario: WhatIfScenario = {
      id: generateId(),
      name: `Scenario ${whatIfScenarios.length + 1}`,
      rent, bills, food, transport, subscriptions, discretionary, savings,
    };
    setWhatIfScenarios([...whatIfScenarios, newScenario]);
    setSelectedScenarioIndex(whatIfScenarios.length);
  }

  function removeScenario(id: string) {
    if (whatIfScenarios.length <= 1) return;
    const newScenarios = whatIfScenarios.filter(s => s.id !== id);
    setWhatIfScenarios(newScenarios);
    setSelectedScenarioIndex(Math.min(selectedScenarioIndex, newScenarios.length - 1));
  }

  async function handleCopyResults() {
    const budgetData = `
UK Budget Calculator Results
============================
Monthly Net Income: ${formatGBP(netMonthly)}

BUDGET BREAKDOWN:
Needs: ${formatGBP(needs)} (${needsPercent.toFixed(1)}%)
Wants: ${formatGBP(wants)} (${wantsPercent.toFixed(1)}%)
Savings: ${formatGBP(savings)} (${savingsPercent.toFixed(1)}%)

${overBudget > 0 ? `Over Budget: ${formatGBP(overBudget)}` : `Monthly Surplus: ${formatGBP(netMonthly - total)}`}

SAVINGS GOALS:
${goals.map(g => `• ${g.name}: ${formatGBP(g.currentAmount)} / ${formatGBP(g.targetAmount)} (${Math.min(100, (g.currentAmount / g.targetAmount) * 100).toFixed(0)}%)`).join('\n')}

— via GrindStack
    `.trim();
    await copyToClipboard(budgetData);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const needs = rent + bills + food + transport;
  const wants = subscriptions + discretionary;
  const total = needs + wants + savings;
  const safeNet = netMonthly || 1;
  const savingsPercent = (savings / safeNet) * 100;
  const needsPercent = (needs / safeNet) * 100;
  const wantsPercent = (wants / safeNet) * 100;
  const overBudget = Math.max(0, total - netMonthly);

  const BREAKDOWN_ITEMS = [
    { label: "Needs", amount: needs, percent: needsPercent, target: 50, color: "var(--color-primary)" },
    { label: "Wants", amount: wants, percent: wantsPercent, target: 30, color: "var(--color-budget-wants)" },
    { label: "Savings", amount: savings, percent: savingsPercent, target: 20, color: "var(--color-safe)" },
  ];

  const FOCUS_ITEMS: string[] = [];
  if (savingsPercent < 20) FOCUS_ITEMS.push("⚠ Savings below 20% — review discretionary spending first.");
  if (needsPercent > 55) FOCUS_ITEMS.push("⚠ Needs above 55% — consider whether rent is affordable or if a move is needed.");
  if (savingsPercent >= 20 && needsPercent <= 55) FOCUS_ITEMS.push("✓ Your budget is well-balanced.");

  const resultsSummary = `Income: ${formatGBP(netMonthly)}/mo | Needs: ${formatGBP(needs)} | Wants: ${formatGBP(wants)} | Savings: ${formatGBP(savings)}`;

  return (
    <>
      <CalculatorActions calculatorName="UK Budget Calculator" resultsSummary={resultsSummary} />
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
                  <path d="M21 12V7H5a2 2 0 010-4h14v4" />
                  <path d="M3 5v14a2 2 0 002 2h16v-5" />
                  <path d="M18 12a2 2 0 100 4 2 2 0 000-4z" />
                </svg>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Personal Finance</p>
                <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Budget Calculator</h2>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Plan your monthly budget with the 50/30/20 rule</p>
              </div>
            </div>
          </div>
        }
        left={
          <>
            <InputField
              label="Monthly net income"
              prefix="£"
              value={netMonthly.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setNetMonthly(Number(raw) || 0);
              }}
            />

            <div className="p-4 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/40 transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">Needs (50% target)</p>
              </div>
              <SliderInput label="Rent / mortgage" value={rent} onChange={setRent} min={0} max={netMonthly} step={25} formatValue={(v) => `£${v}`} />
              <SliderInput label="Bills (utilities, insurance, phone)" value={bills} onChange={setBills} min={0} max={netMonthly} step={10} formatValue={(v) => `£${v}`} />
              <SliderInput label="Food & groceries" value={food} onChange={setFood} min={0} max={netMonthly} step={10} formatValue={(v) => `£${v}`} />
              <SliderInput label="Transport" value={transport} onChange={setTransport} min={0} max={netMonthly} step={10} formatValue={(v) => `£${v}`} />
            </div>

            <div className="p-4 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/40 transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                  <line x1="9" y1="9" x2="9.01" y2="9" />
                  <line x1="15" y1="9" x2="15.01" y2="9" />
                </svg>
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">Wants (30% target)</p>
              </div>
              <SliderInput label="Subscriptions (Netflix, gym, etc.)" value={subscriptions} onChange={setSubscriptions} min={0} max={netMonthly} step={5} formatValue={(v) => `£${v}`} />
              <SliderInput label="Discretionary (dining, shopping, entertainment)" value={discretionary} onChange={setDiscretionary} min={0} max={netMonthly} step={10} formatValue={(v) => `£${v}`} />
            </div>

            <SliderInput
              label="Savings / debt repayment"
              value={savings}
              onChange={setSavings}
              min={0}
              max={netMonthly}
              step={25}
              formatValue={(v) => `£${v}`}
            />
          </>
        }
        right={
          <>
            {overBudget > 0 ? (
              <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
                <ResultCard
                  label="Over Budget By"
                  value={formatGBP(Math.round(overBudget))}
                  sublabel="You're spending more than you earn"
                  variant="primary"
                />
              </div>
            ) : (
              <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
                <ResultCard
                  label="Monthly Surplus"
                  value={formatGBP(Math.round(netMonthly - total))}
                  sublabel="You're on track"
                  variant="primary"
                />
              </div>
            )}

            <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/40 transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">50/30/20 Breakdown</p>
              </div>
              {BREAKDOWN_ITEMS.map(({ label, amount, percent, target, color }) => {
                const onTrack = Math.abs(percent - target) <= 10;
                return (
                  <div key={label}>
                    <div className="flex items-center justify-between gap-3 mb-1 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                      <span className="text-sm text-[var(--color-text-secondary)]">{label} ({target}%)</span>
                      <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{formatGBP2(amount)} ({percent.toFixed(0)}%)</span>
                    </div>
                    <div className="w-full bg-[var(--color-primary)]/10 rounded-full h-2 mb-2">
                      <div className="h-2 rounded-full transition-all" style={{ width: `${Math.min(100, percent)}%`, backgroundColor: color }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:border-[var(--color-primary)]/40 transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">What to Focus On</p>
              </div>
              {FOCUS_ITEMS.map((msg) => (
                <p key={msg} className="text-xs text-[var(--color-warning)]">{msg}</p>
              ))}
            </div>

            <Button
              onClick={handleCopyResults}
              variant={copied ? "accent" : "secondary"}
              size="sm"
              className="w-full"
            >
              {copied ? (
                <>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <rect x="4" y="4" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.25" />
                    <path d="M4 4V2.5A1.5 1.5 0 012.5 1H10.5A1.5 1.5 0 0112 2.5V10.5A1.5 1.5 0 0110.5 12H9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
                  </svg>
                  Copy Results
                </>
              )}
            </Button>
          </>
        }
      />

      {/* Goal Tracker Section */}
      <div className="border-t border-[var(--color-primary)]/10 pt-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[var(--color-success)]/10 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-success)]">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
              </svg>
            </div>
            <div>
              <h3 className="font-serif text-lg text-[var(--color-text-primary)]">Savings Goal Tracker</h3>
              <p className="text-xs text-[var(--color-text-secondary)]">Set and track progress toward your financial goals</p>
            </div>
          </div>
          <Button onClick={() => setShowGoalForm(!showGoalForm)} variant="ghost" size="sm">
            {showGoalForm ? "Cancel" : "+ Add Goal"}
          </Button>
        </div>

        {showGoalForm && (
          <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-4 mb-4 flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <InputField
                label="Goal name"
                value={newGoalName}
                onChange={(v) => setNewGoalName(v)}
                placeholder="e.g., New Laptop"
              />
              <InputField
                label="Target amount"
                prefix="£"
                value={newGoalTarget > 0 ? newGoalTarget.toString() : ""}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  setNewGoalTarget(Number(raw) || 0);
                }}
              />
              <InputField
                label="Current savings"
                prefix="£"
                value={newGoalCurrent > 0 ? newGoalCurrent.toString() : ""}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  setNewGoalCurrent(Number(raw) || 0);
                }}
              />
            </div>
            <Button onClick={addGoal} variant="primary" size="sm" className="self-start">
              Add Goal
            </Button>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {goals.map((goal) => {
            const progress = goal.targetAmount > 0 ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const isComplete = progress >= 100;
            return (
              <div key={goal.id} className={`rounded-card border p-4 ${isComplete ? 'border-[var(--color-success)]/30 bg-[var(--color-success)]/10' : 'border-[var(--color-primary)]/20 bg-[var(--color-surface)]'}`}>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <h4 className={`text-sm font-semibold ${isComplete ? 'text-[var(--color-success)]' : 'text-[var(--color-text-primary)]'}`}>{goal.name}</h4>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {isComplete ? 'Goal reached!' : `${formatGBP(remaining)} to go`}
                    </p>
                  </div>
                  <button type="button"
                    onClick={() => removeGoal(goal.id)}
                    className="text-[var(--color-text-secondary)] hover:text-[var(--color-error)] transition-colors p-1"
                    aria-label="Remove goal"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className={isComplete ? 'text-[var(--color-success)]' : 'text-[var(--color-text-secondary)]'}>{formatGBP(goal.currentAmount)}</span>
                      <span className={isComplete ? 'text-[var(--color-success)]' : 'text-[var(--color-text-secondary)]'}>{formatGBP(goal.targetAmount)}</span>
                    </div>
                    <div className="w-full bg-[var(--color-primary)]/10 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${isComplete ? 'bg-[var(--color-success)]' : 'bg-primary'}`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                  <span className={`text-xs font-semibold w-12 text-right ${isComplete ? 'text-[var(--color-success)]' : 'text-[var(--color-text-primary)]'}`}>
                    {progress.toFixed(0)}%
                  </span>
                </div>
                {!isComplete && (
                  <div className="mt-2">
                    <p className="text-xs text-[var(--color-text-secondary)] mb-1">Update progress:</p>
                    <input
                      type="range"
                      aria-label="Update progress"
                      min={0}
                      max={goal.targetAmount}
                      value={goal.currentAmount}
                      onChange={(e) => updateGoalProgress(goal.id, Number(e.target.value))}
                      className="w-full h-1.5 bg-[var(--color-primary)]/10 rounded-full appearance-none cursor-pointer accent-[var(--color-primary)]"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* What-If Analysis Mode */}
      <div className="border-t border-[var(--color-primary)]/10 pt-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[var(--color-warning)]/10 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)]">
                <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <div>
              <h3 className="font-serif text-lg text-[var(--color-text-primary)]">What-If Analysis</h3>
              <p className="text-xs text-[var(--color-text-secondary)]">Compare different budget scenarios side by side</p>
            </div>
          </div>
          <Button
            onClick={() => setWhatIfMode(!whatIfMode)}
            variant={whatIfMode ? "primary" : "secondary"}
            size="sm"
          >
            {whatIfMode ? "Exit What-If" : "Enter What-If"}
          </Button>
        </div>

        {whatIfMode && (
          <>
            <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-2">
              {whatIfScenarios.map((scenario, index) => (
                <div
                  key={scenario.id}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm cursor-pointer transition-colors ${
                    selectedScenarioIndex === index
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'bg-[var(--color-surface)] border border-[var(--color-primary)]/20 text-[var(--color-text-primary)] hover:bg-[var(--color-primary)]/5'
                  }`}
                  onClick={() => setSelectedScenarioIndex(index)}
                >
                  <span>{scenario.name}</span>
                  {whatIfScenarios.length > 1 && (
                    <button type="button"
                      onClick={(e) => { e.stopPropagation(); removeScenario(scenario.id); }}
                      className="hover:text-[var(--color-error)] transition-colors"
                      aria-label="Remove scenario"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
              <button type="button"
                onClick={addScenario}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm border border-dashed border-[var(--color-primary)]/30 text-[var(--color-text-primary)] hover:bg-[var(--color-primary)]/5 transition-colors"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add Scenario
              </button>
            </div>

            {whatIfScenarios[selectedScenarioIndex] && (() => {
              const scenario = whatIfScenarios[selectedScenarioIndex];
              const scenarioNeeds = scenario.rent + scenario.bills + scenario.food + scenario.transport;
              const scenarioWants = scenario.subscriptions + scenario.discretionary;
              const scenarioSavings = scenario.savings;
              const scenarioTotal = scenarioNeeds + scenarioWants + scenarioSavings;
              const scenarioSavingsPercent = (scenarioSavings / safeNet) * 100;
              const scenarioNeedsPercent = (scenarioNeeds / safeNet) * 100;
              const scenarioWantsPercent = (scenarioWants / safeNet) * 100;
              return (
                <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-semibold text-[var(--color-text-primary)]">Editing: {scenario.name}</h4>
                    <div className="text-xs text-[var(--color-text-secondary)]">
                      Surplus: {scenarioTotal <= netMonthly ? (
                        <span className="text-[var(--color-success)] font-semibold">{formatGBP(netMonthly - scenarioTotal)}</span>
                      ) : (
                        <span className="text-[var(--color-error)] font-semibold">{formatGBP(scenarioTotal - netMonthly)} deficit</span>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[
                      { field: 'rent' as const, label: 'Rent', value: scenario.rent },
                      { field: 'bills' as const, label: 'Bills', value: scenario.bills },
                      { field: 'food' as const, label: 'Food', value: scenario.food },
                      { field: 'transport' as const, label: 'Transport', value: scenario.transport },
                      { field: 'subscriptions' as const, label: 'Subscriptions', value: scenario.subscriptions },
                      { field: 'discretionary' as const, label: 'Discretionary', value: scenario.discretionary },
                    ].map(({ field, label, value }) => (
                      <div key={field}>
                        <label className="text-xs text-[var(--color-text-secondary)] block mb-1">{label}</label>
                        <input
                          type="number"
                          value={value}
                          onChange={(e) => updateScenarioAmount(selectedScenarioIndex, field, Number(e.target.value) || 0)}
                          className="w-full px-3 py-2 text-sm border border-[var(--color-primary)]/20 rounded-lg focus:outline-none focus:border-[var(--color-primary)]"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 pt-4 border-t border-[var(--color-primary)]/10">
                    <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">Scenario Breakdown</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                      <div className="bg-[var(--color-primary)]/5 rounded-lg p-2">
                        <p className="text-xs text-[var(--color-text-secondary)]">Needs</p>
                        <p className="text-sm font-semibold text-[var(--color-text-primary)]">{scenarioNeedsPercent.toFixed(0)}%</p>
                      </div>
                      <div className="bg-[var(--color-warning)]/10 rounded-lg p-2">
                        <p className="text-xs text-[var(--color-text-secondary)]">Wants</p>
                        <p className="text-sm font-semibold text-[var(--color-warning)]">{scenarioWantsPercent.toFixed(0)}%</p>
                      </div>
                      <div className="bg-[var(--color-success)]/10 rounded-lg p-2">
                        <p className="text-xs text-[var(--color-text-secondary)]">Savings</p>
                        <p className="text-sm font-semibold text-[var(--color-success)]">{scenarioSavingsPercent.toFixed(0)}%</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-primary)]/20">
                    <th className="text-left py-2 pr-4 font-medium text-[var(--color-text-secondary)]">Metric</th>
                    {whatIfScenarios.map((scenario) => (
                      <th key={scenario.id} className="text-right py-2 px-3 font-medium text-[var(--color-text-primary)]">{scenario.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: "Needs", key: "needs", color: "text-[var(--color-text-primary)]" },
                    { label: "Wants", key: "wants", color: "text-[var(--color-warning)]" },
                    { label: "Savings", key: "savings", color: "text-[var(--color-success)]" },
                    { label: "Surplus/Deficit", key: "surplus", color: "text-[var(--color-text-primary)]" },
                  ].map(({ label, key, color }) => (
                    <tr key={key} className="border-b border-[var(--color-primary)]/10">
                      <td className="py-2.5 pr-4 text-[var(--color-text-secondary)]">{label}</td>
                      {whatIfScenarios.map((scenario) => {
                        const sNeeds = scenario.rent + scenario.bills + scenario.food + scenario.transport;
                        const sWants = scenario.subscriptions + scenario.discretionary;
                        const sSavings = scenario.savings;
                        const sTotal = sNeeds + sWants + sSavings;
                        const surplus = netMonthly - sTotal;
                        const values: Record<string, number> = { needs: sNeeds, wants: sWants, savings: sSavings, surplus };
                        return (
                          <td key={scenario.id} className={`py-2.5 px-3 text-right font-semibold tabular-nums ${color}`}>
                            {key === 'surplus' ? (surplus >= 0 ? `+${formatGBP(surplus)}` : `-${formatGBP(Math.abs(surplus))}`) : formatGBP(values[key])}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Actual vs Budget Tracking */}
      <div className="border-t border-[var(--color-primary)]/10 pt-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[var(--color-info)]/20 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-info)]">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
              </svg>
            </div>
            <div>
              <h3 className="font-serif text-lg text-[var(--color-text-primary)]">Budget vs Actual</h3>
              <p className="text-xs text-[var(--color-text-secondary)]">Track how your actual spending compares to your budget</p>
            </div>
          </div>
          <Button
            onClick={() => setShowActual(!showActual)}
            variant={showActual ? "primary" : "secondary"}
            size="sm"
          >
            {showActual ? "Hide Actual" : "Track Actual"}
          </Button>
        </div>

        {showActual && (
          <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-5 flex flex-col gap-5">
            <p className="text-sm text-[var(--color-text-secondary)]">Enter your actual spending to see how you performed against your budget plan.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { label: "Actual Rent / Mortgage", actual: actualRent, budget: rent, setter: setActualRent },
                { label: "Actual Bills", actual: actualBills, budget: bills, setter: setActualBills },
                { label: "Actual Food & Groceries", actual: actualFood, budget: food, setter: setActualFood },
                { label: "Actual Transport", actual: actualTransport, budget: transport, setter: setActualTransport },
                { label: "Actual Subscriptions", actual: actualSubscriptions, budget: subscriptions, setter: setActualSubscriptions },
                { label: "Actual Discretionary", actual: actualDiscretionary, budget: discretionary, setter: setActualDiscretionary },
              ].map(({ label, actual, budget, setter }) => (
                <div key={label} className="flex flex-col gap-1.5">
                  <label className="text-xs text-[var(--color-text-secondary)]">{label}</label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-[var(--color-text-secondary)]">£</span>
                    <input
                      type="number"
                      value={actual || ""}
                      onChange={(e) => setter(Number(e.target.value) || 0)}
                      className="flex-1 px-3 py-2 text-sm border border-[var(--color-primary)]/20 rounded-lg focus:outline-none focus:border-[var(--color-primary)]"
                      placeholder="0"
                    />
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${actual <= budget ? 'bg-[var(--color-success)]/10 text-[var(--color-success)]' : 'bg-[var(--color-error)]/10 text-[var(--color-error)]'}`}>
                      {actual <= budget ? '✓' : '↑'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)]">Budget: {formatGBP(budget)}</p>
                </div>
              ))}

              <div className="flex flex-col gap-1.5 max-w-xs">
                <label className="text-xs text-[var(--color-text-secondary)]">Actual Savings</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-[var(--color-text-secondary)]">£</span>
                  <input
                    type="number"
                    value={actualSavings || ""}
                    onChange={(e) => setActualSavings(Number(e.target.value) || 0)}
                    className="flex-1 px-3 py-2 text-sm border border-[var(--color-primary)]/20 rounded-lg focus:outline-none focus:border-[var(--color-primary)]"
                    placeholder="0"
                  />
                  <span className={`text-xs font-medium px-2 py-0.5 rounded ${actualSavings >= savings ? 'bg-[var(--color-success)]/10 text-[var(--color-success)]' : 'bg-[var(--color-error)]/10 text-[var(--color-error)]'}`}>
                    {actualSavings >= savings ? '✓' : '↓'}
                  </span>
                </div>
                <p className="text-xs text-[var(--color-text-secondary)]">Budget: {formatGBP(savings)}</p>
              </div>
            </div>

            {actualRent > 0 || actualBills > 0 || actualFood > 0 || actualTransport > 0 || actualSubscriptions > 0 || actualDiscretionary > 0 || actualSavings > 0 ? (() => {
              const actualNeeds = actualRent + actualBills + actualFood + actualTransport;
              const actualWants = actualSubscriptions + actualDiscretionary;
              const actualTotal = actualNeeds + actualWants + actualSavings;
              const varianceNeeds = actualNeeds - needs;
              const varianceWants = actualWants - wants;
              const varianceSavings = actualSavings - savings;
              const varianceTotal = actualTotal - total;

              return (
                <div className="border-t border-[var(--color-primary)]/10 pt-4">
                  <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">Variance Analysis</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      { label: "Needs Variance", value: varianceNeeds, actual: actualNeeds },
                      { label: "Wants Variance", value: varianceWants, actual: actualWants },
                      { label: "Savings Variance", value: varianceSavings, actual: actualSavings },
                      { label: "Total Variance", value: varianceTotal, actual: actualTotal },
                    ].map(({ label, value, actual }) => (
                      <div key={label} className={`rounded-lg p-3 text-center ${label === "Total Variance" ? (value <= 0 ? 'bg-[var(--color-success)]/10' : 'bg-[var(--color-error)]/10') : 'bg-[var(--color-primary)]/5'}`}>
                        <p className="text-xs text-[var(--color-text-secondary)] mb-1">{label}</p>
                        <p className={`text-sm font-semibold ${(label === "Savings Variance" ? value >= 0 : value <= 0) ? 'text-[var(--color-success)]' : 'text-[var(--color-error)]'}`}>
                          {value >= 0 ? '+' : ''}{formatGBP(value)}
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)]">Actual: {formatGBP(actual)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })() : null}
          </div>
        )}
      </div>
    </>
  );
}
