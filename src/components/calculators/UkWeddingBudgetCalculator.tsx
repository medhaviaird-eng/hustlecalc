"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { clampNumber, validateCurrency } from "@/lib/validation";

type Region = "london" | "south_east" | "south_west" | "midlands" | "north" | "wales" | "scotland" | "northern_ireland";
type GuestTier = "intimate" | "small" | "medium" | "large" | "destination";

interface WeddingInputs {
  region: Region;
  guestCount: number;
  guestTier: GuestTier;
  customBudget: number;
  useRegionalAverage: boolean;
  inflationYears: number;
}

const INITIAL: WeddingInputs = {
  region: "south_east",
  guestCount: 80,
  guestTier: "medium",
  customBudget: 0,
  useRegionalAverage: true,
  inflationYears: 0,
};

const STORAGE_KEY = "uk-wedding-budget-calculator";

// Average wedding costs by region and size (2024-25 data from UK wedding surveys)
// Source: Marriage ceremonies data, Hitched/Brides surveys 2024
const REGIONAL_AVERAGES: Record<Region, Record<GuestTier, number>> = {
  london: {
    intimate: 15000,
    small: 22000,
    medium: 35000,
    large: 55000,
    destination: 70000,
  },
  south_east: {
    intimate: 12000,
    small: 18000,
    medium: 28000,
    large: 42000,
    destination: 55000,
  },
  south_west: {
    intimate: 10000,
    small: 15000,
    medium: 24000,
    large: 36000,
    destination: 48000,
  },
  midlands: {
    intimate: 9000,
    small: 14000,
    medium: 22000,
    large: 32000,
    destination: 42000,
  },
  north: {
    intimate: 8500,
    small: 13000,
    medium: 20000,
    large: 30000,
    destination: 40000,
  },
  wales: {
    intimate: 8000,
    small: 12000,
    medium: 19000,
    large: 28000,
    destination: 38000,
  },
  scotland: {
    intimate: 9000,
    small: 14000,
    medium: 21000,
    large: 31000,
    destination: 42000,
  },
  northern_ireland: {
    intimate: 7500,
    small: 11000,
    medium: 18000,
    large: 27000,
    destination: 36000,
  },
};

// Cost breakdown percentages by category (UK averages)
const CATEGORY_BREAKDOWN = {
  venue_catering: 0.42,    // Venue & catering: 42%
  photography: 0.10,       // Photography & videography: 10%
  dress_suit: 0.08,         // Dress, suit & alterations: 8%
  flowers: 0.05,           // Flowers & decorations: 5%
  entertainment: 0.06,     // Entertainment & music: 6%
  rings: 0.03,             // Wedding rings: 3%
  hair_makeup: 0.03,       // Hair & makeup: 3%
  stationery: 0.02,        // Invitations & stationery: 2%
  transport: 0.03,          // Transport: 3%
  cake: 0.02,              // Cake: 2%
  honeymoon: 0.08,         // Honeymoon: 8%
  other: 0.08,             // Favours, bon voyage, misc: 8%
};

const CATEGORY_LABELS: Record<keyof typeof CATEGORY_BREAKDOWN, string> = {
  venue_catering: "Venue & Catering",
  photography: "Photography & Video",
  dress_suit: "Dress, Suit & Alterations",
  flowers: "Flowers & Decorations",
  entertainment: "Entertainment & Music",
  rings: "Wedding Rings",
  hair_makeup: "Hair & Makeup",
  stationery: "Invitations & Stationery",
  transport: "Transport",
  cake: "Cake",
  honeymoon: "Honeymoon",
  other: "Favours & Miscellaneous",
};

