"use client";

import { useState, useCallback } from "react";
import { InputField } from "@/components/ui/InputField";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

interface LifeEnergyInputs {
  hourlyRate: number;
  price: number;
}

const INITIAL: LifeEnergyInputs = {
  hourlyRate: 35,
  price: 15,
};

interface Preset {
  label: string;
  emoji: string;
  price: number;
}

const PRESETS: Preset[] = [
  { label: "Coffee", emoji: "☕", price: 5 },
  { label: "iPhone 15", emoji: "📱", price: 999 },
  { label: "Weekend trip", emoji: "✈️", price: 800 },
  { label: "Car down payment", emoji: "🚗", price: 5000 },
  { label: "Vacation", emoji: "🏖️", price: 3000 },
  { label: "Monthly rent", emoji: "🏠", price: 1500 },
  { label: "Gym membership", emoji: "💪", price: 50 },
  { label: "MacBook", emoji: "💻", price: 1999 },
];

function computeLifeHours(hourlyRate: number, price: number): number {
  if (hourlyRate <= 0) return 0;
  return price / hourlyRate;
}

function formatLifeHours(hours: number): string {
  if (hours < 1) {
    return `${(hours * 60).toFixed(0)} min`;
  }
  return `${hours.toFixed(1)} hrs`;
}

