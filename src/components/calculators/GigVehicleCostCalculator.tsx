"use client";

import { useState, useCallback } from "react";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { Card } from "@/components/ui/Card";
import { ResultCard } from "@/components/ui/ResultCard";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { formatCurrency } from "@/lib/numberFormat";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

interface GigVehicleState {
  milesPerWeek: number;
  avgTripIncome: number;
  tripsPerWeek: number;
  fuelCostPerGallon: number;
  vehicleMPG: number;
  annualInsurance: number;
  annualMaintenance: number;
  annualDepreciation: number;
  vehicleValue: number;
}

const INITIAL: GigVehicleState = {
  milesPerWeek: 400,
  avgTripIncome: 18,
  tripsPerWeek: 20,
  fuelCostPerGallon: 3.5,
  vehicleMPG: 28,
  annualInsurance: 1800,
  annualMaintenance: 1200,
  annualDepreciation: 3000,
  vehicleValue: 25000,
};

const IRS_RATE_2026 = 0.70;

export function GigVehicleCostCalculator() {
  const [inputs, setInputs] = useState<GigVehicleState>(INITIAL);

  const update = (key: keyof GigVehicleState, value: GigVehicleState[keyof GigVehicleState]) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const {
    milesPerWeek, avgTripIncome, tripsPerWeek, fuelCostPerGallon, vehicleMPG,
    annualInsurance, annualMaintenance, annualDepreciation,
  } = inputs;

  const annualMiles = milesPerWeek * 52;
  const annualTrips = tripsPerWeek * 52;
  const annualGross = avgTripIncome * annualTrips;
  const annualFuel = (annualMiles / vehicleMPG) * fuelCostPerGallon;
  const annualTotalCost = annualFuel + annualInsurance + annualMaintenance + annualDepreciation;
  const costPerMile = annualMiles > 0 ? annualTotalCost / annualMiles : 0;
  const annualHours = annualTrips * 0.25 + annualMiles / 60;
  const hourlyEarnings = annualHours > 0 ? (annualGross - annualTotalCost) / annualHours : 0;
  const weeklyNet = (annualGross - annualTotalCost) / 52;
  const annualNet = annualGross - annualTotalCost;
  const irsAnnualDeduction = annualMiles * IRS_RATE_2026;
  const trueCostVsIrs = annualTotalCost - irsAnnualDeduction;

  const shareUrl = buildShareUrl("/tools/gig-vehicle-cost", inputs);

  const handleCopyShare = useCallback(async () => {
    await copyToClipboard(
      `Gig driving: my true cost is ${formatCurrency(costPerMile)}/mile, earning ${formatCurrency(hourlyEarnings)}/hr after costs — via GrindStack`
    );
  }, [costPerMile, hourlyEarnings]);

  const isLowRate = hourlyEarnings < 5 && hourlyEarnings > 0;

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-info)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-info)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-info)]/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-info)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <rect x="1" y="3" width="15" height="13" />
            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
            <circle cx="5.5" cy="18.5" r="2.5" />
            <circle cx="18.5" cy="18.5" r="2.5" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Vehicles</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Gig Vehicle Cost Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Calculate the true cost of using your vehicle for gig work</p>
        </div>
      </div>
    </div>
  );

  const left = (
    <Card className="space-y-6">
      <div className="space-y-5">
        <InputField
          label="Miles driven per week"
          suffix="mi/wk"
          value={milesPerWeek > 0 ? milesPerWeek.toString() : ""}
          onChange={(v) => {
            var raw = v.replace(/[^0-9.]/g, "");
            update("milesPerWeek", Number(raw) || 0);
          }}
          helper="Total miles driven for gig work each week"
        />

        <InputField
          label="Average income per trip"
          prefix="$"
          value={avgTripIncome > 0 ? avgTripIncome.toString() : ""}
          onChange={(v) => {
            var raw = v.replace(/[^0-9.]/g, "");
            update("avgTripIncome", Number(raw) || 0);
          }}
          helper="Your average gross earnings per delivery or ride"
        />

        <InputField
          label="Trips per week"
          suffix="trips/wk"
          value={tripsPerWeek > 0 ? tripsPerWeek.toString() : ""}
          onChange={(v) => {
            var raw = v.replace(/[^0-9.]/g, "");
            update("tripsPerWeek", Number(raw) || 0);
          }}
          helper="Number of completed deliveries or rides per week"
        />

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
          <span className="text-xs text-[var(--color-text-secondary)]/60 uppercase tracking-widest">Vehicle</span>
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
        </div>

        <SliderInput
          label="Fuel cost per gallon"
          value={fuelCostPerGallon}
          onChange={function(v) { update("fuelCostPerGallon", v); }}
          min={2} max={7} step={0.1}
          formatValue={function(v) { return "$" + v.toFixed(2) + "/gal"; }}
          helper="Current local average fuel price"
        />

        <SliderInput
          label="Vehicle MPG"
          value={vehicleMPG}
          onChange={function(v) { update("vehicleMPG", v); }}
          min={10} max={50} step={1}
          formatValue={function(v) { return v + " mpg"; }}
          helper="Your vehicle&apos;s real-world fuel efficiency"
        />

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
          <span className="text-xs text-[var(--color-text-secondary)]/60 uppercase tracking-widest">Annual Costs</span>
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/20 to-transparent" />
        </div>

        <InputField
          label="Annual insurance cost"
          prefix="$"
          value={annualInsurance > 0 ? annualInsurance.toString() : ""}
          onChange={(v) => {
            var raw = v.replace(/[^0-9.]/g, "");
            update("annualInsurance", Number(raw) || 0);
          }}
          helper="Annual premium — gig work may require rideshare gap coverage"
        />

        <InputField
          label="Annual maintenance & repairs"
          prefix="$"
          value={annualMaintenance > 0 ? annualMaintenance.toString() : ""}
          onChange={(v) => {
            var raw = v.replace(/[^0-9.]/g, "");
            update("annualMaintenance", Number(raw) || 0);
          }}
          helper="Tires, oil changes, brakes, unexpected repairs"
        />

        <InputField
          label="Annual depreciation"
          prefix="$"
          value={annualDepreciation > 0 ? annualDepreciation.toString() : ""}
          onChange={(v) => {
            var raw = v.replace(/[^0-9.]/g, "");
            update("annualDepreciation", Number(raw) || 0);
          }}
          helper="Loss in vehicle value due to mileage and wear"
        />

        <button type="button"
          onClick={handleCopyShare}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)] border border-[var(--color-primary)]/30 rounded-full px-4 py-2 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/5 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 shadow-sm hover:shadow-md"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M10 4L6 8M6 8L10 12M6 8H2a1 1 0 01-1-1V3a1 1 0 011-1h9a1 1 0 011 1v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Share results
        </button>
        {shareUrl && <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">Shares all inputs via URL</p>}
      </div>
    </Card>
  );

  const right = (
    <>
      {isLowRate && (
        <div className="animate-slide-up rounded-card border border-[var(--color-error)]/30 bg-[var(--color-error)]/5 px-5 py-4 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5" style={{ animationDelay: '100ms' }}>
          <div className="flex items-start gap-3">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0 mt-0.5 text-[var(--color-error)]" aria-hidden="true">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 4v5M8 10.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-[var(--color-error)] mb-0.5">Effective rate below $5/hr</p>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">After all vehicle costs, you&apos;re earning less than minimum wage. Consider whether gig work makes financial sense.</p>
            </div>
          </div>
        </div>
      )}

      <ResultCard
        label="True Cost Per Mile"
        value={formatCurrency(costPerMile)}
        sublabel={"Total cost " + formatCurrency(annualTotalCost) + " / " + annualMiles.toLocaleString() + " miles"}
        variant="primary"
      />

      <ResultCard
        label="True Hourly Rate (After Costs)"
        value={hourlyEarnings > 0 ? formatCurrency(hourlyEarnings) : "—"}
        sublabel={hourlyEarnings > 0 ? "Gross minus vehicle costs" : "Enter your income and mileage to calculate"}
        variant={isLowRate ? "neutral" : "accent"}
      />

      <ResultCard
        label="Annual Net Earnings"
        value={formatCurrency(annualNet)}
        sublabel={"Weekly net: " + formatCurrency(weeklyNet) + " after vehicle costs"}
        variant="neutral"
      />

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Annual Cost Breakdown</p>
        <div className="space-y-2">
          {[{label: "Fuel", value: annualFuel}, {label: "Insurance", value: annualInsurance}, {label: "Maintenance & repairs", value: annualMaintenance}, {label: "Depreciation", value: annualDepreciation}].map(function(item) {
            return (
              <div key={item.label} className="flex flex-col gap-1">
                <div className="flex justify-between text-xs text-[var(--color-text-secondary)]">
                  <span>{item.label}</span>
                  <span className="tabular-nums">{formatCurrency(item.value)}</span>
                </div>
                <div className="w-full bg-[var(--color-primary)]/10 rounded-full h-1.5 overflow-hidden">
                  <div className="h-full bg-[var(--color-primary)]/50 rounded-full transition-all duration-500" style={{ width: Math.min(100, (item.value / annualTotalCost) * 100) + "%" }} />
                </div>
              </div>
            );
          })}
          <div className="border-t border-[var(--color-primary)]/20 pt-2 flex justify-between text-sm font-semibold">
            <span className="text-[var(--color-text-primary)]">Total vehicle cost</span>
            <span className="text-[var(--color-error)] tabular-nums">{formatCurrency(annualTotalCost)}/yr</span>
          </div>
        </div>
      </div>

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">IRS 2026 Mileage Deduction</p>
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          The IRS 2026 standard mileage rate for business is <span className="font-semibold text-[var(--color-text-primary)]">{formatCurrency(IRS_RATE_2026)}/mile</span>. This is a tax deduction value, not your actual cost.
        </p>
        <div className="space-y-1.5">
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-secondary)]">Your true cost per mile</span>
            <span className={"font-medium tabular-nums " + (costPerMile > IRS_RATE_2026 ? "text-[var(--color-error)]" : "text-[var(--color-success)]")}>
              {formatCurrency(costPerMile)}/mi
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-secondary)]">IRS deductible rate</span>
            <span className="font-medium text-[var(--color-text-primary)] tabular-nums">{formatCurrency(IRS_RATE_2026)}/mi</span>
          </div>
          <div className="border-t border-[var(--color-primary)]/20 pt-1.5 flex justify-between text-sm font-semibold">
            <span className="text-[var(--color-text-primary)]">Annual gap</span>
            <span className={"tabular-nums " + (trueCostVsIrs > 0 ? "text-[var(--color-error)]" : "text-[var(--color-success)]")}>
              {trueCostVsIrs > 0 ? formatCurrency(trueCostVsIrs) + " under-covered" : formatCurrency(Math.abs(trueCostVsIrs)) + " over-covered"}
            </span>
          </div>
        </div>
      </div>

      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Income Summary</p>
        <div className="flex justify-between text-sm">
          <span className="text-[var(--color-text-secondary)]">Annual gross earnings</span>
          <span className="font-medium text-[var(--color-text-primary)] tabular-nums">{formatCurrency(annualGross)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-[var(--color-text-secondary)]">Annual vehicle costs</span>
          <span className="font-medium text-[var(--color-error)] tabular-nums">-{formatCurrency(annualTotalCost)}</span>
        </div>
        <div className="border-t border-[var(--color-primary)]/20 pt-2 flex justify-between text-sm font-bold">
          <span className="text-[var(--color-text-primary)]">Annual net profit</span>
          <span className={"tabular-nums " + (annualNet >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-error)]")}>{formatCurrency(annualNet)}</span>
        </div>
      </div>
    </>
  );

  const resultsSummary = `True cost per mile: ${formatCurrency(costPerMile)}, Hourly rate after costs: ${hourlyEarnings > 0 ? formatCurrency(hourlyEarnings) : "—"}, Annual net: ${formatCurrency(annualNet)}`;

  return (
    <>
      <CalculatorActions calculatorName="Gig Vehicle Cost Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}
