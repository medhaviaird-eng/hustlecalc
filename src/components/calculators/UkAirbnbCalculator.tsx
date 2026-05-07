// src/components/calculators/UkAirbnbCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";

export function UkAirbnbCalculator() {
  const [nightlyRate, setNightlyRate] = useState(120);
  const [occupancyRate, setOccupancyRate] = useState(65);
  const [daysBooked, setDaysBooked] = useState(0); // 0 = use occupancy rate
  const [managementFeePct, setManagementFeePct] = useState(18);
  const [cleaningCost, setCleaningCost] = useState(80);
  const [voidNights, setVoidNights] = useState(30);
  const [councilTax, setCouncilTax] = useState(1800);
  const [insurance, setInsurance] = useState(400);
  const [maintenance, setMaintenance] = useState(800);
  const [longLetRent, setLongLetRent] = useState(1400);
  const [propertyValue, setPropertyValue] = useState(350000);

  // Calculate actual days booked
  const calcDaysBooked = daysBooked > 0 ? daysBooked : Math.round(365 * (occupancyRate / 100));
  const grossRevenue = nightlyRate * calcDaysBooked;
  const managementFee = grossRevenue * (managementFeePct / 100);
  const cleaningTotal = cleaningCost * Math.round(calcDaysBooked / 2.5); // avg stay ~2.5 nights
  const netRevenueBeforeFixed = grossRevenue - managementFee - cleaningTotal;
  const netIncomeAfterFixed = netRevenueBeforeFixed - councilTax - insurance - maintenance;
  const netYield = propertyValue > 0 ? (netIncomeAfterFixed / propertyValue) * 100 : 0;
  const grossYield = propertyValue > 0 ? (grossRevenue / propertyValue) * 100 : 0;

  const shortLetAdvantage = netIncomeAfterFixed - longLetRent * 12;
  const shortLetWins = shortLetAdvantage > 0;

  // FHL vs standard trading note
  // FHL: mortgage interest relief lost (now 20%), but plant & machinery allowances available
  // Standard: mortgage interest gets 20% tax credit (since April 2020), but no FHL allowances
  // Simplified: assume basic-rate taxpayer for illustration
  const fhlAnnualTaxable = netRevenueBeforeFixed; // simplified
  const standardAnnualTaxable = netRevenueBeforeFixed - (councilTax + insurance + maintenance);
  const estimatedTaxFHL = fhlAnnualTaxable * 0.20; // basic rate
  const estimatedTaxStandard = standardAnnualTaxable * 0.20; // basic rate

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT — Inputs */}
        <div className="flex flex-col gap-6">
          <InputField
            label="Nightly rate"
            prefix="£"
            value={nightlyRate > 0 ? nightlyRate.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setNightlyRate(Number(raw) || 0);
            }}
            helper="Average nightly rate for your property"
          />

          <SliderInput
            label="Occupancy rate"
            value={occupancyRate}
            onChange={setOccupancyRate}
            min={10}
            max={95}
            step={5}
            formatValue={(v) => `${v}% — ${Math.round(365 * (v / 100))} nights/yr`}
          />

          <SliderInput
            label="Management fee"
            value={managementFeePct}
            onChange={setManagementFeePct}
            min={0}
            max={30}
            step={1}
            formatValue={(v) => `${v}% — typically 15–22% for full management`}
          />

          <SliderInput
            label="Cleaning cost per booking"
            value={cleaningCost}
            onChange={setCleaningCost}
            min={0}
            max={300}
            step={5}
            formatValue={(v) => `${formatGBP(v)}/booking`}
          />

          <SliderInput
            label="Void nights (no income)"
            value={voidNights}
            onChange={setVoidNights}
            min={0}
            max={120}
            step={5}
            formatValue={(v) => `${v} nights/yr — already factored in occupancy`}
          />

          <SliderInput
            label="Council tax"
            value={councilTax}
            onChange={setCouncilTax}
            min={0}
            max={5000}
            step={50}
            formatValue={(v) => `${formatGBP(v)}/yr`}
          />

          <SliderInput
            label="Buildings & contents insurance"
            value={insurance}
            onChange={setInsurance}
            min={0}
            max={2000}
            step={25}
            formatValue={(v) => `${formatGBP(v)}/yr`}
          />

          <SliderInput
            label="Maintenance & repairs"
            value={maintenance}
            onChange={setMaintenance}
            min={0}
            max={5000}
            step={50}
            formatValue={(v) => `${formatGBP(v)}/yr`}
          />

          <div className="border-t border-primary/10 pt-4">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-3">
              Comparison Inputs
            </p>
            <div className="flex flex-col gap-4">
              <InputField
                label="Long-let equivalent rent"
                prefix="£"
                value={longLetRent > 0 ? longLetRent.toString() : ""}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  setLongLetRent(Number(raw) || 0);
                }}
                helper="Monthly rent if let on an AST"
              />

              <SliderInput
                label="Property value"
                value={propertyValue}
                onChange={setPropertyValue}
                min={50000}
                max={2000000}
                step={5000}
                formatValue={(v) => formatGBP(v)}
              />
            </div>
          </div>
        </div>

        {/* RIGHT — Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Net Annual Income"
            value={formatGBP(Math.round(netIncomeAfterFixed))}
            sublabel={`${formatGBP2(netIncomeAfterFixed / 12)}/mo`}
            variant={netIncomeAfterFixed > 0 ? "primary" : "neutral"}
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Revenue Breakdown
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross revenue ({calcDaysBooked} nights)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(grossRevenue))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Management fee ({managementFeePct}%)</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(Math.round(managementFee))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Cleaning (~{Math.round(calcDaysBooked / 2.5)} cleans)</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(Math.round(cleaningTotal))}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Net after variable costs</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(netRevenueBeforeFixed))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Council tax</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(councilTax)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Insurance</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(insurance)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Maintenance</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(maintenance)}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net annual income</span>
              <span
                className={`text-sm font-bold tabular-nums ${
                  netIncomeAfterFixed >= 0 ? "text-green-700" : "text-red-600"
                }`}
              >
                {formatGBP(Math.round(netIncomeAfterFixed))}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Yield Metrics</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross yield</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {grossYield.toFixed(2)}%
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Net yield</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {netYield.toFixed(2)}%
              </span>
            </div>
            <div className="w-full bg-primary/10 rounded-full h-2 mt-1">
              <div
                className="bg-primary h-2 rounded-full"
                style={{ width: `${Math.min(100, netYield * 5)}%` }}
              />
            </div>
            <p className="text-xs text-secondary">Net yield vs. UK average gross rental yield ~5%</p>
          </div>

          {/* Long-let comparison */}
          <div
            className={`rounded-card border p-5 flex flex-col gap-3 ${
              shortLetWins
                ? "border-green-300 bg-green-50"
                : "border-primary/20 bg-surface"
            }`}
          >
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Short-Let vs. Long-Let
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Short-let net/yr</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(netIncomeAfterFixed))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Long-let net/yr</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(longLetRent * 12))}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Short-let advantage</span>
              <span
                className={`text-sm font-bold tabular-nums ${
                  shortLetWins ? "text-green-700" : "text-red-600"
                }`}
              >
                {shortLetWins ? "+" : ""}
                {formatGBP(Math.round(shortLetAdvantage))}
              </span>
            </div>
          </div>

          {/* FHL note */}
          <div className="rounded-card border border-amber-200 bg-amber-50 p-4 flex flex-col gap-2">
            <p className="text-xs font-semibold text-amber-800 uppercase tracking-wider">
              Tax treatment note
            </p>
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Furnished Holiday Let (FHL):</strong> Qualifies for plant &amp; machinery capital allowances but mortgage interest no longer gets relief for individuals. mortgage interest gets a 20% credit. <strong>Standard AST:</strong> Mortgage interest attracts a 20% tax credit, no FHL allowances. Tax treatment depends on your income bracket and whether you use a company structure.
            </p>
          </div>
        </div>
      </div>

      {/* UK market context */}
      <div className="rounded-card border border-primary/20 bg-surface p-6 flex flex-col gap-3">
        <p className="text-sm font-semibold text-primary">UK Short-Let Market Context</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { city: "London", occupancy: "65–70%", note: "High nightly rates, strong demand" },
            { city: "Edinburgh", occupancy: "70–75%", note: "Festival drives peak demand" },
            { city: "Bath / Oxford", occupancy: "60–68%", note: "Popular short-let markets" },
          ].map(({ city, occupancy, note }) => (
            <div key={city} className="flex flex-col gap-1">
              <p className="text-sm font-semibold text-primary">{city}</p>
              <p className="text-xs text-secondary">Occupancy: {occupancy}</p>
              <p className="text-xs text-secondary">{note}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-secondary mt-2">
          Note: Many councils (especially London boroughs) now require planning permission for short lets over 90 nights/yr. Check your local authority rules before listing.
        </p>
      </div>
    </div>
  );
}