export function LifeEnergyCalculator() {
  const [inputs, setInputs] = useState<LifeEnergyInputs>(INITIAL);
  const [copied, setCopied] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);

  const update = useCallback((key: keyof LifeEnergyInputs, value: number) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
    setActivePreset(null);
  }, []);

  const lifeHours = computeLifeHours(inputs.hourlyRate, inputs.price);
  const workDays = lifeHours / (inputs.hourlyRate > 0 ? 8 : 1);
  const workWeeks = workDays / 5;

  const shareUrl = buildShareUrl("/tools/life-energy", {
    hourlyRate: inputs.hourlyRate,
    price: inputs.price,
  });

  const handleCopyShare = useCallback(async () => {
    const hoursLabel = lifeHours < 1
      ? `${(lifeHours * 60).toFixed(0)} minutes`
      : `${lifeHours.toFixed(1)} hours`;
    await copyToClipboard(
      `This $${inputs.price} purchase costs me ${hoursLabel} of my life at my real hourly rate (via @grindstack)`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [lifeHours, inputs.price]);

  const handlePreset = useCallback((preset: Preset) => {
    setInputs((prev) => ({ ...prev, price: preset.price }));
    setActivePreset(preset.label);
  }, []);

  const resultsSummary = inputs.hourlyRate > 0 && inputs.price > 0
    ? `${formatLifeHours(lifeHours)} of life energy (${workWeeks >= 1 ? `${workWeeks.toFixed(1)} work weeks` : workDays >= 1 ? `${workDays.toFixed(1)} work days` : `${(lifeHours * 60).toFixed(0)} minutes`}) for $${inputs.price} at $${inputs.hourlyRate}/hr`
    : "";

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-purple)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-purple)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-purple)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20 text-white">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Lifestyle</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Life Energy Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate the true energy cost of your decisions</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <div className="flex flex-col gap-5">
      <InputField
        label="Your real hourly rate"
        prefix="$"
        value={inputs.hourlyRate > 0 ? inputs.hourlyRate.toString() : ""}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("hourlyRate", Number(raw) || 0);
        }}
        helper={
          inputs.hourlyRate === 0
            ? "Enter your rate to see life hours"
            : `${formatCurrency(inputs.hourlyRate * 2080)}/yr if working 40h/week year-round`
        }
        placeholder="e.g. 35"
      />

      <InputField
        label="Price of item or service"
        prefix="$"
        value={inputs.price > 0 ? inputs.price.toString() : ""}
        onChange={(v) => {
          const raw = v.replace(/[^0-9.]/g, "");
          update("price", Number(raw) || 0);
        }}
        placeholder="e.g. 15"
      />

      {/* Quick presets */}
      <div className="flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)] font-medium">
          Quick presets
        </p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button type="button"
              key={preset.label}
              onClick={() => handlePreset(preset)}
              className={`inline-flex items-center gap-1.5 text-xs font-medium rounded-full px-3 py-1.5 border transition-all duration-150 ${
                activePreset === preset.label
                  ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-accent)]"
                  : "border-[var(--color-primary)]/30 text-[var(--color-text-secondary)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/50 hover:text-[var(--color-text-primary)]"
              }`}
            >
              <span role="img" aria-hidden="true">{preset.emoji}</span>
              <span>{preset.label}</span>
              <span className="opacity-60">{formatCurrency(preset.price)}</span>
            </button>
          ))}
        </div>
      </div>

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
          {copied ? "Copied!" : "Copy share text"}
        </button>
        {shareUrl && (
          <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">
            Shares via URL: {shareUrl}
          </p>
        )}
      </div>
    </div>
  );

  const right = (
    <div className="flex flex-col gap-4">
      {/* Screenshot-optimized hero result */}
      <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-6 text-center">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] mb-2">
          Hours of Your Life
        </p>
        <p className="font-serif text-5xl md:text-6xl text-[var(--color-text-primary)] leading-tight mb-3">
          {inputs.hourlyRate > 0 ? formatLifeHours(lifeHours) : "—"}
        </p>
        <p className="text-sm text-[var(--color-text-secondary)] mb-4">
          {inputs.hourlyRate > 0 && inputs.price > 0
            ? `${formatCurrency(inputs.price)} at ${formatCurrency(inputs.hourlyRate)}/hr`
            : "Enter rate and price to calculate"}
        </p>

        {/* Work days / weeks equivalent */}
        {inputs.hourlyRate > 0 && inputs.price > 0 && lifeHours > 0 && (
          <div className="border-t border-[var(--color-primary)]/10 pt-3 mt-1">
            <p className="text-xs text-[var(--color-text-secondary)] mb-1">
              Equivalent to
            </p>
            <p className="font-semibold text-sm text-[var(--color-text-primary)]">
              {workWeeks >= 1
                ? `${workWeeks.toFixed(1)} full work weeks`
                : workDays >= 1
                ? `${workDays.toFixed(1)} full work days`
                : `${(lifeHours * 60).toFixed(0)} minutes of work`}
            </p>
          </div>
        )}

        <p className="text-xs text-[var(--color-text-secondary)]/70 mt-3">
          via GrindStack
        </p>
      </div>

      {/* Comparison card */}
      {inputs.hourlyRate > 0 && inputs.price > 0 && lifeHours > 0 && (
        <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
            How Others Experience This
          </p>
          <div className="flex flex-col gap-2">
            {inputs.price <= 10 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-[var(--color-text-secondary)]">Avg American — coffee</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">~0.3 hrs</span>
              </div>
            )}
            {inputs.price >= 900 && inputs.price <= 1100 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-[var(--color-text-secondary)]">Avg American — flagship phone</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">~3 hrs</span>
              </div>
            )}
            {inputs.price >= 2500 && inputs.price <= 3500 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-[var(--color-text-secondary)]">Avg American — vacation</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">~1–2 wks</span>
              </div>
            )}
            {inputs.price >= 4000 && inputs.price <= 6000 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-[var(--color-text-secondary)]">Avg American — car down payment</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">~2–3 wks</span>
              </div>
            )}
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-[var(--color-text-secondary)]">Your life hours</span>
              <span className="text-sm font-bold text-[var(--color-accent)] tabular-nums">
                {formatLifeHours(lifeHours)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Share text preview */}
      {inputs.hourlyRate > 0 && inputs.price > 0 && lifeHours > 0 && (
        <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-4 flex flex-col gap-2">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
            Share Text Preview
          </p>
          <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
            {`"This $${inputs.price} purchase costs me ${formatLifeHours(lifeHours)} of my life at my real hourly rate (via @grindstack)"`}
          </p>
          <button type="button"
            onClick={handleCopyShare}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-accent)] hover:text-[var(--color-accent)]/80 transition-colors"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <rect x="1" y="3" width="7" height="8" rx="1" stroke="currentColor" strokeWidth="1.25"/>
              <path d="M4 3V2a1 1 0 011-1h5a1 1 0 011 1v7a1 1 0 01-1 1H9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
            </svg>
            {copied ? "Copied!" : "Copy to clipboard"}
          </button>
        </div>
      )}

      {/* Empty state prompt */}
      {inputs.hourlyRate === 0 && (
        <div className="rounded-2xl border border-[var(--color-primary)]/10 bg-[var(--color-surface)] p-5 text-center">
          <p className="text-sm text-[var(--color-text-secondary)]">
            Enter your real hourly rate above to see how many hours of your life this costs.
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      <CalculatorActions calculatorName="Life Energy Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