const REGION_OPTIONS = [
  { value: "london", label: "London" },
  { value: "south_east", label: "South East England" },
  { value: "south_west", label: "South West England" },
  { value: "midlands", label: "Midlands" },
  { value: "north", label: "North of England" },
  { value: "wales", label: "Wales" },
  { value: "scotland", label: "Scotland" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

const GUEST_TIER_OPTIONS = [
  { value: "intimate", label: "Intimate (up to 30 guests)" },
  { value: "small", label: "Small (31-50 guests)" },
  { value: "medium", label: "Medium (51-100 guests)" },
  { value: "large", label: "Large (101-200 guests)" },
  { value: "destination", label: "Destination (200+ guests)" },
];

const REGION_DESCRIPTIONS: Record<Region, string> = {
  london: "Average cost highest in the UK, with premium venue and supplier rates",
  south_east: "Above-average costs, especially in commuter belt areas",
  south_west: "Popular for rural and barn weddings; moderate costs",
  midlands: "Competitive pricing with good venue variety",
  north: "Most affordable region for weddings in England",
  wales: "Good value with stunning countryside and castle venues",
  scotland: "Unique blend of traditional and modern venues; moderate costs",
  northern_ireland: "Generally the most affordable option in the UK",
};

// Per-head catering estimates by tier (includes canapes, wedding breakfast, evening food)
const CATERING_PER_HEAD: Record<GuestTier, number> = {
  intimate: 120,
  small: 100,
  medium: 85,
  large: 75,
  destination: 95,
};

export function UkWeddingBudgetCalculator() {
  const [inputs, setInputs] = useState<WeddingInputs>(INITIAL);
  const [advanced, setAdvanced] = useState(false);

  const setField = <K extends keyof WeddingInputs>(key: K, value: WeddingInputs[K]) => {
    setInputs((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "useRegionalAverage" && value === true) {
        next.customBudget = 0;
      }
      return next;
    });
  };

  // Calculate total budget
  const totalBudget = useMemo(() => {
    if (inputs.useRegionalAverage) {
      const regionalAvg = REGIONAL_AVERAGES[inputs.region][inputs.guestTier];
      // Adjust for actual guest count if it differs from typical tier
      const tierGuestMidpoint: Record<GuestTier, number> = {
        intimate: 20,
        small: 40,
        medium: 75,
        large: 150,
        destination: 250,
      };
      const midpoint = tierGuestMidpoint[inputs.guestTier];
      const guestRatio = Math.min(Math.max(inputs.guestCount / midpoint, 0.5), 2.0);
      const adjusted = regionalAvg * guestRatio;
      // Apply inflation
      const inflationMultiplier = Math.pow(1 + 0.04, inputs.inflationYears);
      return Math.round(adjusted * inflationMultiplier);
    } else {
      const inflationMultiplier = Math.pow(1 + 0.04, inputs.inflationYears);
      return Math.round(inputs.customBudget * inflationMultiplier);
    }
  }, [inputs]);

  // Calculate per-guest cost
  const perGuestCost = useMemo(() => {
    if (inputs.guestCount <= 0) return 0;
    return Math.round(totalBudget / inputs.guestCount);
  }, [totalBudget, inputs.guestCount]);

  // Calculate category breakdown
  const categoryBreakdown = useMemo(() => {
    const entries = (Object.keys(CATEGORY_BREAKDOWN) as (keyof typeof CATEGORY_BREAKDOWN)[]).map((key) => ({
      key,
      label: CATEGORY_LABELS[key],
      amount: Math.round(totalBudget * CATEGORY_BREAKDOWN[key]),
      percentage: CATEGORY_BREAKDOWN[key] * 100,
    }));
    // Sort by amount descending
    return entries.sort((a, b) => b.amount - a.amount);
  }, [totalBudget]);

  // Find cheapest and most expensive categories
  const cheapestCategory = categoryBreakdown[categoryBreakdown.length - 1];
  const mostExpensiveCategory = categoryBreakdown[0];

  // Calculate UK average comparison
  const ukAverage = 20600; // UK average wedding cost 2024
  const budgetVsUkAverage = totalBudget - ukAverage;
  const percentageVsUkAverage = ((totalBudget - ukAverage) / ukAverage) * 100;

  // Monthly savings target if saving for 2 years
  const savingsMonths = 24;
  const monthlySavingsNeeded = Math.round(totalBudget / savingsMonths);

  // Validate inputs
  const safeGuestCount = clampNumber(inputs.guestCount, 2, 500);
  const safeCustomBudget = clampNumber(inputs.customBudget, 1000, 500000);

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-yellow-500/10 border border-primary/15 p-6 animate-fade-in-up">
        <div className="absolute -top-6 -right-6 w-28 h-28 bg-yellow-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-primary/10 rounded-full blur-2xl" />
        <div className="relative">
          <p className="text-xs uppercase tracking-widest text-secondary mb-2">Wedding Planning</p>
          <h2 className="font-serif text-2xl text-primary mb-2">UK Wedding Budget Calculator</h2>
          <p className="text-sm text-secondary leading-relaxed">
            Estimate your wedding costs based on region and guest count, with a detailed breakdown by category. See how your budget compares to UK averages.
          </p>
        </div>
      </div>

      {/* Input Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Region */}
        <SelectField
          label="Wedding Region"
          value={inputs.region}
          onChange={(e) => setField("region", e.target.value as Region)}
          options={REGION_OPTIONS}
          helper={REGION_DESCRIPTIONS[inputs.region]}
        />

        {/* Guest Tier */}
        <SelectField
          label="Wedding Size"
          value={inputs.guestTier}
          onChange={(e) => setField("guestTier", e.target.value as GuestTier)}
          options={GUEST_TIER_OPTIONS}
          helper="Select the tier that matches your expected guest count"
        />

        {/* Guest Count Slider */}
        <SliderInput
          label="Number of Guests"
          value={safeGuestCount}
          onChange={(v) => setField("guestCount", v)}
          min={2}
          max={300}
          step={1}
          formatValue={(v) => `${v} guests`}
        />

        {/* Inflation Years */}
        <SliderInput
          label="Years Until Wedding"
          value={inputs.inflationYears}
          onChange={(v) => setField("inflationYears", v)}
          min={0}
          max={10}
          step={1}
          formatValue={(v) => `${v} ${v === 1 ? "year" : "years"}`}
          helper="Wedding costs typically rise ~4% per year"
        />
      </div>

      {/* Budget Mode Toggle */}
      <div className="flex flex-col gap-3">
        <div className="flex gap-4">
          <button
            onClick={() => setField("useRegionalAverage", true)}
            className={`flex-1 rounded-xl border p-4 text-left transition-all duration-200 ${
              inputs.useRegionalAverage
                ? "border-primary/40 bg-primary/5"
                : "border-primary/20 bg-surface hover:border-primary/30"
            }`}
          >
            <p className="text-sm font-semibold text-primary mb-0.5">Use Regional Average</p>
            <p className="text-xs text-secondary">Estimate based on {REGION_OPTIONS.find(r => r.value === inputs.region)?.label} averages</p>
          </button>
          <button
            onClick={() => setField("useRegionalAverage", false)}
            className={`flex-1 rounded-xl border p-4 text-left transition-all duration-200 ${
              !inputs.useRegionalAverage
                ? "border-primary/40 bg-primary/5"
                : "border-primary/20 bg-surface hover:border-primary/30"
            }`}
          >
            <p className="text-sm font-semibold text-primary mb-0.5">Set Custom Budget</p>
            <p className="text-xs text-secondary">Enter your exact budget amount</p>
          </button>
        </div>

        {!inputs.useRegionalAverage && (
          <InputField
            label="Total Wedding Budget"
            prefix="£"
            value={String(inputs.customBudget)}
            onChange={(v) => {
              const raw = String(v).replace(/[^0-9]/g, "");
              setField("customBudget", validateCurrency(Number(raw) || 0, 500000));
            }}
            min={1000}
            max={500000}
            helper="Enter your total wedding budget in pounds"
          />
        )}
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-5 shadow-lg shadow-primary/15 hover:shadow-xl hover:shadow-primary/20 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '50ms' }}>
          <ResultCard
            label="Total Budget"
            value={formatGBP(totalBudget)}
            sublabel="estimated total cost"
            variant="primary"
          />
        </div>
        <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-5 shadow-lg shadow-primary/15 hover:shadow-xl hover:shadow-primary/20 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '100ms' }}>
          <ResultCard
            label="Per Guest"
            value={formatGBP(perGuestCost)}
            sublabel={`${safeGuestCount} guests`}
            variant="primary"
          />
        </div>
        <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-accent via-amber-600/90 to-amber-500/90 p-5 shadow-lg shadow-accent/15 hover:shadow-xl hover:shadow-accent/20 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '150ms' }}>
          <ResultCard
            label="Monthly Savings"
            value={formatGBP(monthlySavingsNeeded)}
            sublabel="over 24 months"
            variant="accent"
          />
        </div>
        <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-surface to-primary/5 border border-primary/20 p-5 hover:border-primary/30 hover:shadow-lg hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '200ms' }}>
          <ResultCard
            label="vs UK Average"
            value={budgetVsUkAverage >= 0 ? `+${formatGBP2(budgetVsUkAverage)}` : formatGBP2(budgetVsUkAverage)}
            sublabel={budgetVsUkAverage >= 0 ? `${percentageVsUkAverage.toFixed(0)}% above average` : `${Math.abs(percentageVsUkAverage).toFixed(0)}% below average`}
            variant="neutral"
          />
        </div>
      </div>

      {/* Cost Breakdown */}
      <div className="flex flex-col gap-4">
        <h3 className="font-serif text-xl text-primary">Cost Breakdown by Category</h3>
        <p className="text-sm text-secondary -mt-2">
          Estimated allocation based on UK average spending patterns — adjust the total budget to see how categories scale.
        </p>

        <div className="flex flex-col gap-3">
          {categoryBreakdown.map(({ key, label, amount, percentage }) => {
            const barWidth = percentage;
            return (
              <div key={key} className="flex flex-col gap-1.5 p-3 rounded-xl hover:bg-primary/5 transition-colors">
                <div className="flex justify-between items-baseline">
                  <span className="text-sm font-medium text-primary">{label}</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold text-primary">{formatGBP(amount)}</span>
                    <span className="text-xs text-secondary">{percentage.toFixed(0)}%</span>
                  </div>
                </div>
                <div className="h-2.5 bg-primary/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-primary/70 rounded-full transition-all duration-500"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Key Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-surface to-rose-50/30 p-5 hover:border-rose-500/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
          <h4 className="text-sm font-semibold text-primary mb-2">Largest Expense</h4>
          <p className="text-sm text-secondary leading-relaxed">
            <span className="font-semibold text-primary">{mostExpensiveCategory.label}</span> typically accounts for{" "}
            <span className="font-semibold">{formatGBP(mostExpensiveCategory.amount)}</span> (
            {mostExpensiveCategory.percentage.toFixed(0)}% of your budget). Consider negotiating with suppliers in this category or choosing a package deal.
          </p>
        </div>
        <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-surface to-emerald-50/30 p-5 hover:border-emerald-500/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
          <h4 className="text-sm font-semibold text-primary mb-2">Smallest Expense</h4>
          <p className="text-sm text-secondary leading-relaxed">
            <span className="font-semibold text-primary">{cheapestCategory.label}</span> is typically the smallest category at{" "}
            <span className="font-semibold">{formatGBP(cheapestCategory.amount)}</span> (
            {cheapestCategory.percentage.toFixed(0)}%). Easy wins here include digital invitations and a small cake.
          </p>
        </div>
      </div>

      {/* Regional Comparison */}
      <div className="flex flex-col gap-4">
        <h3 className="font-serif text-xl text-primary">Regional Cost Comparison</h3>
        <p className="text-sm text-secondary -mt-2">
          How your estimated budget compares across UK regions for a {GUEST_TIER_OPTIONS.find(t => t.value === inputs.guestTier)?.label.toLowerCase()} wedding.
        </p>
        <div className="flex flex-col gap-2">
          {(Object.keys(REGIONAL_AVERAGES) as Region[]).map((region) => {
            const regionalBudget = Math.round(
              REGIONAL_AVERAGES[region][inputs.guestTier] *
              Math.min(Math.max(inputs.guestCount / ({ intimate: 20, small: 40, medium: 75, large: 150, destination: 250 }[inputs.guestTier]), 0.5), 2.0)
            );
            const diff = totalBudget - regionalBudget;
            const isCurrent = region === inputs.region;
            return (
              <div
                key={region}
                className={`flex items-center justify-between p-3 rounded-xl border transition-all duration-200 hover:scale-[1.01] ${
                  isCurrent ? "border-primary/40 bg-gradient-to-br from-primary/10 to-primary/5 shadow-sm" : "border-primary/15 bg-surface hover:border-primary/25 hover:bg-primary/5"
                }`}
              >
                <span className={`text-sm font-medium ${isCurrent ? "text-primary" : "text-secondary"}`}>
                  {REGION_OPTIONS.find(r => r.value === region)?.label}
                  {isCurrent && " (your region)"}
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-primary">{formatGBP(regionalBudget)}</span>
                  {!isCurrent && (
                    <span className={`text-xs font-medium ${diff > 0 ? "text-green-600" : "text-red-600"}`}>
                      {diff > 0 ? `+${formatGBP2(diff)}` : formatGBP2(diff)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Saving Tips */}
      <div className="flex flex-col gap-3">
        <h3 className="font-serif text-xl text-primary">Ways to Reduce Costs</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { tip: "Consider a weekday or Sunday wedding", saving: "20-30% off venue fees" },
            { tip: "Choose an all-inclusive venue", saving: "Bundled suppliers often work out cheaper" },
            { tip: "Limit the evening buffet guest list", saving: "Fewer guests = lower catering costs" },
            { tip: "Book suppliers early", saving: "Early-bird discounts can reach 10-15%" },
            { tip: "Consider a winter wedding", saving: "January-March typically 30-40% cheaper" },
            { tip: "Digital invitations and RSVPs", saving: "Save £200-500 on stationery" },
          ].map(({ tip, saving }) => (
            <div key={tip} className="flex items-start gap-3 p-3 rounded-xl border border-primary/15 bg-gradient-to-br from-surface to-accent/5 hover:border-accent/40 hover:shadow-lg hover:scale-[1.02] transition-all duration-200">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-accent to-amber-500 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 5l2 2 4-4" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-primary">{tip}</p>
                <p className="text-xs text-secondary">{saving}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Catering Cost Indicator */}
      <div className="rounded-xl border border-accent/30 bg-accent/5 p-5">
        <h4 className="text-sm font-semibold text-primary mb-2">Catering Cost Estimate</h4>
        <p className="text-sm text-secondary leading-relaxed">
          Based on {safeGuestCount} guests at approximately{" "}
          <span className="font-semibold text-primary">{formatGBP(CATERING_PER_HEAD[inputs.guestTier])} per head</span>, your catering bill
          alone is likely to be around{" "}
          <span className="font-semibold text-primary">{formatGBP(CATERING_PER_HEAD[inputs.guestTier] * safeGuestCount)}</span>.
          This is included in your venue and catering budget allocation.
        </p>
      </div>

      <p className="text-xs text-secondary/70 text-center">
        Estimates based on UK wedding survey data 2024-25. Actual costs vary significantly by supplier, seasonality, and personal choices. Always obtain multiple quotes before committing.
      </p>
    </div>
  );
}
