"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { SelectField } from "@/components/ui/SelectField";

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

// Average annual council tax by band (UK-wide approximations)
const BAND_RATES: Record<string, { annual: number; weekly: number; monthly: number }> = {
  A: { annual: 1517, weekly: 29, monthly: 126 },
  B: { annual: 1770, weekly: 34, monthly: 148 },
  C: { annual: 2024, weekly: 39, monthly: 169 },
  D: { annual: 2278, weekly: 44, monthly: 190 },
  E: { annual: 2786, weekly: 54, monthly: 232 },
  F: { annual: 3294, weekly: 63, monthly: 275 },
  G: { annual: 3802, weekly: 73, monthly: 317 },
  H: { annual: 4563, weekly: 88, monthly: 380 },
};

export function UkCouncilTaxCalculator() {
  const [band, setBand] = useState<string>("D");
  const [isSingleOccupier, setIsSingleOccupier] = useState(false);

  const baseAnnual = BAND_RATES[band]?.annual ?? 2278;
  const afterDiscount = isSingleOccupier ? baseAnnual * 0.75 : baseAnnual;
  const monthly = afterDiscount / 12;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <SelectField
            label="Council tax band"
            value={band}
            onChange={(e) => setBand(e.target.value)}
            options={Object.keys(BAND_RATES).map(b => ({ value: b, label: `Band ${b} (avg £${BAND_RATES[b].annual.toLocaleString()}/yr)` }))}
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-primary">Single occupier discount</span>
              <button
                onClick={() => setIsSingleOccupier(!isSingleOccupier)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${isSingleOccupier ? "bg-primary" : "bg-primary/20"}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${isSingleOccupier ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>
            <p className="text-xs text-secondary">
              {isSingleOccupier ? "25% discount applied — sole occupant pays 75% of bill" : "Full bill shown"}
            </p>
          </div>

          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Bands explained:</strong> Band A (lowest value, up to £40k) to Band H (£320k+). Your band is on your property listing from 1991. Check on gov.uk/council-tax-bands. These figures are UK averages — your actual bill varies by local authority.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Annual Council Tax"
            value={`£${Math.round(afterDiscount).toLocaleString()}`}
            sublabel={isSingleOccupier ? "25% single discount applied" : "Full bill"}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Band Comparison</p>
            {Object.entries(BAND_RATES).map(([b, rates]) => (
              <div key={b} className={`flex items-start justify-between gap-3 ${b === band ? "bg-primary/5 p-2 rounded" : ""}`}>
                <span className={`text-sm ${b === band ? "font-semibold text-primary" : "text-secondary"}`}>Band {b}</span>
                <span className={`text-sm ${b === band ? "font-semibold text-primary" : "text-secondary"} tabular-nums`}>
                  {formatGBP2(rates.monthly)}/mo ({formatGBP2(rates.weekly)}/wk)
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Payment Options</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly (×10 months)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(afterDiscount / 10)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly (×12 months)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(afterDiscount / 12)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
