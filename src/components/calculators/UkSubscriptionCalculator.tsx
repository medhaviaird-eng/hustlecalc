"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { clampNumber, validateCurrency } from "@/lib/validation";

type SubscriptionCategory =
  | "streaming"
  | "fitness"
  | "news"
  | "software"
  | "gaming"
  | "food"
  | "other";

interface Subscription {
  id: string;
  name: string;
  monthlyCost: number;
  category: SubscriptionCategory;
  lastUsed: string; // ISO date string
}

const CATEGORY_LABELS: Record<SubscriptionCategory, string> = {
  streaming: "Streaming",
  fitness: "Fitness",
  news: "News & Media",
  software: "Software",
  gaming: "Gaming",
  food: "Food & Delivery",
  other: "Other",
};

const CATEGORY_ICONS: Record<SubscriptionCategory, { icon: string; color: string }> = {
  streaming: { icon: "M4 4h16v16H4zM8 8h8v8H8z", color: "from-red-500 to-rose-600" },
  fitness: { icon: "M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z", color: "from-green-500 to-emerald-600" },
  news: { icon: "M4 4h16v16H4zM8 8h8M8 12h8M8 16h5", color: "from-blue-500 to-indigo-600" },
  software: { icon: "M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5", color: "from-purple-500 to-violet-600" },
  gaming: { icon: "M6 6h4v4H6zM14 6h4v4h-4zM6 14h4v4H6zM14 14h4v4h-4zM10 2v4M14 2v4M10 18v4M14 18v4M2 10h4M18 10h4M2 14h4M18 14h4", color: "from-pink-500 to-rose-600" },
  food: { icon: "M18 8h1a4 4 0 010 8h-1M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8zM6 1v3M10 1v3M14 1v3", color: "from-amber-500 to-orange-600" },
  other: { icon: "M21 4H3a1 1 0 00-1 1v14a1 1 0 001 1h18a1 1 0 001-1V5a1 1 0 00-1-1zM1 10h22", color: "from-slate-500 to-gray-600" },
};

const PRESET_SUBSCRIPTIONS: Omit<Subscription, "id">[] = [
  { name: "Netflix Standard", monthlyCost: 10.99, category: "streaming", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "Netflix Premium", monthlyCost: 15.99, category: "streaming", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "Spotify Premium", monthlyCost: 11.99, category: "streaming", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "Amazon Prime", monthlyCost: 8.99, category: "streaming", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "Disney+", monthlyCost: 7.99, category: "streaming", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "YouTube Premium", monthlyCost: 13.99, category: "streaming", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "Apple TV+", monthlyCost: 9.99, category: "streaming", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "Gym Membership", monthlyCost: 45, category: "fitness", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "Better Gym", monthlyCost: 35, category: "fitness", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "The Guardian", monthlyCost: 12, category: "news", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "Times Digital", monthlyCost: 15, category: "news", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "Adobe Creative Cloud", monthlyCost: 54.99, category: "software", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "Microsoft 365", monthlyCost: 9.99, category: "software", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "iCloud+ 200GB", monthlyCost: 2.99, category: "software", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "Xbox Game Pass", monthlyCost: 14.99, category: "gaming", lastUsed: new Date().toISOString().split("T")[0] },
  { name: "Deliveroo Plus", monthlyCost: 8.99, category: "food", lastUsed: new Date().toISOString().split("T")[0] },
];

const UNUSED_THRESHOLD_DAYS = 60;

function generateId(): string {
  return Math.random().toString(36).slice(2, 9);
}

