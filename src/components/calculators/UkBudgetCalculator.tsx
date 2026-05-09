"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { Button } from "@/components/ui/Button";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { copyToClipboard } from "@/lib/sharing";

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

// Validate and clamp numeric input to prevent NaN/Infinity and extreme values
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

  // Goal tracker state
  const [goals, setGoals] = useState<Goal[]>([
    { id: generateId(), name: "Emergency Fund", targetAmount: 3000, currentAmount: 1200 },
    { id: generateId(), name: "Holiday Fund", targetAmount: 1500, currentAmount: 400 },
  ]);
  const [newGoalName, setNewGoalName] = useState("");
  const [newGoalTarget, setNewGoalTarget] = useState(1000);
  const [newGoalCurrent, setNewGoalCurrent] = useState(0);
  const [showGoalForm, setShowGoalForm] = useState(false);

  // What-if mode state
  const [whatIfMode, setWhatIfMode] = useState(false);
  const [whatIfScenarios, setWhatIfScenarios] = useState<WhatIfScenario[]>([
    { id: generateId(), name: "Current Plan", rent, bills, food, transport, subscriptions, discretionary, savings },
    { id: generateId(), name: "Cut Discretionary 20%", rent, bills, food, transport, subscriptions, discretionary: discretionary * 0.8, savings: savings + discretionary * 0.2 },
  ]);
  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState(0);

  // Copy to clipboard state
  const [copied, setCopied] = useState(false);

  // Actual vs Budget tracking state
  const [showActual, setShowActual] = useState(false);
  const [actualRent, setActualRent] = useState(0);
  const [actualBills, setActualBills] = useState(0);
  const [actualFood, setActualFood] = useState(0);
  const [actualTransport, setActualTransport] = useState(0);
  const [actualSubscriptions, setActualSubscriptions] = useState(0);
  const [actualDiscretionary, setActualDiscretionary] = useState(0);
  const [actualSavings, setActualSavings] = useState(0);

  // Goal tracker functions
  // Sanitize goal name to prevent XSS - strip HTML tags and escape entities
  function sanitizeGoalName(name: string): string {
    return name
      .replace(/<[^>]*>/g, "") // Strip HTML tags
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

  // What-if functions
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
      rent,
      bills,
      food,
      transport,
      subscriptions,
      discretionary,
      savings,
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

  // Copy to clipboard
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
  const savingsPercent = (savings / netMonthly) * 100;
  const needsPercent = (needs / netMonthly) * 100;
  const wantsPercent = (wants / netMonthly) * 100;
  const overBudget = Math.max(0, total - netMonthly);

  return (
    <div className="flex flex-col gap-10">
      {/* Enhanced header with gradient and decorative elements */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-accent/10 p-6 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute top-0 right-0 w-28 h-28 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-primary/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="absolute top-4 right-4 w-2 h-2 bg-primary/30 rounded-full" />
        <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shadow-sm border border-primary/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <path d="M21 12V7H5a2 2 0 010-4h14v4" />
              <path d="M3 5v14a2 2 0 002 2h16v-5" />
              <path d="M18 12a2 2 0 100 4 2 2 0 000-4z" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-0.5">Personal Finance</p>
            <h2 className="font-serif text-2xl text-primary">Budget Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Plan your monthly budget with the 50/30/20 rule</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-5">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
          <InputField
            label="Monthly net income"
            prefix="£"
            value={netMonthly.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setNetMonthly(Number(raw) || 0);
            }}
          />
          </div>

          <div className="p-4 bg-gradient-to-br from-surface to-primary/5 border border-primary/20 rounded-card flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <p className="text-sm font-semibold text-primary">Needs (50% target)</p>
            </div>
            <SliderInput label="Rent / mortgage" value={rent} onChange={setRent} min={0} max={netMonthly} step={25} formatValue={(v) => `£${v}`} />
            <SliderInput label="Bills (utilities, insurance, phone)" value={bills} onChange={setBills} min={0} max={netMonthly} step={10} formatValue={(v) => `£${v}`} />
            <SliderInput label="Food & groceries" value={food} onChange={setFood} min={0} max={netMonthly} step={10} formatValue={(v) => `£${v}`} />
            <SliderInput label="Transport" value={transport} onChange={setTransport} min={0} max={netMonthly} step={10} formatValue={(v) => `£${v}`} />
          </div>

          <div className="p-4 bg-gradient-to-br from-surface to-primary/5 border border-primary/20 rounded-card flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <circle cx="12" cy="12" r="10" />
                <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                <line x1="9" y1="9" x2="9.01" y2="9" />
                <line x1="15" y1="9" x2="15.01" y2="9" />
              </svg>
              <p className="text-sm font-semibold text-primary">Wants (30% target)</p>
            </div>
            <SliderInput label="Subscriptions (Netflix, gym, etc.)" value={subscriptions} onChange={setSubscriptions} min={0} max={netMonthly} step={5} formatValue={(v) => `£${v}`} />
            <SliderInput label="Discretionary (dining, shopping, entertainment)" value={discretionary} onChange={setDiscretionary} min={0} max={netMonthly} step={10} formatValue={(v) => `£${v}`} />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
          <SliderInput
            label="Savings / debt repayment"
            value={savings}
            onChange={setSavings}
            min={0}
            max={netMonthly}
            step={25}
            formatValue={(v) => `£${v}`}
          />
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {overBudget > 0 ? (
            <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <ResultCard
              label="Over Budget By"
              value={formatGBP(Math.round(overBudget))}
              sublabel="You're spending more than you earn"
              variant="primary"
            />
            </div>
          ) : (
            <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <ResultCard
              label="Monthly Surplus"
              value={formatGBP(Math.round(netMonthly - total))}
              sublabel="You're on track"
              variant="primary"
            />
            </div>
          )}

          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">50/30/20 Breakdown</p>
            </div>
            {[
              { label: "Needs", amount: needs, percent: needsPercent, target: 50, color: "#0F4C5C" },
              { label: "Wants", amount: wants, percent: wantsPercent, target: 30, color: "#C9A84C" },
              { label: "Savings", amount: savings, percent: savingsPercent, target: 20, color: "#4A7C59" },
            ].map(({ label, amount, percent, target, color }) => {
              const onTrack = Math.abs(percent - target) <= 10;
              return (
                <div key={label}>
                  <div className="flex items-center justify-between gap-3 mb-1 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                    <span className="text-sm text-secondary">{label} ({target}%)</span>
                    <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(amount)} ({percent.toFixed(0)}%)</span>
                  </div>
                  <div className="w-full bg-primary/10 rounded-full h-2 mb-2">
                    <div className="h-2 rounded-full transition-all" style={{ width: `${Math.min(100, percent)}%`, backgroundColor: color }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-slide-up hover:shadow-lg hover:border-primary/40 transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">What to Focus On</p>
            </div>
            {savingsPercent < 20 && (
              <p className="text-xs text-amber-800">⚠ Savings below 20% — review discretionary spending first.</p>
            )}
            {needsPercent > 55 && (
              <p className="text-xs text-amber-800">⚠ Needs above 55% — consider whether rent is affordable or if a move is needed.</p>
            )}
            {savingsPercent >= 20 && needsPercent <= 55 && (
              <p className="text-xs text-green-700">✓ Your budget is well-balanced.</p>
            )}
          </div>

          {/* Copy Results Button */}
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
        </div>
      </div>

      {/* -- Goal Tracker Section ------------------------------------------------ */}
      <div className="border-t border-primary/10 pt-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-700">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
              </svg>
            </div>
            <div>
              <h3 className="font-serif text-lg text-primary">Savings Goal Tracker</h3>
              <p className="text-xs text-secondary">Set and track progress toward your financial goals</p>
            </div>
          </div>
          <Button
            onClick={() => setShowGoalForm(!showGoalForm)}
            variant="ghost"
            size="sm"
          >
            {showGoalForm ? "Cancel" : "+ Add Goal"}
          </Button>
        </div>

        {/* Add Goal Form */}
        {showGoalForm && (
          <div className="bg-surface border border-primary/20 rounded-card p-4 mb-4 flex flex-col gap-3">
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

        {/* Goals List */}
        <div className="flex flex-col gap-3">
          {goals.map((goal) => {
            const progress = Math.min(100, (goal.currentAmount / goal.targetAmount) * 100);
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const isComplete = progress >= 100;
            return (
              <div key={goal.id} className={`rounded-card border p-4 ${isComplete ? 'border-green-300 bg-green-50' : 'border-primary/20 bg-surface'}`}>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <h4 className={`text-sm font-semibold ${isComplete ? 'text-green-800' : 'text-primary'}`}>{goal.name}</h4>
                    <p className="text-xs text-secondary">
                      {isComplete ? 'Goal reached!' : `${formatGBP(remaining)} to go`}
                    </p>
                  </div>
                  <button
                    onClick={() => removeGoal(goal.id)}
                    className="text-secondary hover:text-red-600 transition-colors p-1"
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
                      <span className={isComplete ? 'text-green-700' : 'text-secondary'}>{formatGBP(goal.currentAmount)}</span>
                      <span className={isComplete ? 'text-green-700' : 'text-secondary'}>{formatGBP(goal.targetAmount)}</span>
                    </div>
                    <div className="w-full bg-primary/10 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${isComplete ? 'bg-green-500' : 'bg-primary'}`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                  <span className={`text-xs font-semibold w-12 text-right ${isComplete ? 'text-green-700' : 'text-primary'}`}>
                    {progress.toFixed(0)}%
                  </span>
                </div>
                {!isComplete && (
                  <div className="mt-2">
                    <p className="text-xs text-secondary mb-1">Update progress:</p>
                    <input
                      type="range"
                      min={0}
                      max={goal.targetAmount}
                      value={goal.currentAmount}
                      onChange={(e) => updateGoalProgress(goal.id, Number(e.target.value))}
                      className="w-full h-1.5 bg-primary/10 rounded-full appearance-none cursor-pointer accent-primary"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* -- What-If Analysis Mode ------------------------------------------------ */}
      <div className="border-t border-primary/10 pt-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-700">
                <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <div>
              <h3 className="font-serif text-lg text-primary">What-If Analysis</h3>
              <p className="text-xs text-secondary">Compare different budget scenarios side by side</p>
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
            {/* Scenario Tabs */}
            <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-2">
              {whatIfScenarios.map((scenario, index) => (
                <div
                  key={scenario.id}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm cursor-pointer transition-colors ${
                    selectedScenarioIndex === index
                      ? 'bg-primary text-white'
                      : 'bg-surface border border-primary/20 text-primary hover:bg-primary/5'
                  }`}
                  onClick={() => setSelectedScenarioIndex(index)}
                >
                  <span>{scenario.name}</span>
                  {whatIfScenarios.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeScenario(scenario.id);
                      }}
                      className="hover:text-red-400 transition-colors"
                      aria-label="Remove scenario"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={addScenario}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm border border-dashed border-primary/30 text-primary hover:bg-primary/5 transition-colors"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add Scenario
              </button>
            </div>

            {/* Selected Scenario Editor */}
            {whatIfScenarios[selectedScenarioIndex] && (() => {
              const scenario = whatIfScenarios[selectedScenarioIndex];
              const scenarioNeeds = scenario.rent + scenario.bills + scenario.food + scenario.transport;
              const scenarioWants = scenario.subscriptions + scenario.discretionary;
              const scenarioSavings = scenario.savings;
              const scenarioTotal = scenarioNeeds + scenarioWants + scenarioSavings;
              const scenarioSavingsPercent = (scenarioSavings / netMonthly) * 100;
              const scenarioNeedsPercent = (scenarioNeeds / netMonthly) * 100;
              const scenarioWantsPercent = (scenarioWants / netMonthly) * 100;
              return (
                <div className="bg-surface border border-primary/20 rounded-card p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-semibold text-primary">Editing: {scenario.name}</h4>
                    <div className="text-xs text-secondary">
                      Surplus: {scenarioTotal <= netMonthly ? (
                        <span className="text-green-600 font-semibold">{formatGBP(netMonthly - scenarioTotal)}</span>
                      ) : (
                        <span className="text-red-600 font-semibold">{formatGBP(scenarioTotal - netMonthly)} deficit</span>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs text-secondary block mb-1">Rent</label>
                      <input
                        type="number"
                        value={scenario.rent}
                        onChange={(e) => updateScenarioAmount(selectedScenarioIndex, 'rent', Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-secondary block mb-1">Bills</label>
                      <input
                        type="number"
                        value={scenario.bills}
                        onChange={(e) => updateScenarioAmount(selectedScenarioIndex, 'bills', Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-secondary block mb-1">Food</label>
                      <input
                        type="number"
                        value={scenario.food}
                        onChange={(e) => updateScenarioAmount(selectedScenarioIndex, 'food', Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-secondary block mb-1">Transport</label>
                      <input
                        type="number"
                        value={scenario.transport}
                        onChange={(e) => updateScenarioAmount(selectedScenarioIndex, 'transport', Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-secondary block mb-1">Subscriptions</label>
                      <input
                        type="number"
                        value={scenario.subscriptions}
                        onChange={(e) => updateScenarioAmount(selectedScenarioIndex, 'subscriptions', Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-secondary block mb-1">Discretionary</label>
                      <input
                        type="number"
                        value={scenario.discretionary}
                        onChange={(e) => updateScenarioAmount(selectedScenarioIndex, 'discretionary', Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  {/* Scenario Comparison Summary */}
                  <div className="mt-4 pt-4 border-t border-primary/10">
                    <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">Scenario Breakdown</p>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div className="bg-primary/5 rounded-lg p-2">
                        <p className="text-xs text-secondary">Needs</p>
                        <p className="text-sm font-semibold text-primary">{scenarioNeedsPercent.toFixed(0)}%</p>
                      </div>
                      <div className="bg-amber-50 rounded-lg p-2">
                        <p className="text-xs text-secondary">Wants</p>
                        <p className="text-sm font-semibold text-amber-700">{scenarioWantsPercent.toFixed(0)}%</p>
                      </div>
                      <div className="bg-green-50 rounded-lg p-2">
                        <p className="text-xs text-secondary">Savings</p>
                        <p className="text-sm font-semibold text-green-700">{scenarioSavingsPercent.toFixed(0)}%</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Scenario Comparison Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-primary/20">
                    <th className="text-left py-2 pr-4 font-medium text-secondary">Metric</th>
                    {whatIfScenarios.map((scenario) => (
                      <th key={scenario.id} className="text-right py-2 px-3 font-medium text-primary">{scenario.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: "Needs", key: "needs", color: "text-primary" },
                    { label: "Wants", key: "wants", color: "text-amber-700" },
                    { label: "Savings", key: "savings", color: "text-green-700" },
                    { label: "Surplus/Deficit", key: "surplus", color: "text-primary" },
                  ].map(({ label, key, color }) => (
                    <tr key={key} className="border-b border-primary/10">
                      <td className="py-2.5 pr-4 text-secondary">{label}</td>
                      {whatIfScenarios.map((scenario) => {
                        const sNeeds = scenario.rent + scenario.bills + scenario.food + scenario.transport;
                        const sWants = scenario.subscriptions + scenario.discretionary;
                        const sSavings = scenario.savings;
                        const sTotal = sNeeds + sWants + sSavings;
                        const surplus = netMonthly - sTotal;
                        const values: Record<string, number> = {
                          needs: sNeeds,
                          wants: sWants,
                          savings: sSavings,
                          surplus,
                        };
                        return (
                          <td key={scenario.id} className={`py-2.5 px-3 text-right font-semibold tabular-nums ${color}`}>
                            {key === 'surplus' ? (
                              surplus >= 0 ? `+${formatGBP(surplus)}` : `-${formatGBP(Math.abs(surplus))}`
                            ) : (
                              formatGBP(values[key])
                            )}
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

      {/* -- Actual vs Budget Tracking ------------------------------------------- */}
      <div className="border-t border-primary/10 pt-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-700">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
              </svg>
            </div>
            <div>
              <h3 className="font-serif text-lg text-primary">Budget vs Actual</h3>
              <p className="text-xs text-secondary">Track how your actual spending compares to your budget</p>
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
          <div className="bg-surface border border-primary/20 rounded-card p-5 flex flex-col gap-5">
            <p className="text-sm text-secondary">Enter your actual spending to see how you performed against your budget plan.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Actual Rent */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-secondary">Actual Rent / Mortgage</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-secondary">£</span>
                  <input
                    type="number"
                    value={actualRent || ""}
                    onChange={(e) => setActualRent(Number(e.target.value) || 0)}
                    className="flex-1 px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                    placeholder="0"
                  />
                  <span className={`text-xs font-medium px-2 py-0.5 rounded ${actualRent <= rent ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {actualRent <= rent ? '✓' : '↑'}
                  </span>
                </div>
                <p className="text-xs text-secondary">Budget: {formatGBP(rent)}</p>
              </div>

              {/* Actual Bills */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-secondary">Actual Bills</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-secondary">£</span>
                  <input
                    type="number"
                    value={actualBills || ""}
                    onChange={(e) => setActualBills(Number(e.target.value) || 0)}
                    className="flex-1 px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                    placeholder="0"
                  />
                  <span className={`text-xs font-medium px-2 py-0.5 rounded ${actualBills <= bills ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {actualBills <= bills ? '✓' : '↑'}
                  </span>
                </div>
                <p className="text-xs text-secondary">Budget: {formatGBP(bills)}</p>
              </div>

              {/* Actual Food */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-secondary">Actual Food & Groceries</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-secondary">£</span>
                  <input
                    type="number"
                    value={actualFood || ""}
                    onChange={(e) => setActualFood(Number(e.target.value) || 0)}
                    className="flex-1 px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                    placeholder="0"
                  />
                  <span className={`text-xs font-medium px-2 py-0.5 rounded ${actualFood <= food ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {actualFood <= food ? '✓' : '↑'}
                  </span>
                </div>
                <p className="text-xs text-secondary">Budget: {formatGBP(food)}</p>
              </div>

              {/* Actual Transport */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-secondary">Actual Transport</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-secondary">£</span>
                  <input
                    type="number"
                    value={actualTransport || ""}
                    onChange={(e) => setActualTransport(Number(e.target.value) || 0)}
                    className="flex-1 px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                    placeholder="0"
                  />
                  <span className={`text-xs font-medium px-2 py-0.5 rounded ${actualTransport <= transport ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {actualTransport <= transport ? '✓' : '↑'}
                  </span>
                </div>
                <p className="text-xs text-secondary">Budget: {formatGBP(transport)}</p>
              </div>

              {/* Actual Subscriptions */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-secondary">Actual Subscriptions</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-secondary">£</span>
                  <input
                    type="number"
                    value={actualSubscriptions || ""}
                    onChange={(e) => setActualSubscriptions(Number(e.target.value) || 0)}
                    className="flex-1 px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                    placeholder="0"
                  />
                  <span className={`text-xs font-medium px-2 py-0.5 rounded ${actualSubscriptions <= subscriptions ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {actualSubscriptions <= subscriptions ? '✓' : '↑'}
                  </span>
                </div>
                <p className="text-xs text-secondary">Budget: {formatGBP(subscriptions)}</p>
              </div>

              {/* Actual Discretionary */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-secondary">Actual Discretionary</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-secondary">£</span>
                  <input
                    type="number"
                    value={actualDiscretionary || ""}
                    onChange={(e) => setActualDiscretionary(Number(e.target.value) || 0)}
                    className="flex-1 px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                    placeholder="0"
                  />
                  <span className={`text-xs font-medium px-2 py-0.5 rounded ${actualDiscretionary <= discretionary ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {actualDiscretionary <= discretionary ? '✓' : '↑'}
                  </span>
                </div>
                <p className="text-xs text-secondary">Budget: {formatGBP(discretionary)}</p>
              </div>
            </div>

            {/* Actual Savings */}
            <div className="flex flex-col gap-1.5 max-w-xs">
              <label className="text-xs text-secondary">Actual Savings</label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-secondary">£</span>
                <input
                  type="number"
                  value={actualSavings || ""}
                  onChange={(e) => setActualSavings(Number(e.target.value) || 0)}
                  className="flex-1 px-3 py-2 text-sm border border-primary/20 rounded-lg focus:outline-none focus:border-primary"
                  placeholder="0"
                />
                <span className={`text-xs font-medium px-2 py-0.5 rounded ${actualSavings >= savings ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {actualSavings >= savings ? '✓' : '↓'}
                </span>
              </div>
              <p className="text-xs text-secondary">Budget: {formatGBP(savings)}</p>
            </div>

            {/* Comparison Summary */}
            {actualRent > 0 || actualBills > 0 || actualFood > 0 || actualTransport > 0 || actualSubscriptions > 0 || actualDiscretionary > 0 || actualSavings > 0 ? (() => {
              const actualNeeds = actualRent + actualBills + actualFood + actualTransport;
              const actualWants = actualSubscriptions + actualDiscretionary;
              const actualTotal = actualNeeds + actualWants + actualSavings;
              const varianceNeeds = actualNeeds - needs;
              const varianceWants = actualWants - wants;
              const varianceSavings = actualSavings - savings;
              const varianceTotal = actualTotal - total;

              return (
                <div className="border-t border-primary/10 pt-4">
                  <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">Variance Analysis</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-primary/5 rounded-lg p-3 text-center">
                      <p className="text-xs text-secondary mb-1">Needs Variance</p>
                      <p className={`text-sm font-semibold ${varianceNeeds <= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {varianceNeeds >= 0 ? '+' : ''}{formatGBP(varianceNeeds)}
                      </p>
                      <p className="text-xs text-secondary">Actual: {formatGBP(actualNeeds)}</p>
                    </div>
                    <div className="bg-amber-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-secondary mb-1">Wants Variance</p>
                      <p className={`text-sm font-semibold ${varianceWants <= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {varianceWants >= 0 ? '+' : ''}{formatGBP(varianceWants)}
                      </p>
                      <p className="text-xs text-secondary">Actual: {formatGBP(actualWants)}</p>
                    </div>
                    <div className="bg-green-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-secondary mb-1">Savings Variance</p>
                      <p className={`text-sm font-semibold ${varianceSavings >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {varianceSavings >= 0 ? '+' : ''}{formatGBP(varianceSavings)}
                      </p>
                      <p className="text-xs text-secondary">Actual: {formatGBP(actualSavings)}</p>
                    </div>
                    <div className={`rounded-lg p-3 text-center ${varianceTotal <= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                      <p className="text-xs text-secondary mb-1">Total Variance</p>
                      <p className={`text-sm font-semibold ${varianceTotal <= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {varianceTotal >= 0 ? '+' : ''}{formatGBP(varianceTotal)}
                      </p>
                      <p className="text-xs text-secondary">Actual: {formatGBP(actualTotal)}</p>
                    </div>
                  </div>
                </div>
              );
            })() : null}
          </div>
        )}
      </div>
    </div>
  );
}
