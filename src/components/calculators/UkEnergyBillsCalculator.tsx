"use client";

import { useState } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { ENERGY_PRICE_CAPS, TYPICAL_DOMESTIC_CONSUMPTION, ENERGY_PAYMENT_MULTIPLIERS } from "@/lib/uk-tax-data";
import { clampNumber } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatGBP } from "@/lib/uk-tax-engine";

const ENERGY_PERIODS = Object.keys(ENERGY_PRICE_CAPS);

const TARIFF_OPTIONS = [
  { value: "standard", label: "Standard Variable Tariff" },
  { value: "fixed", label: "Fixed Rate Tariff" },
];

const PAYMENT_OPTIONS = [
  { value: "direct-debit", label: "Monthly Direct Debit" },
  { value: "credit", label: "Standard Credit" },
  { value: "prepayment", label: "Prepayment Meter" },
];

export function UkEnergyBillsCalculator() {
  const [selectedPeriod, setSelectedPeriod] = useState(ENERGY_PERIODS.length - 1);
  const [comparePeriod, setComparePeriod] = useState(Math.max(0, ENERGY_PERIODS.length - 4));
  const [electricityKwh, setElectricityKwh] = useState(TYPICAL_DOMESTIC_CONSUMPTION.electricity);
  const [gasKwh, setGasKwh] = useState(TYPICAL_DOMESTIC_CONSUMPTION.gas);
  const [paymentMethod, setPaymentMethod] = useState("direct-debit");
  const [showComparison, setShowComparison] = useState(true);

  // Validate array indices to prevent undefined access - clamp to valid bounds
  const safeSelectedPeriod = clampNumber(selectedPeriod, 0, Math.max(0, ENERGY_PERIODS.length - 1));
  const safeComparePeriod = clampNumber(comparePeriod, 0, Math.max(0, ENERGY_PERIODS.length - 1));
  const selectedPeriodKey = ENERGY_PERIODS[safeSelectedPeriod];
  const comparePeriodKey = ENERGY_PERIODS[safeComparePeriod];

  // Fallback to first period if key is undefined (data corruption or empty array)
  const currentCap = selectedPeriodKey ? ENERGY_PRICE_CAPS[selectedPeriodKey as keyof typeof ENERGY_PRICE_CAPS] : ENERGY_PRICE_CAPS[Object.keys(ENERGY_PRICE_CAPS)[0] as keyof typeof ENERGY_PRICE_CAPS];
  const compareCap = comparePeriodKey ? ENERGY_PRICE_CAPS[comparePeriodKey as keyof typeof ENERGY_PRICE_CAPS] : ENERGY_PRICE_CAPS[Object.keys(ENERGY_PRICE_CAPS)[0] as keyof typeof ENERGY_PRICE_CAPS];

  // Validate payment method against allowed values to prevent injection
  const validPaymentMethods = ["direct-debit", "credit", "prepayment"];
  const safePaymentMethod = validPaymentMethods.includes(paymentMethod) ? paymentMethod : "direct-debit";
  const multiplier = ENERGY_PAYMENT_MULTIPLIERS[safePaymentMethod as keyof typeof ENERGY_PAYMENT_MULTIPLIERS];

  // Calculate annual costs
  const calculateAnnualCost = (cap: typeof currentCap) => {
    // Guard against negative/undefined cap values (malformed data edge case)
    const safeElecPerKwh = Number.isFinite(cap.elecPerKwh) ? Math.max(0, cap.elecPerKwh) : 0;
    const safeGasPerKwh = Number.isFinite(cap.gasPerKwh) ? Math.max(0, cap.gasPerKwh) : 0;
    const safeElecScd = Number.isFinite(cap.elecScd) ? Math.max(0, cap.elecScd) : 0;
    const safeGasScd = Number.isFinite(cap.gasScd) ? Math.max(0, cap.gasScd) : 0;
    const safeElectricityKwh = Number.isFinite(electricityKwh) ? Math.max(0, electricityKwh) : 0;
    const safeGasKwh = Number.isFinite(gasKwh) ? Math.max(0, gasKwh) : 0;

    const elecBase = (safeElecPerKwh * safeElectricityKwh) + (safeElecScd * 365);
    const gasBase = (safeGasPerKwh * safeGasKwh) + (safeGasScd * 365);
    const elecCost = Math.max(0, elecBase * multiplier.elec);
    const gasCost = Math.max(0, gasBase * multiplier.gas);
    return {
      electricity: elecCost,
      gas: gasCost,
      total: elecCost + gasCost,
    };
  };

  const currentCost = calculateAnnualCost(currentCap);
  const compareCost = calculateAnnualCost(compareCap);

  const costDifference = currentCost.total - compareCost.total;
  // Guard against zero or negative compare total to prevent Infinity/NaN percentChange
  const percentChange = compareCost.total > 0 ? ((costDifference / compareCost.total) * 100) : 0;

  const resultsSummary = `Elec: ${formatGBP(Math.round(currentCost.electricity))}/yr | Gas: ${formatGBP(Math.round(currentCost.gas))}/yr | Total: ${formatGBP(Math.round(currentCost.total))}/yr`;

  return (
    <>
      <CalculatorActions calculatorName="UK Energy Bills Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
          <div className="absolute -top-6 -right-6 w-32 h-32 bg-[var(--color-amber)]/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/15 rounded-full blur-2xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-[var(--color-amber)]/5 rounded-full blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20 ring-1 ring-white/10">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-[var(--color-text-primary)]">Energy Bills Calculator</h2>
              <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">Estimate your annual energy costs based on Ofgem price caps</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
              </svg>
              <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)]">Energy Usage</h3>
            </div>
            <label className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)] cursor-pointer hover:text-[var(--color-text-primary)] transition-colors">
              <input
                type="checkbox"
                checked={showComparison}
                onChange={(e) => setShowComparison(e.target.checked)}
                className="rounded border-[var(--color-primary)]/30 text-[var(--color-text-primary)] focus-visible:ring-[var(--color-primary)]"
              />
              Compare periods
            </label>
          </div>

          <SliderInput
            label="Current period"
            value={selectedPeriod}
            onChange={setSelectedPeriod}
            min={0}
            max={ENERGY_PERIODS.length - 1}
            step={1}
            formatValue={() => selectedPeriodKey ?? "Unknown"}
          />

          {showComparison && (
            <SliderInput
              label="Compare with"
              value={comparePeriod}
              onChange={setComparePeriod}
              min={0}
              max={ENERGY_PERIODS.length - 1}
              step={1}
              formatValue={() => comparePeriodKey ?? "Unknown"}
            />
          )}

          <div className="flex flex-col gap-4 p-4 bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M18.36 6.64a9 9 0 11-12.73 0"/>
                <line x1="12" y1="2" x2="12" y2="12"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Your Consumption</p>
            </div>
            <InputField
              label="Electricity usage"
              suffix="kWh/year"
              value={electricityKwh.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                const parsed = parseInt(raw, 10);
                const safeParsed = Number.isNaN(parsed) ? 0 : parsed;
                setElectricityKwh(clampNumber(safeParsed, 0, 1_000_000));
              }}
              helper="Typical: 2,700 kWh/year"
            />
            <InputField
              label="Gas usage"
              suffix="kWh/year"
              value={gasKwh.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                const parsed = parseInt(raw, 10);
                const safeParsed = Number.isNaN(parsed) ? 0 : parsed;
                setGasKwh(clampNumber(safeParsed, 0, 5_000_000));
              }}
              helper="Typical: 12,000 kWh/year"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-2">Payment method</label>
            <div className="flex flex-wrap gap-2">
              {PAYMENT_OPTIONS.map((option) => (
                <button type="button"
                  key={option.value}
                  onClick={() => setPaymentMethod(option.value)}
                  className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                    paymentMethod === option.value
                      ? "bg-[var(--color-primary)] text-white"
                      : "bg-[var(--color-surface)] border border-[var(--color-primary)]/20 text-[var(--color-text-primary)] hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-primary)]/5"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-4">
            <div className="flex items-center gap-2 mb-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 6v6l4 2"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
                Price Cap Rates ({selectedPeriodKey ?? "Unknown"})
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                { label: "Electricity", value: `${(currentCap.elecPerKwh * 100).toFixed(1)}p/kWh` },
                { label: "Gas", value: `${(currentCap.gasPerKwh * 100).toFixed(1)}p/kWh` },
                { label: "Elec. standing charge", value: `${(currentCap.elecScd * 100).toFixed(1)}p/day` },
                { label: "Gas standing charge", value: `${(currentCap.gasScd * 100).toFixed(1)}p/day` },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded transition-colors">
                  <span className="text-[var(--color-text-secondary)]">{label}</span>
                  <span className="font-semibold text-[var(--color-text-primary)]">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-[var(--color-amber)] via-[var(--color-amber)]/95 to-[var(--color-amber)]/90 p-6 shadow-xl shadow-[var(--color-amber)]/20 hover:shadow-2xl hover:shadow-[var(--color-amber)]/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Estimated Annual Cost"
              value={`£${Math.round(currentCost.total).toLocaleString()}`}
              sublabel={`${selectedPeriodKey ?? "Unknown"} — ${paymentMethod.replace("-", " ")}`}
              variant="primary"
            />
          </div>

          {showComparison && (
            <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 hover:border-[var(--color-primary)]/30 hover:shadow-lg hover:shadow-[var(--color-primary)]/10 hover:scale-[1.01] transition-all duration-300">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[var(--color-primary)]/20 to-[var(--color-primary)]/10 flex items-center justify-center">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                  </svg>
                </div>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
                  Comparison with {comparePeriodKey ?? "Unknown"}
                </p>
              </div>
              <div className="flex items-center gap-3 mb-3">
                <span className={`text-lg font-semibold ${costDifference > 0 ? 'text-[var(--color-error)]' : costDifference < 0 ? 'text-[var(--color-success)]' : 'text-[var(--color-text-primary)]'}`}>
                  {costDifference > 0 ? '+' : ''}{Math.abs(Math.round(costDifference)).toLocaleString()}/yr
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${costDifference > 0 ? 'bg-[var(--color-error)]/10 text-[var(--color-error)]' : costDifference < 0 ? 'bg-[var(--color-success)]/10 text-[var(--color-success)]' : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)]'}`}>
                  {percentChange > 0 ? '+' : ''}{percentChange.toFixed(1)}%
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-[var(--color-text-secondary)]">{comparePeriodKey ?? "Unknown"}</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                  £{Math.round(compareCost.total).toLocaleString()}
                </span>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 hover:border-[var(--color-primary)]/30 hover:shadow-lg hover:shadow-[var(--color-primary)]/10 hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[var(--color-primary)]/20 to-[var(--color-primary)]/10 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <line x1="3" y1="9" x2="21" y2="9"/>
                  <line x1="9" y1="21" x2="9" y2="9"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Cost Breakdown</p>
            </div>
            {[
              { label: "Electricity", value: `£${Math.round(currentCost.electricity).toLocaleString()}` },
              { label: "Gas", value: `£${Math.round(currentCost.gas).toLocaleString()}` },
              { label: "Monthly average", value: `£${Math.round(currentCost.total / 12).toLocaleString()}`, bold: true },
            ].map(({ label, value, bold }) => (
              <div key={label} className={`flex items-center justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded ${bold ? 'border-t border-[var(--color-primary)]/10 mt-2 pt-2' : ''}`}>
                <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                <span className={`text-sm ${bold ? 'font-semibold text-[var(--color-text-primary)]' : 'font-semibold text-[var(--color-text-primary)]'} tabular-nums`}>{value}</span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-primary)]/5 to-[var(--color-surface)] p-5 text-center hover:border-[var(--color-primary)]/30 hover:shadow-lg hover:shadow-[var(--color-primary)]/10 hover:scale-[1.01] transition-all duration-300">
            <div className="flex items-center justify-center gap-2 mb-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Daily Cost</p>
            </div>
            <p className="font-serif text-2xl text-[var(--color-text-primary)] leading-tight">
              £{(currentCost.total / 365).toFixed(2)}
            </p>
            <p className="text-xs text-[var(--color-text-secondary)] mt-1">
              Based on your {electricityKwh.toLocaleString()} kWh electricity + {gasKwh.toLocaleString()} kWh gas usage
            </p>
          </div>
        </>
      }
    />
    </>
  );
}
