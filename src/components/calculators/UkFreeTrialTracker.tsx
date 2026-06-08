"use client";

import { useState, useMemo, useEffect } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { clampNumber, validateCurrency } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";

type BillingFrequency = "monthly" | "annual";

interface FreeTrial {
  id: string;
  name: string;
  startDate: string;
  trialDays: number;
  monthlyCost: number;
  frequency: BillingFrequency;
  cancelled: boolean;
  category: string;
}

type PresetTrial = Pick<FreeTrial, "name" | "trialDays" | "monthlyCost" | "frequency" | "category">;
type NewTrial = Pick<FreeTrial, "name" | "trialDays" | "monthlyCost" | "frequency" | "category" | "startDate">;

const CATEGORY_EMOJIS: Record<string, string> = {
  streaming: "🎬", music: "🎵", software: "💻", fitness: "💪",
  news: "📰", gaming: "🎮", food: "🍔", cloud: "☁️", other: "📦",
};

const PRESET_TRIALS: PresetTrial[] = [
  { name: "Netflix", trialDays: 30, monthlyCost: 10.99, frequency: "monthly", category: "streaming" },
  { name: "Spotify", trialDays: 30, monthlyCost: 11.99, frequency: "monthly", category: "music" },
  { name: "Amazon Prime", trialDays: 30, monthlyCost: 8.99, frequency: "monthly", category: "streaming" },
  { name: "Disney+", trialDays: 14, monthlyCost: 7.99, frequency: "monthly", category: "streaming" },
  { name: "YouTube Premium", trialDays: 30, monthlyCost: 13.99, frequency: "monthly", category: "streaming" },
  { name: "Apple Music", trialDays: 30, monthlyCost: 10.99, frequency: "monthly", category: "music" },
  { name: "Microsoft 365", trialDays: 30, monthlyCost: 9.99, frequency: "monthly", category: "software" },
  { name: "Adobe Creative Cloud", trialDays: 7, monthlyCost: 54.99, frequency: "monthly", category: "software" },
  { name: "Headspace", trialDays: 30, monthlyCost: 9.99, frequency: "monthly", category: "fitness" },
  { name: "Calm", trialDays: 30, monthlyCost: 9.99, frequency: "monthly", category: "fitness" },
  { name: "The Guardian", trialDays: 30, monthlyCost: 12.00, frequency: "monthly", category: "news" },
  { name: "Xbox Game Pass", trialDays: 14, monthlyCost: 14.99, frequency: "monthly", category: "gaming" },
  { name: "Dropbox Plus", trialDays: 30, monthlyCost: 11.99, frequency: "monthly", category: "cloud" },
  { name: "iCloud+", trialDays: 30, monthlyCost: 2.99, frequency: "monthly", category: "cloud" },
  { name: "Deliveroo Plus", trialDays: 30, monthlyCost: 8.99, frequency: "monthly", category: "food" },
];

function generateId(): string {
  return Math.random().toString(36).slice(2, 9);
}

function getDaysRemaining(startDate: string, trialDays: number): number {
  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) return 0;
  const end = new Date(start);
  end.setDate(end.getDate() + trialDays);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
}