function getDaysSinceLastUsed(lastUsed: string): number {
  const last = new Date(lastUsed);
  const now = new Date();
  // Guard against invalid dates
  if (Number.isNaN(last.getTime())) return 0;
  const diffMs = now.getTime() - last.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function UkSubscriptionCalculator() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([
    { id: generateId(), name: "Netflix", monthlyCost: 10.99, category: "streaming", lastUsed: new Date().toISOString().split("T")[0] },
    { id: generateId(), name: "Spotify", monthlyCost: 11.99, category: "streaming", lastUsed: new Date().toISOString().split("T")[0] },
    { id: generateId(), name: "Gym Membership", monthlyCost: 45, category: "fitness", lastUsed: new Date().toISOString().split("T")[0] },
  ]);

  const [showPreset, setShowPreset] = useState(false);
  const [presetSearch, setPresetSearch] = useState("");

  // New subscription form state
  const [newName, setNewName] = useState("");
  const [newMonthlyCost, setNewMonthlyCost] = useState("");
  const [newCategory, setNewCategory] = useState<SubscriptionCategory>("other");
  const [newLastUsed, setNewLastUsed] = useState(new Date().toISOString().split("T")[0]);

  // Category totals
  const categoryTotals = subscriptions.reduce<Record<SubscriptionCategory, number>>(
    (acc, sub) => {
      acc[sub.category] = (acc[sub.category] || 0) + sub.monthlyCost;
      return acc;
    },
    {} as Record<SubscriptionCategory, number>
  );

  const totalMonthly = subscriptions.reduce((sum, sub) => sum + sub.monthlyCost, 0);
  const totalAnnual = totalMonthly * 12;

  const unusedSubscriptions = subscriptions.filter(
    (sub) => getDaysSinceLastUsed(sub.lastUsed) >= UNUSED_THRESHOLD_DAYS
  );
  const potentialSavings = unusedSubscriptions.reduce((sum, sub) => sum + sub.monthlyCost, 0);
  const potentialAnnualSavings = potentialSavings * 12;

  const filteredPresets = PRESET_SUBSCRIPTIONS.filter(
    (p) =>
      p.name.toLowerCase().includes(presetSearch.toLowerCase()) &&
      !subscriptions.some((s) => s.name === p.name)
  );

  function addSubscription(sub: Omit<Subscription, "id">) {
    setSubscriptions((prev) => [
      ...prev,
      { ...sub, id: generateId() },
    ]);
  }

  function removeSubscription(id: string) {
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
  }

  function updateLastUsed(id: string) {
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, lastUsed: new Date().toISOString().split("T")[0] } : s
      )
    );
  }

  function handleAddManual() {
    if (!newName.trim() || !newMonthlyCost) return;
    const name = newName.trim().slice(0, 100); // Prevent excessively long names
    const parsedCost = Number(newMonthlyCost);
    // Reject zero or invalid costs to prevent meaningless subscriptions
    if (!Number.isFinite(parsedCost) || parsedCost <= 0) return;
    const monthlyCost = validateCurrency(parsedCost, 100_000); // Cap at £100k/month
    if (monthlyCost <= 0) return; // Defensive: never add zero-cost subscriptions
    addSubscription({
      name,
      monthlyCost,
      category: newCategory,
      lastUsed: newLastUsed,
    });
    setNewName("");
    setNewMonthlyCost("");
    setNewCategory("other");
    setNewLastUsed(new Date().toISOString().split("T")[0]);
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-rose-500/10 border border-primary/15 p-6 animate-fade-in-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute -top-6 -right-6 w-28 h-28 bg-rose-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-3 -left-3 w-20 h-20 bg-primary/10 rounded-full blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-rose-500 flex items-center justify-center shadow-lg shadow-primary/20">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <path d="M21 4H3a1 1 0 00-1 1v14a1 1 0 001 1h18a1 1 0 001-1V5a1 1 0 00-1-1z" />
              <path d="M1 10h22" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-primary">Subscription Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Track and manage your recurring subscriptions</p>
          </div>
        </div>
      </div>

      {/* Subscription list */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between animate-slide-up" style={{ animationDelay: '50ms' }}>
          <h2 className="font-serif text-xl text-primary">Your Subscriptions</h2>
          <button
            onClick={() => setShowPreset((v) => !v)}
            className="text-sm text-primary hover:underline"
          >
            {showPreset ? "Hide presets" : "Add from presets"}
          </button>
        </div>

        {/* Preset picker */}
        {showPreset && (
          <div className="bg-surface border border-primary/20 rounded-card p-4 flex flex-col gap-4 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '100ms' }}>
            <InputField
              label="Search UK presets"
              value={presetSearch}
              onChange={setPresetSearch}
              placeholder="e.g. Netflix, Spotify, gym..."
            />
            {filteredPresets.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {filteredPresets.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => {
                      addSubscription({ ...preset, lastUsed: today });
                      setPresetSearch("");
                    }}
                    className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-full border border-primary/30 bg-white hover:bg-primary hover:text-white transition-colors"
                  >
                    <span className={`w-5 h-5 rounded bg-gradient-to-br ${CATEGORY_ICONS[preset.category].color} flex items-center justify-center`}>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d={CATEGORY_ICONS[preset.category].icon} />
                      </svg>
                    </span>
                    <span>{preset.name}</span>
                    <span className="text-xs opacity-70">£{preset.monthlyCost}/mo</span>
                  </button>
                ))}
              </div>
            ) : presetSearch ? (
              <p className="text-sm text-secondary">No presets found matching &ldquo;{presetSearch}&rdquo;</p>
            ) : null}
          </div>
        )}

        {/* Add manually */}
        <div className="bg-surface border border-primary/20 rounded-card p-4 flex flex-col gap-4 animate-slide-up hover:bg-primary/5 transition-colors" style={{ animationDelay: '150ms' }}>
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v8M8 12h8" />
            </svg>
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Add custom subscription
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <InputField
              label="Name"
              value={newName}
              onChange={setNewName}
              placeholder="e.g. Netflix"
            />
            <InputField
              label="Monthly cost"
              prefix="£"
              value={newMonthlyCost}
              onChange={(v) => {
                // Allow only digits and a single decimal point to prevent malformed inputs
                const cleaned = v.replace(/[^0-9.]/g, "");
                const parts = cleaned.split(".");
                if (parts.length > 2) {
                  // Multiple decimal points: keep only the first one
                  setNewMonthlyCost(parts[0] + "." + parts.slice(1).join(""));
                } else {
                  setNewMonthlyCost(cleaned);
                }
              }}
              placeholder="10.99"
            />
            <SelectField
              label="Category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as SubscriptionCategory)}
              options={Object.entries(CATEGORY_LABELS).map(([value, label]) => ({
                value,
                label,
              }))}
            />
            <InputField
              label="Last used date"
              type="date"
              value={newLastUsed}
              onChange={(v) => setNewLastUsed(v)}
              helper="Track when you last used this"
            />
          </div>
          <button
            onClick={handleAddManual}
            disabled={!newName.trim() || !newMonthlyCost}
            className="self-start text-sm px-4 py-2 rounded-full border border-primary text-primary hover:bg-primary hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Add subscription
          </button>
        </div>

        {/* Subscription cards */}
        {subscriptions.length === 0 ? (
          <div className="border border-dashed border-primary/30 rounded-card p-8 text-center">
            <p className="text-sm text-secondary">
              No subscriptions added yet. Add one above or pick from presets.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {subscriptions.map((sub) => {
              const daysSince = getDaysSinceLastUsed(sub.lastUsed);
              const isUnused = daysSince >= UNUSED_THRESHOLD_DAYS;
              return (
                <div
                  key={sub.id}
                  className={`rounded-card border p-4 flex items-center justify-between gap-4 transition-colors animate-slide-up hover:bg-primary/5 ${
                    isUnused
                      ? "border-amber-300 bg-amber-50"
                      : "border-primary/20 bg-surface"
                  }`}
                  style={{ animationDelay: `${200 + subscriptions.indexOf(sub) * 50}ms` }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`w-9 h-9 rounded-lg bg-gradient-to-br ${CATEGORY_ICONS[sub.category].color} flex items-center justify-center flex-shrink-0 shadow-sm`} aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d={CATEGORY_ICONS[sub.category].icon} />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-primary truncate">{sub.name}</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-secondary">{CATEGORY_LABELS[sub.category]}</span>
                        {isUnused ? (
                          <span className="text-xs font-medium text-amber-700">
                            Unused {daysSince} days
                          </span>
                        ) : (
                          <span className="text-xs text-green-700">
                            Last used {daysSince} days ago
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-base font-semibold text-primary tabular-nums">
                      £{sub.monthlyCost.toFixed(2)}
                      <span className="text-xs font-normal text-secondary">/mo</span>
                    </span>
                    <button
                      onClick={() => updateLastUsed(sub.id)}
                      title="Mark as used today"
                      className="text-xs px-2 py-1 rounded border border-primary/30 text-primary hover:bg-primary hover:text-white transition-colors"
                    >
                      Used
                    </button>
                    <button
                      onClick={() => removeSubscription(sub.id)}
                      aria-label={`Remove ${sub.name}`}
                      className="text-secondary hover:text-red-600 transition-colors p-1"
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

      {/* Results */}
      <div className="flex items-center gap-4 animate-fade-in-up" style={{ animationDelay: '240ms' }}>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        <span className="text-xs text-secondary/60 uppercase tracking-widest font-medium">Summary</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* Left: Category breakdown */}
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-2 animate-slide-up" style={{ animationDelay: '250ms' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
              <path d="M3 3v18h18" />
              <path d="M18 9l-5 5-4-4-3 3" />
            </svg>
            <h2 className="font-serif text-xl text-primary">Spending by Category</h2>
          </div>
          {(["streaming", "fitness", "news", "software", "gaming", "food", "other"] as SubscriptionCategory[]).map(
            (cat) => {
              const total = categoryTotals[cat] || 0;
              if (total === 0) return null;
              const pct = totalMonthly > 0 ? (total / totalMonthly) * 100 : 0;
              return (
                <div key={cat} className="flex flex-col gap-1.5 hover:bg-primary/5 p-3 -mx-3 rounded-xl transition-all duration-200 animate-slide-up hover:scale-[1.01]" style={{ animationDelay: `${300 + Object.keys(categoryTotals).indexOf(cat) * 50}ms` }}>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-medium text-primary">
                      <span className={`w-7 h-7 rounded-lg bg-gradient-to-br ${CATEGORY_ICONS[cat].color} flex items-center justify-center shadow-sm`} aria-hidden="true">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d={CATEGORY_ICONS[cat].icon} />
                        </svg>
                      </span>
                      {CATEGORY_LABELS[cat]}
                    </span>
                    <span className="text-sm font-semibold text-primary tabular-nums">
                      £{total.toFixed(2)}/mo
                    </span>
                  </div>
                  <div className="h-2 bg-primary/10 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r ${CATEGORY_ICONS[cat].color} rounded-full transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-secondary">{pct.toFixed(1)}% of total monthly spend</span>
                </div>
              );
            }
          )}
        </div>

        {/* Right: Summary cards */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-fade-in-up rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '100ms' }}>
          <ResultCard
            label="Monthly Spend"
            value={formatGBP(totalMonthly)}
            sublabel={Number.isFinite(totalMonthly) ? `£${totalMonthly.toFixed(0)}/mo — £${totalAnnual.toLocaleString()}/yr` : "Enter subscriptions above"}
            variant="primary"
          />
          </div>

          {unusedSubscriptions.length > 0 && (
            <div className="rounded-xl border border-amber-300/60 bg-gradient-to-br from-amber-50/50 to-orange-50/30 p-5 flex flex-col gap-3 animate-slide-up hover:border-amber-400 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '150ms' }}>
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600">
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-amber-800 font-medium">
                  Unused Subscriptions
                </p>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-amber-800">
                  {unusedSubscriptions.length} subscription{unusedSubscriptions.length > 1 ? "s" : ""} not used in 60+ days
                </span>
                <span className="text-sm font-bold text-amber-700 tabular-nums">
                  {formatGBP(potentialSavings)}/mo
                </span>
              </div>
              <div className="border-t border-amber-200 pt-2 flex items-start justify-between gap-3">
                <span className="text-xs text-amber-800">Potential annual savings</span>
                <span className="text-sm font-bold text-amber-700 tabular-nums">
                  {formatGBP(Math.round(potentialAnnualSavings))}/yr
                </span>
              </div>
              <ul className="flex flex-col gap-1 mt-1">
                {unusedSubscriptions.map((sub) => (
                  <li key={sub.id} className="flex items-center justify-between text-xs text-amber-700">
                    <span>{sub.name}</span>
                    <span className="tabular-nums">£{sub.monthlyCost.toFixed(2)}/mo</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-surface to-rose-50/20 p-5 flex flex-col gap-3 animate-slide-up hover:border-rose-500/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Summary</p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Total subscriptions</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {subscriptions.length}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total monthly</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(totalMonthly)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total annual</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(totalAnnual))}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}