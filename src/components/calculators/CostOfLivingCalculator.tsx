"use client";

import { useState, useCallback } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency, formatNumber } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

interface CostOfLivingState {
  currentIncome: number;
  currentCity: string;
  targetCity: string;
  lifestyle: "frugal" | "moderate" | "comfortable" | "luxury";
}

const INITIAL: CostOfLivingState = {
  currentIncome: 65000,
  currentCity: "chicago",
  targetCity: "austin",
  lifestyle: "moderate",
};

export const CITY_DATA: Record<string, { label: string; index: number }> = {
  newyork:     { label: "New York, NY",      index: 130 },
  sf:          { label: "San Francisco, CA",  index: 135 },
  la:          { label: "Los Angeles, CA",   index: 120 },
  seattle:     { label: "Seattle, WA",       index: 115 },
  boston:      { label: "Boston, MA",        index: 118 },
  chicago:     { label: "Chicago, IL",       index: 100 },
  austin:      { label: "Austin, TX",         index: 98  },
  denver:      { label: "Denver, CO",        index: 108 },
  miami:       { label: "Miami, FL",         index: 115 },
  atlanta:     { label: "Atlanta, GA",       index: 95  },
  portland:    { label: "Portland, OR",     index: 108 },
  minneapolis: { label: "Minneapolis, MN",  index: 102 },
  phoenix:     { label: "Phoenix, AZ",       index: 96  },
  charlotte:    { label: "Charlotte, NC",    index: 94  },
  nashville:   { label: "Nashville, TN",     index: 97  },
  dallas:      { label: "Dallas, TX",        index: 97  },
  tampa:       { label: "Tampa, FL",        index: 93  },
  lasvegas:    { label: "Las Vegas, NV",    index: 92  },
  slc:         { label: "Salt Lake City, UT",index: 98  },
  pittsburgh:  { label: "Pittsburgh, PA",   index: 91  },
};

const LIFESTYLE_OPTIONS: { value: CostOfLivingState["lifestyle"]; label: string }[] = [
  { value: "frugal",     label: "Frugal / Careful" },
  { value: "moderate",   label: "Moderate / Comfortable" },
  { value: "comfortable", label: "Comfortable / Extra" },
  { value: "luxury",     label: "High-end / Luxury" },
];

const LIFESTYLE_MULTIPLIERS: Record<CostOfLivingState["lifestyle"], number> = {
  frugal: 0.85,
  moderate: 1.0,
  comfortable: 1.2,
  luxury: 1.5,
};

// Category multipliers relative to overall cost index
const CATEGORY_MULTIPLIERS = {
  housing:       1.15,
  food:          0.88,
  transportation: 0.90,
  healthcare:    0.82,
  entertainment: 0.95,
};

interface CategoryBreakdown {
  category: string;
  icon: string;
  currentCost: number;
  targetCost: number;
  delta: number;
  deltaPercent: number;
}

function computeCategoryBreakdown(
  currentIncome: number,
  currentIndex: number,
  targetIndex: number,
  lifestyle: CostOfLivingState["lifestyle"]
): CategoryBreakdown[] {
  const lifestyleMult = LIFESTYLE_MULTIPLIERS[lifestyle];
  const baseAnnual = currentIncome * lifestyleMult;

  // Each category represents a portion of annual spending
  // Using typical household budget allocations
  const categoryAllocations: Record<keyof typeof CATEGORY_MULTIPLIERS, number> = {
    housing: 0.35,
    food: 0.20,
    transportation: 0.15,
    healthcare: 0.10,
    entertainment: 0.20,
  };

  const categories: { key: keyof typeof CATEGORY_MULTIPLIERS; label: string; icon: string }[] = [
    { key: "housing",        label: "Housing",        icon: "🏠" },
    { key: "food",           label: "Food & Groceries", icon: "🍽" },
    { key: "transportation", label: "Transportation",  icon: "🚗" },
    { key: "healthcare",    label: "Healthcare",      icon: "🏥" },
    { key: "entertainment", label: "Entertainment",   icon: "🎭" },
  ];

  return categories.map(({ key, label, icon }) => {
    const alloc = categoryAllocations[key];
    const catMult = CATEGORY_MULTIPLIERS[key];

    // Category cost: base annual × allocation × city's category-adjusted index
    // Base for current city: index-adjusted cost of category
    const currentCatAnnual = baseAnnual * alloc;
    const targetCatAnnual = baseAnnual * alloc * (targetIndex / currentIndex);

    // Apply category-specific adjustment (housing in NYC is more expensive than food)
    const currentAdjusted = currentCatAnnual * (currentIndex / 100) * catMult;
    const targetAdjusted = targetCatAnnual * (targetIndex / 100) * catMult;

    const delta = targetAdjusted - currentAdjusted;
    const deltaPercent = currentAdjusted > 0 ? (delta / currentAdjusted) * 100 : 0;

    return {
      category: label,
      icon,
      currentCost: currentAdjusted,
      targetCost: targetAdjusted,
      delta,
      deltaPercent,
    };
  });
}

