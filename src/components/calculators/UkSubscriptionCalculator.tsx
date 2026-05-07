"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";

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

const CATEGORY_EMOJIS: Record<SubscriptionCategory, string> = {
  streaming: "🎬",
  fitness: "💪",
  news: "📰",
  software: "💻",
  gaming: "🎮",
  food: "🍔",
  other: "📦",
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
    addSubscription({
      name: newName.trim(),
      monthlyCost: Number(newMonthlyCost),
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
      {/* Subscription list */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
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
          <div className="bg-surface border border-primary/20 rounded-card p-4 flex flex-col gap-4">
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
                    <span>{CATEGORY_EMOJIS[preset.category]}</span>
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
        <div className="bg-surface border border-primary/20 rounded-card p-4 flex flex-col gap-4">
          <p className="text-xs uppercase tracking-wider text-primary font-medium">
            Add custom subscription
          </p>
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
                const raw = v.replace(/[^0-9.]/g, "");
                setNewMonthlyCost(raw);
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
                  className={`rounded-card border p-4 flex items-center justify-between gap-4 transition-colors ${
                    isUnused
                      ? "border-amber-300 bg-amber-50"
                      : "border-primary/20 bg-surface"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xl flex-shrink-0" aria-hidden="true">
                      {CATEGORY_EMOJIS[sub.category]}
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
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* Left: Category breakdown */}
        <div className="flex flex-col gap-5">
          <h2 className="font-serif text-xl text-primary">Spending by Category</h2>
          {(["streaming", "fitness", "news", "software", "gaming", "food", "other"] as SubscriptionCategory[]).map(
            (cat) => {
              const total = categoryTotals[cat] || 0;
              if (total === 0) return null;
              const pct = totalMonthly > 0 ? (total / totalMonthly) * 100 : 0;
              return (
                <div key={cat} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-medium text-primary">
                      <span aria-hidden="true">{CATEGORY_EMOJIS[cat]}</span>
                      {CATEGORY_LABELS[cat]}
                    </span>
                    <span className="text-sm font-semibold text-primary tabular-nums">
                      £{total.toFixed(2)}/mo
                    </span>
                  </div>
                  <div className="h-2 bg-primary/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-300"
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
          <ResultCard
            label="Monthly Spend"
            value={formatGBP(totalMonthly)}
            sublabel={`£${(totalAnnual / 12).toFixed(0)}/mo — £${totalAnnual.toLocaleString()}/yr`}
            variant="primary"
          />

          {unusedSubscriptions.length > 0 && (
            <div className="rounded-card border border-amber-300 bg-amber-50 p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <span className="text-amber-600 text-lg" aria-hidden="true">⚠️</span>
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

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Summary</p>
            <div className="flex items-start justify-between gap-3">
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