function getEndDate(startDate: string, trialDays: number): string {
  const end = new Date(startDate);
  end.setDate(end.getDate() + trialDays);
  return end.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function getAnnualCost(monthlyCost: number, frequency: BillingFrequency): number {
  return frequency === "annual" ? monthlyCost : monthlyCost * 12;
}

const today = new Date().toISOString().split("T")[0];

const categories = ["streaming", "music", "software", "fitness", "news", "gaming", "food", "cloud", "other"];

export function UkFreeTrialTracker() {
  const [trials, setTrials] = useState<FreeTrial[]>([]);

  const [showPreset, setShowPreset] = useState(false);
  const [presetSearch, setPresetSearch] = useState("");
  const [newName, setNewName] = useState("");
  const [newTrialDays, setNewTrialDays] = useState("30");
  const [newMonthlyCost, setNewMonthlyCost] = useState("");
  const [newFrequency, setNewFrequency] = useState<BillingFrequency>("monthly");
  const [newCategory, setNewCategory] = useState("other");
  const [newStartDate, setNewStartDate] = useState("");

  // Populate preset trials on mount (client-only to avoid hydration mismatch)
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setNewStartDate(today);
    setTrials([
      { id: "preset-netflix", name: "Netflix", startDate: today, trialDays: 30, monthlyCost: 10.99, frequency: "monthly", cancelled: false, category: "streaming" },
      { id: "preset-spotify", name: "Spotify", startDate: today, trialDays: 30, monthlyCost: 11.99, frequency: "monthly", cancelled: false, category: "music" },
      { id: "preset-adobe", name: "Adobe Creative Cloud", startDate: today, trialDays: 7, monthlyCost: 54.99, frequency: "monthly", cancelled: false, category: "software" },
    ]);
  }, []);

  const activeTrials = trials.filter((t) => !t.cancelled);

  const trialData = useMemo(() => {
    return activeTrials.map((trial) => {
      const daysRemaining = getDaysRemaining(trial.startDate, trial.trialDays);
      const annualCost = getAnnualCost(trial.monthlyCost, trial.frequency);
      const isExpired = daysRemaining === 0;
      const isExpiringSoon = daysRemaining > 0 && daysRemaining <= 7;
      const isExpiringVerySoon = daysRemaining > 0 && daysRemaining <= 3;
      return { ...trial, daysRemaining, annualCost, isExpired, isExpiringSoon, isExpiringVerySoon };
    });
  }, [activeTrials]);

  const totalMonthlyRisk = trialData.filter((t) => !t.isExpired).reduce((sum, t) => sum + t.monthlyCost, 0);
  const totalAnnualRisk = trialData.filter((t) => !t.isExpired).reduce((sum, t) => sum + t.annualCost, 0);

  const expiredTrials = trialData.filter((t) => t.isExpired);
  const expiringVerySoonTrials = trialData.filter((t) => t.isExpiringVerySoon && !t.isExpired);
  const expiringSoonTrials = trialData.filter((t) => t.isExpiringSoon && !t.isExpired && !t.isExpiringVerySoon);
  const safeTrials = trialData.filter((t) => !t.isExpired && !t.isExpiringSoon);

  const sortedTrials = [...trialData].sort((a, b) => a.daysRemaining - b.daysRemaining);

  const filteredPresets = PRESET_TRIALS.filter(
    (p) => p.name.toLowerCase().includes(presetSearch.toLowerCase()) && !trials.some((t) => t.name === p.name)
  );

  const resultsSummary = `Trials: ${trials.length} | Active risk: ${formatGBP(totalMonthlyRisk)}/mo | Total annual risk: ${formatGBP(totalAnnualRisk)} | Expiring soon: ${expiringSoonTrials.length}`;

  function addTrial(trial: NewTrial) {
    setTrials((prev) => [...prev, { ...trial, id: generateId(), cancelled: false }]);
  }

  function removeTrial(id: string) { setTrials((prev) => prev.filter((t) => t.id !== id)); }

  function markCancelled(id: string) {
    setTrials((prev) => prev.map((t) => (t.id === id ? { ...t, cancelled: true } : t)));
  }

  function handleAddPreset(preset: PresetTrial) {
    addTrial({ ...preset, startDate: today });
    setPresetSearch("");
  }

  function handleAddManual() {
    if (!newName.trim() || !newMonthlyCost) return;
    const monthlyCost = validateCurrency(Number(newMonthlyCost.replace(/[^0-9.]/g, "")), 10_000);
    if (monthlyCost <= 0) return;
    const trialDays = clampNumber(parseInt(newTrialDays, 10) || 30, 1, 365);
    addTrial({ name: newName.trim().slice(0, 100), trialDays, monthlyCost, frequency: newFrequency, category: newCategory, startDate: newStartDate });
    setNewName("");
    setNewMonthlyCost("");
    setNewTrialDays("30");
    setNewFrequency("monthly");
    setNewCategory("other");
    setNewStartDate(today);
  }

  const trialStatuses = [
    { key: "expiringVerySoon", trials: expiringVerySoonTrials, color: "red", label: "Expiring within 3 days" },
    { key: "expiringSoon", trials: expiringSoonTrials, color: "amber", label: "Expiring within 7 days" },
    { key: "expired", trials: expiredTrials, color: "red", label: "Already expired — now being charged" },
  ];

  return (
    <>
      <CalculatorActions calculatorName="UK Free Trial Tracker" resultsSummary={resultsSummary} />
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-accent)]/10 border border-[var(--color-primary)]/15 p-6">
        <div className="absolute -top-4 -right-4 w-24 h-24 rounded-full bg-gradient-to-br from-[var(--color-primary)]/15 to-[var(--color-accent)]/10 blur-xl opacity-60" />
        <div className="absolute -bottom-3 -left-3 w-16 h-16 rounded-full bg-gradient-to-tr from-[var(--color-accent)]/15 to-[var(--color-primary)]/10 blur-lg opacity-50" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 flex items-center justify-center shadow-lg ring-2 ring-[var(--color-primary)]20 text-white">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-[var(--color-text-primary)]">Free Trial Tracker</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">Track free trials and see how much you&apos;ll pay if you don&apos;t cancel in time</p>
          </div>
        </div>
      </div>

      {/* Warning banners */}
      {expiringVerySoonTrials.length > 0 && (
        <div className="bg-[var(--color-error)]/10 border border-[var(--color-error)]/40 rounded-card p-4 flex items-start gap-3">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-error)] mt-0.5 flex-shrink-0">
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-[var(--color-error)]">Trials expiring within 3 days!</p>
            <ul className="mt-1 flex flex-col gap-0.5">
              {expiringVerySoonTrials.map((t) => (
                <li key={t.id} className="text-xs text-[var(--color-error)]">
                  {CATEGORY_EMOJIS[t.category]} {t.name} — expires in {t.daysRemaining} day{t.daysRemaining !== 1 ? "s" : ""} ({getEndDate(t.startDate, t.trialDays)})
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {expiringSoonTrials.length > 0 && (
        <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/40 rounded-card p-4 flex items-start gap-3">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)] mt-0.5 flex-shrink-0">
            <circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-[var(--color-warning)]">Trials expiring within 7 days</p>
            <ul className="mt-1 flex flex-col gap-0.5">
              {expiringSoonTrials.map((t) => (
                <li key={t.id} className="text-xs text-[var(--color-warning)]">
                  {CATEGORY_EMOJIS[t.category]} {t.name} — expires in {t.daysRemaining} days ({getEndDate(t.startDate, t.trialDays)})
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {expiredTrials.length > 0 && (
        <div className="bg-[var(--color-error)]/20 border border-[var(--color-error)]/50 rounded-card p-4 flex items-start gap-3">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-error)] mt-0.5 flex-shrink-0">
            <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-[var(--color-error)]">Expired trials — check if you&apos;ve been charged</p>
            <ul className="mt-1 flex flex-col gap-0.5">
              {expiredTrials.map((t) => (
                <li key={t.id} className="text-xs text-[var(--color-error)]">
                  {CATEGORY_EMOJIS[t.category]} {t.name} — trial ended, now paying {formatGBP(t.monthlyCost)}/mo
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Add trial section */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg text-[var(--color-text-primary)]">Add &amp; Manage Trials</h3>
          <button type="button" onClick={() => setShowPreset((v) => !v)} className="text-sm text-[var(--color-text-primary)] hover:underline">
            {showPreset ? "Hide presets" : "Add from presets"}
          </button>
        </div>

        {showPreset && (
          <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-4 flex flex-col gap-4">
            <InputField label="Search UK free trial presets" value={presetSearch} onChange={setPresetSearch} placeholder="e.g. Netflix, Spotify, Adobe..." />
            {filteredPresets.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {filteredPresets.map((preset) => (
                  <button type="button"
                    key={preset.name}
                    onClick={() => handleAddPreset(preset)}
                    className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-full border border-[var(--color-primary)]/30 bg-white hover:bg-[var(--color-primary)] hover:text-white hover:shadow-md hover:scale-105 active:scale-95 transition-all duration-200"
                  >
                    <span>{CATEGORY_EMOJIS[preset.category]}</span>
                    <span>{preset.name}</span>
                    <span className="text-xs opacity-70">{preset.trialDays}d trial</span>
                  </button>
                ))}
              </div>
            ) : presetSearch ? (
              <p className="text-sm text-[var(--color-text-secondary)]">No presets found matching &ldquo;{presetSearch}&rdquo;</p>
            ) : null}
          </div>
        )}

        <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-4 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
              <circle cx="12" cy="12" r="10" /><path d="M12 8v8M8 12h8" />
            </svg>
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Add custom free trial</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <InputField label="Service name" value={newName} onChange={setNewName} placeholder="e.g. Netflix" />
            <InputField
              label="Monthly cost after trial"
              prefix="£"
              value={newMonthlyCost}
              onChange={(v) => setNewMonthlyCost(v.replace(/[^0-9.]/g, ""))}
              placeholder="10.99"
            />
            <SelectField
              label="Billing frequency"
              value={newFrequency}
              onChange={(e) => setNewFrequency(e.target.value as BillingFrequency)}
              options={[{ value: "monthly", label: "Monthly" }, { value: "annual", label: "Annual" }]}
            />
            <SelectField
              label="Category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              options={categories.map((c) => ({ value: c, label: `${CATEGORY_EMOJIS[c]} ${c.charAt(0).toUpperCase() + c.slice(1)}` }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputField label="Trial length (days)" value={newTrialDays} onChange={(v) => setNewTrialDays(v.replace(/[^0-9]/g, ""))} placeholder="30" />
            <InputField label="Trial start date" type="date" value={newStartDate} onChange={(v) => setNewStartDate(v)} helper="When the trial started or starts" />
          </div>
          <button type="button"
            onClick={handleAddManual}
            disabled={!newName.trim() || !newMonthlyCost}
            className="self-start text-sm px-5 py-2.5 rounded-full border border-[var(--color-primary)] text-[var(--color-text-primary)] hover:bg-gradient-to-r hover:from-[var(--color-primary)] hover:to-[var(--color-primary)]/80 hover:text-white hover:shadow-lg hover:scale-105 active:scale-95 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Add free trial
          </button>
        </div>

        {trials.length === 0 ? (
          <div className="border border-dashed border-[var(--color-primary)]/30 rounded-card p-8 text-center">
            <p className="text-sm text-[var(--color-text-secondary)]">No free trials added yet. Add one from presets above or enter one manually.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {sortedTrials.map((trial) => {
              const isExpired = trial.daysRemaining === 0;
              const isCancelled = trial.cancelled;
              const isAtRisk = !isExpired && !isCancelled && trial.daysRemaining <= 7;

              return (
                <div
                  key={trial.id}
                  className={`rounded-xl border p-4 flex items-center justify-between gap-4 transition-all duration-200 hover:shadow-lg hover:scale-[1.01] ${
                    isCancelled ? "border-[var(--color-border)]/20 bg-[var(--color-surface)]/50 opacity-60"
                    : isExpired ? "border-[var(--color-error)]/40 bg-[var(--color-error)]/10"
                    : isAtRisk ? "border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10"
                    : "border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xl flex-shrink-0">{CATEGORY_EMOJIS[trial.category] || CATEGORY_EMOJIS.other}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--color-text-primary)] truncate">{trial.name}</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-[var(--color-text-secondary)] capitalize">{trial.category}</span>
                        {!isCancelled ? (
                          isExpired ? (
                            <span className="text-xs font-medium text-[var(--color-error)]">Expired — paying {formatGBP(trial.monthlyCost)}/mo</span>
                          ) : (
                            <span className={`text-xs font-medium ${trial.daysRemaining <= 3 ? "text-[var(--color-error)]" : trial.daysRemaining <= 7 ? "text-[var(--color-warning)]" : "text-[var(--color-success)]"}`}>
                              {trial.daysRemaining} day{trial.daysRemaining !== 1 ? "s" : ""} left
                            </span>
                          )
                        ) : (
                          <span className="text-xs text-[var(--color-text-secondary)]">Cancelled</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    {!isCancelled ? (
                      <div className="text-right">
                        <p className="text-base font-semibold text-[var(--color-text-primary)] tabular-nums">
                          {formatGBP(trial.monthlyCost)}<span className="text-xs font-normal text-[var(--color-text-secondary)]">/mo</span>
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                          {trial.frequency === "annual" ? "billed annually" : `${trial.trialDays}-day trial`}
                        </p>
                      </div>
                    ) : (
                      <div className="text-right">
                        <p className="text-base font-semibold text-[var(--color-text-secondary)] tabular-nums">
                          {formatGBP(trial.monthlyCost)}<span className="text-xs font-normal text-[var(--color-text-secondary)]">/mo</span>
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)]">Cancelled</p>
                      </div>
                    )}

                    {!isCancelled && (
                      <button type="button"
                        onClick={() => markCancelled(trial.id)}
                        title="Mark as cancelled"
                        className="text-xs px-3 py-1.5 rounded-full border border-[var(--color-success)]/50 text-[var(--color-success)] bg-[var(--color-success)]/10 hover:bg-[var(--color-success)]/20 hover:shadow-md hover:scale-105 active:scale-95 transition-all duration-200"
                      >
                        Cancelled
                      </button>
                    )}

                    <button type="button"
                      onClick={() => removeTrial(trial.id)}
                      aria-label={`Remove ${trial.name}`}
                      className="text-[var(--color-text-secondary)] hover:text-[var(--color-error)] hover:scale-110 active:scale-95 transition-all duration-200 p-1"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M3 4h10M6 4V3h4v1M5 4v9h6V4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section divider */}
      <div className="relative flex items-center gap-4 py-2">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
        <div className="w-2 h-2 rounded-full bg-[var(--color-primary)]/30" />
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
      </div>

      {/* Results in CalculatorShell */}
      <CalculatorShell
        header={
          <div className="flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
              <path d="M3 3v18h18" /><path d="M18 9l-5 5-4-4-3 3" />
            </svg>
            <h3 className="font-serif text-lg text-[var(--color-text-primary)]">Risk Breakdown</h3>
          </div>
        }
        left={
          <>
            {expiringVerySoonTrials.length > 0 && (
              <div className="flex flex-col gap-1.5 hover:bg-[var(--color-error)]/10 p-3 -mx-3 rounded-card transition-colors">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium text-[var(--color-error)]">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-error)]"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                    Expiring within 3 days
                  </span>
                  <span className="text-sm font-bold text-[var(--color-error)] tabular-nums">{formatGBP(expiringVerySoonTrials.reduce((s, t) => s + t.monthlyCost, 0))}/mo</span>
                </div>
                <p className="text-xs text-[var(--color-error)]">{expiringVerySoonTrials.map((t) => t.name).join(", ")}</p>
              </div>
            )}

            {expiringSoonTrials.length > 0 && (
              <div className="flex flex-col gap-1.5 hover:bg-[var(--color-warning)]/10 p-3 -mx-3 rounded-card transition-colors">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium text-[var(--color-warning)]">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-warning)]"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
                    Expiring within 7 days
                  </span>
                  <span className="text-sm font-bold text-[var(--color-warning)] tabular-nums">{formatGBP(expiringSoonTrials.reduce((s, t) => s + t.monthlyCost, 0))}/mo</span>
                </div>
                <p className="text-xs text-[var(--color-warning)]">{expiringSoonTrials.map((t) => t.name).join(", ")}</p>
              </div>
            )}

            {safeTrials.length > 0 && (
              <div className="flex flex-col gap-1.5 hover:bg-[var(--color-primary)]/5 p-3 -mx-3 rounded-card transition-colors">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium text-[var(--color-success)]">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-success)]"><path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                    More than 7 days remaining
                  </span>
                  <span className="text-sm font-semibold text-[var(--color-success)] tabular-nums">{formatGBP(safeTrials.reduce((s, t) => s + t.monthlyCost, 0))}/mo</span>
                </div>
                <p className="text-xs text-[var(--color-success)]">{safeTrials.map((t) => `${t.name} (${t.daysRemaining}d)`).join(", ")}</p>
              </div>
            )}

            {expiredTrials.length > 0 && (
              <div className="flex flex-col gap-1.5 hover:bg-[var(--color-error)]/20 p-3 -mx-3 rounded-card transition-colors">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium text-[var(--color-error)]">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-error)]"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
                    Already expired — now being charged
                  </span>
                  <span className="text-sm font-bold text-[var(--color-error)] tabular-nums">{formatGBP(expiredTrials.reduce((s, t) => s + t.monthlyCost, 0))}/mo</span>
                </div>
                <p className="text-xs text-[var(--color-error)]">{expiredTrials.map((t) => t.name).join(", ")} — cancel now to stop charges</p>
              </div>
            )}

            {activeTrials.length === 0 && (
              <div className="border border-dashed border-[var(--color-primary)]/30 rounded-card p-6 text-center">
                <p className="text-sm text-[var(--color-text-secondary)]">No active trials to track.</p>
              </div>
            )}
          </>
        }
        right={
          <>
            <ResultCard
              label="Total Monthly Risk"
              value={formatGBP(totalMonthlyRisk)}
              sublabel={`${trialData.filter((t) => !t.isExpired && !t.cancelled).length} active trial${trialData.filter((t) => !t.isExpired && !t.cancelled).length !== 1 ? "s" : ""} — cancel to save`}
              variant="primary"
            />

            <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-primary)]/8 to-[var(--color-accent)]/5 p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Cost If Not Cancelled</p>
              </div>
              {[
                { label: "Monthly", value: formatGBP(totalMonthlyRisk) },
                { label: "Annual", value: formatGBP(totalAnnualRisk) },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
                </div>
              ))}
              {trialData.filter((t) => !t.isExpired && !t.cancelled).length > 0 && (
                <div className="border-t border-[var(--color-primary)]/10 pt-3">
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    This is how much you&apos;d pay per year if every active trial converts to a paid subscription.
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Summary</p>
              </div>
              {[
                { label: "Total trials", value: trials.length },
                { label: "Active", value: trialData.filter((t) => !t.isExpired && !t.cancelled).length },
                { label: "Cancelled", value: trials.filter((t) => t.cancelled).length },
                { label: "Expired (charged)", value: expiredTrials.length },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3 hover:bg-[var(--color-primary)]/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
                </div>
              ))}
            </div>

            {trialData.filter((t) => !t.isExpired && !t.cancelled).length > 0 && (
              <div className="rounded-card border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 p-5 flex flex-col gap-2">
                <p className="text-xs uppercase tracking-wider text-[var(--color-warning)] font-medium">Nudge</p>
                {expiringVerySoonTrials.length + expiringSoonTrials.length > 0 ? (
                  <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                    <strong>{expiringVerySoonTrials.length + expiringSoonTrials.length} trial{expiringVerySoonTrials.length + expiringSoonTrials.length !== 1 ? "s" : ""}</strong> expiring within 7 days. Set a calendar reminder or cancel now.
                  </p>
                ) : (
                  <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                    All your active trials have more than 7 days remaining — you&apos;re safe for now.
                  </p>
                )}
              </div>
            )}
          </>
        }
      />
    </>
  );
}
