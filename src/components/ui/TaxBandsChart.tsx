"use client";

import { formatGBP, TaxBandEntry } from "@/lib/uk-tax-engine";

export type { TaxBandEntry };

// Design system colors for tax bands (basic → higher → additional) — CSS variables for dark mode
const BAND_COLORS = [
  "var(--color-chart-band-basic)",      // basic rate — green
  "var(--color-chart-band-higher)",     // higher rate — primary
  "var(--color-chart-band-additional)", // additional rate — purple
  "var(--color-chart-band-top)",        // top rate — accent
  "var(--color-chart-band-intermediate)", // intermediate (Scotland) — amber
  "var(--color-chart-band-starter)",    // starter (Scotland) — light teal
];

interface TaxBandsChartProps {
  bands: TaxBandEntry[];
  taxableIncome: number;
  personalAllowance: number;
  country: string;
}

export function TaxBandsChart({ bands, taxableIncome, personalAllowance, country }: TaxBandsChartProps) {
  if (!bands || bands.length === 0 || taxableIncome <= 0) return null;

  // Build chart data — each band gets a segment
  // We show taxable income PER BAND (not cumulative)
  const chartData = bands.map((band, i) => ({
    name: band.band,
    rate: `${(band.rate * 100).toFixed(0)}%`,
    taxableInBand: band.taxableInBand,
    taxInBand: band.taxInBand,
    color: BAND_COLORS[i % BAND_COLORS.length],
  }));

  // Personal allowance "free" segment
  const allowancePct = personalAllowance > 0
    ? [{ name: "Personal Allowance", taxableInBand: personalAllowance, color: "var(--color-border)" as const }]
    : [];

  const tooltipFormatter = (value: number, name: string) => {
    if (name === "taxableInBand") return [formatGBP(Math.round(value)), "Income in band"];
    if (name === "taxInBand") return [formatGBP(Math.round(value)), "Tax on band"];
    return [value, name];
  };

  const tooltipLabelFormatter = (label: string, payload: Array<{ payload: { rate: string } }>) => {
    const rate = payload?.[0]?.payload?.rate;
    return `${label}${rate ? ` (${rate})` : ""}`;
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
        Tax Band Breakdown
      </p>

      {/* Stacked bar showing income distribution across bands */}
      <div className="h-8 rounded-full overflow-hidden flex" style={{ backgroundColor: "var(--color-border)" }}>
        {bands.map((band, i) => {
          const widthPct = taxableIncome > 0 ? (band.taxableInBand / taxableIncome) * 100 : 0;
          if (widthPct <= 0) return null;
          return (
            <div
              key={band.band}
              style={{
                width: `${widthPct}%`,
                backgroundColor: BAND_COLORS[i % BAND_COLORS.length],
              }}
              title={`${band.band}: ${formatGBP(Math.round(band.taxableInBand))} @ ${(band.rate * 100).toFixed(0)}%`}
            />
          );
        })}
      </div>

      {/* Band legend with income and tax */}
      <div className="flex flex-col gap-2">
        {bands.map((band, i) => (
          <div key={band.band} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: BAND_COLORS[i % BAND_COLORS.length] }}
              />
              <span className="text-xs text-[var(--color-text-secondary)]">{band.band}</span>
              <span className="text-xs text-[var(--color-text-secondary)]/60">@ {(band.rate * 100).toFixed(0)}%</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-[var(--color-text-secondary)] tabular-nums">
                {formatGBP(Math.round(band.taxableInBand))}
              </span>
              <span className="text-xs font-semibold text-[var(--color-text-primary)] tabular-nums w-20 text-right">
                -{formatGBP(Math.round(band.taxInBand))}
              </span>
            </div>
          </div>
        ))}
      </div>

      {personalAllowance > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-[var(--color-primary)]/10 pt-2">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: "var(--color-border)" }}
            />
            <span className="text-xs text-[var(--color-text-secondary)]">Personal Allowance</span>
            <span className="text-xs text-[var(--color-text-secondary)]/60">@ 0%</span>
          </div>
          <span className="text-xs text-[var(--color-text-secondary)] tabular-nums">
            {formatGBP(personalAllowance)}
          </span>
        </div>
      )}
    </div>
  );
}