export function CostOfLivingCalculator() {
  const [inputs, setInputs] = useState<CostOfLivingState>(INITIAL);

  const update = useCallback(<K extends keyof CostOfLivingState>(
    key: K,
    value: CostOfLivingState[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  const { currentIncome, currentCity, targetCity, lifestyle } = inputs;

  const currentCityData = CITY_DATA[currentCity];
  const targetCityData = CITY_DATA[targetCity];

  const costRatio = targetCityData.index / currentCityData.index;
  const equivalentIncome = currentIncome * costRatio;
  const lifestyleMult = LIFESTYLE_MULTIPLIERS[lifestyle];
  const adjustedIncome = equivalentIncome * lifestyleMult;

  const incomeDelta = adjustedIncome - currentIncome;
  const isRicher = incomeDelta > 0; // positive delta = need more income = target is more expensive

  // Relative cost difference in %
  const relativeDiff = ((costRatio - 1) * 100);

  const categories = computeCategoryBreakdown(
    currentIncome,
    currentCityData.index,
    targetCityData.index,
    lifestyle
  );

  const shareUrl = buildShareUrl("/tools/cost-of-living", {
    currentIncome: inputs.currentIncome,
    currentCity: inputs.currentCity,
    targetCity: inputs.targetCity,
    lifestyle: inputs.lifestyle,
  });

  const handleCopyShare = useCallback(async () => {
    await copyToClipboard(
      `To maintain my lifestyle in ${targetCityData.label}, I'd need ${formatCurrency(adjustedIncome)}/yr — via GrindStack`
    );
  }, [adjustedIncome, targetCityData.label]);

  const cityOptions = Object.entries(CITY_DATA).map(([value, data]) => ({
    value,
    label: data.label,
  }));

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20 text-white">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M9 22V12h6v10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Expenses</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Cost of Living Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Compare the true cost of living between cities</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <div className="flex flex-col gap-7">
      <InputField
        label="Current annual income"
        prefix="$"
        value={currentIncome.toString()}
        onChange={(v) => { const raw = v.replace(/[^0-9.]/g, ""); update("currentIncome", Number(raw) || 0); }}
        helper="Your current gross annual income before taxes"
      />

      <SelectField
        label="Current city"
        options={cityOptions}
        value={currentCity}
        onChange={(e) => update("currentCity", e.target.value as keyof typeof CITY_DATA)}
        helper={`Cost index: ${currentCityData.index} (${currentCityData.index === 100 ? "baseline" : `${currentCityData.index - 100 > 0 ? "+" : ""}${currentCityData.index - 100}% vs baseline)`}`}
      />

      <SelectField
        label="Target city"
        options={cityOptions}
        value={targetCity}
        onChange={(e) => update("targetCity", e.target.value as keyof typeof CITY_DATA)}
        helper={`Cost index: ${targetCityData.index} (${targetCityData.index === 100 ? "baseline" : `${targetCityData.index - 100 > 0 ? "+" : ""}${targetCityData.index - 100}% vs baseline)`}`}
      />

      <SelectField
        label="Lifestyle"
        options={LIFESTYLE_OPTIONS}
        value={lifestyle}
        onChange={(e) => update("lifestyle", e.target.value as CostOfLivingState["lifestyle"])}
        helper="Adjusts spending assumptions per category"
      />

      {/* Share button */}
      <div className="pt-2">
        <button type="button"
          onClick={handleCopyShare}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)] border border-[var(--color-primary)]/30 rounded-full px-4 py-2 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/5 transition-all duration-200"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M10 4L6 8M6 8L10 12M6 8H2a1 1 0 01-1-1V3a1 1 0 011-1h9a1 1 0 011 1v4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Share results
        </button>
        {shareUrl && (
          <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">
            Shares all inputs via URL
          </p>
        )}
      </div>
    </div>
  );

  const right = (
    <div className="flex flex-col gap-4">
      {/* Equivalent income needed — primary */}
      <ResultCard
        label="Equivalent Income Needed"
        value={formatCurrency(adjustedIncome)}
        sublabel={`in ${targetCityData.label} to maintain your ${lifestyle} lifestyle`}
        variant="primary"
      />

      {/* Cost difference */}
      <ResultCard
        label={isRicher ? " You'd Need" : " You'd Save"}
        value={isRicher ? `+${formatCurrency(incomeDelta)}/yr` : formatCurrency(Math.abs(incomeDelta))}
        sublabel={
          isRicher
            ? `${targetCityData.label} is ${Math.abs(relativeDiff).toFixed(0)}% more expensive than ${currentCityData.label}`
            : `${targetCityData.label} is ${Math.abs(relativeDiff).toFixed(0)}% cheaper than ${currentCityData.label}`
        }
        variant={isRicher ? "accent" : "neutral"}
      />

      {/* Where you're richer / poorer */}
      <div
        className={`rounded-card border p-5 flex flex-col gap-2 ${
          isRicher
            ? "border-[var(--color-error)]/20 bg-[var(--color-error)]/5"
            : "border-[var(--color-success)]/20 bg-[var(--color-success)]/5"
        }`}
      >
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Bottom Line
        </p>
        {isRicher ? (
          <p className="text-sm text-[var(--color-text-primary)] leading-relaxed">
            Moving to{" "}
            <span className="font-semibold">{targetCityData.label}</span> would require you to
            earn <span className="font-semibold">{formatCurrency(adjustedIncome)}</span> to
            match your current{" "}
            <span className="font-semibold">{formatCurrency(currentIncome)}</span> purchasing
            power — an extra{" "}
            <span className="font-semibold text-[var(--color-error)]">{formatCurrency(incomeDelta)}/yr</span>.
          </p>
        ) : (
          <p className="text-sm text-[var(--color-text-primary)] leading-relaxed">
            <span className="font-semibold">{targetCityData.label}</span> is{" "}
            <span className="font-semibold text-[var(--color-success)]">{Math.abs(relativeDiff).toFixed(0)}% cheaper</span>{" "}
            than {currentCityData.label}. Your{" "}
            <span className="font-semibold">{formatCurrency(currentIncome)}</span> goes
            further — you&apos;d need{" "}
            <span className="font-semibold text-[var(--color-success)]">{formatCurrency(adjustedIncome)}</span>{" "}
            equivalent, saving{" "}
            <span className="font-semibold text-[var(--color-success)]">{formatCurrency(Math.abs(incomeDelta))}/yr</span>.
          </p>
        )}
      </div>

      {/* Category breakdown */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Cost Breakdown by Category
        </p>

        <div className="flex flex-col gap-1">
          <div className="grid grid-cols-2 sm:grid-cols-3 mb-1">
            <span className="text-xs text-[var(--color-text-secondary)] col-span-1">Category</span>
            <span className="text-xs text-[var(--color-text-secondary)] text-right col-span-1">
              {currentCityData.label.split(",")[0]}
            </span>
            <span className="text-xs text-[var(--color-text-secondary)] text-right col-span-1">
              {targetCityData.label.split(",")[0]}
            </span>
          </div>

          {categories.map((cat, i) => (
            <div key={cat.category}>
              <div className="grid grid-cols-2 sm:grid-cols-3 py-2 items-center">
                <div className="flex items-center gap-2 col-span-1">
                  <span className="text-sm" aria-hidden="true">{cat.icon}</span>
                  <span className="text-sm text-[var(--color-text-primary)] font-medium">{cat.category}</span>
                </div>
                <span className="text-sm text-[var(--color-text-secondary)] text-right tabular-nums col-span-1">
                  {formatCurrency(cat.currentCost)}
                </span>
                <span className="text-sm text-right tabular-nums col-span-1">
                  <span className={cat.delta > 0 ? "text-[var(--color-error)] font-semibold" : cat.delta < 0 ? "text-[var(--color-success)] font-semibold" : "text-[var(--color-text-secondary)]"}>
                    {formatCurrency(cat.targetCost)}
                  </span>
                </span>
              </div>

              {/* Delta bar */}
              <div className="grid grid-cols-2 sm:grid-cols-3 items-center gap-2 mb-1">
                <div />
                <div className="relative h-1.5 bg-[var(--color-primary)]/10 rounded-full overflow-hidden col-span-2">
                  {cat.delta !== 0 && (
                    <div
                      className={`absolute top-0 h-full rounded-full ${cat.delta > 0 ? "bg-[var(--color-error)]/60" : "bg-[var(--color-success)]/60"}`}
                      style={{
                        left: cat.delta < 0 ? "50%" : "50%",
                        width: `${Math.min(Math.abs(cat.deltaPercent) / 2, 50)}%`,
                        transformOrigin: "left",
                        transform: cat.delta > 0 ? "scaleX(1)" : "scaleX(-1)",
                      }}
                    />
                  )}
                </div>
              </div>

              {i < categories.length - 1 && (
                <div className="border-t border-[var(--color-primary)]/5" />
              )}
            </div>
          ))}
        </div>

        <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-center justify-between">
          <span className="text-xs text-[var(--color-text-secondary)]">Annual delta</span>
          <span className={`text-sm font-bold tabular-nums ${incomeDelta > 0 ? "text-[var(--color-error)]" : "text-[var(--color-success)]"}`}>
            {incomeDelta > 0 ? "+" : ""}{formatCurrency(
              categories.reduce((sum, c) => sum + c.delta, 0)
            )}
          </span>
        </div>
      </div>

      {/* City index comparison */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-4 flex flex-col gap-2">
        <p className="text-xs text-[var(--color-text-secondary)] font-medium">Cost Index Reference</p>
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-1 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--color-text-secondary)]">{currentCityData.label}</span>
              <span className="text-xs font-bold text-[var(--color-text-primary)]">{currentCityData.index}</span>
            </div>
            <div className="relative h-2 bg-[var(--color-primary)]/10 rounded-full overflow-hidden">
              <div
                className="absolute top-0 left-0 h-full bg-[var(--color-primary)]/40 rounded-full"
                style={{ width: `${(currentCityData.index / 140) * 100}%` }}
              />
            </div>
          </div>
          <span className="text-xs text-[var(--color-text-secondary)] mx-2">→</span>
          <div className="flex flex-col gap-1 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--color-text-secondary)]">{targetCityData.label}</span>
              <span className="text-xs font-bold text-[var(--color-text-primary)]">{targetCityData.index}</span>
            </div>
            <div className="relative h-2 bg-[var(--color-primary)]/10 rounded-full overflow-hidden">
              <div
                className="absolute top-0 left-0 h-full bg-[var(--color-accent)]/60 rounded-full"
                style={{ width: `${(targetCityData.index / 140) * 100}%` }}
              />
            </div>
          </div>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Chicago baseline = 100. Range: {Math.min(...Object.values(CITY_DATA).map(c => c.index))}–{Math.max(...Object.values(CITY_DATA).map(c => c.index))}
        </p>
      </div>
    </div>
  );

  const resultsSummary = `${formatCurrency(adjustedIncome)} equivalent needed in ${targetCityData.label}`;

  return (
    <>
      <CalculatorActions calculatorName="Cost of Living Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
