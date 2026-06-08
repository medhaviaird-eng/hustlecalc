// src/components/calculators/UkAirbnbCalculator.tsx
"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

const LazyAirbnbChart = dynamic(
  () => import("./charts/AirbnbComparisonChart").then((m) => m.AirbnbComparisonChart),
  {
    ssr: false,
    loading: () => <div className="h-64 animate-pulse rounded-xl bg-[var(--color-primary)]/5" />,
  }
);

export function UkAirbnbCalculator() {
  const [nightlyRate, setNightlyRate] = useState(120);
  const [occupancyRate, setOccupancyRate] = useState(65);
  const [daysBooked, setDaysBooked] = useState(0);
  const [managementFeePct, setManagementFeePct] = useState(18);
  const [cleaningCost, setCleaningCost] = useState(80);
  const [voidNights, setVoidNights] = useState(30);
  const [councilTax, setCouncilTax] = useState(1800);
  const [insurance, setInsurance] = useState(400);
  const [maintenance, setMaintenance] = useState(800);
  const [longLetRent, setLongLetRent] = useState(1400);
  const [propertyValue, setPropertyValue] = useState(350000);

  const calcDaysBooked = daysBooked > 0 ? daysBooked : Math.round(365 * (occupancyRate / 100));
  const grossRevenue = nightlyRate * calcDaysBooked;
  const managementFee = grossRevenue * (managementFeePct / 100);
  const cleaningTotal = cleaningCost * Math.round(calcDaysBooked / 2.5);
  const netRevenueBeforeFixed = grossRevenue - managementFee - cleaningTotal;
  const netIncomeAfterFixed = netRevenueBeforeFixed - councilTax - insurance - maintenance;
  const netYield = propertyValue > 0 ? (netIncomeAfterFixed / propertyValue) * 100 : 0;
  const grossYield = propertyValue > 0 ? (grossRevenue / propertyValue) * 100 : 0;

  const shortLetAdvantage = netIncomeAfterFixed - longLetRent * 12;
  const shortLetWins = shortLetAdvantage > 0;

  const fhlAnnualTaxable = netRevenueBeforeFixed;
  const standardAnnualTaxable = netRevenueBeforeFixed - (councilTax + insurance + maintenance);
  const estimatedTaxFHL = fhlAnnualTaxable * UK_INCOME_TAX_BANDS.basicRate.rate;
  const estimatedTaxStandard = standardAnnualTaxable * UK_INCOME_TAX_BANDS.basicRate.rate;

  const comparisonData = [
    {
      name: "Short-Let",
      gross: grossRevenue,
      costs: managementFee + cleaningTotal + councilTax + insurance + maintenance,
      net: netIncomeAfterFixed,
      isShortLet: true,
    },
    {
      name: "Long-Let",
      gross: longLetRent * 12,
      costs: 0,
      net: longLetRent * 12,
      isShortLet: false,
    },
  ];

  const resultsSummary = `Rate: ${formatGBP(nightlyRate)}/night | Occupancy: ${occupancyRate}% | Annual net: ${formatGBP(Math.round(netIncomeAfterFixed))}`;

  return (
    <>
      <CalculatorActions calculatorName="UK Airbnb Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-teal-10)] border border-[var(--color-primary)]/15 p-6">
            <div className="absolute -top-6 -right-6 w-28 h-28 bg-[var(--color-teal-10)] rounded-full blur-3xl" />
            <div className="absolute -bottom-3 -left-3 w-20 h-20 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-teal)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                  <polyline points="9 22 9 12 15 12 15 22"/>
                </svg>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Property Income</p>
                <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Airbnb / Short-Let Calculator</h2>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Compare short-let vs long-let rental income, yields, and tax treatment</p>
              </div>
            </div>
          </div>
        }
        left={
          <>
            <div className="rounded-xl border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4 hover:border-[var(--color-primary)]/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                  <polyline points="9 22 9 12 15 12 15 22"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Nightly Rate</p>
              </div>
              <InputField
                label="Nightly rate"
                prefix="£"
                value={nightlyRate > 0 ? nightlyRate.toString() : ""}
                onChange={(v) => {
                  const raw = v.replace(/[^0-9]/g, "");
                  setNightlyRate(Number(raw) || 0);
                }}
                helper="Average nightly rate for your property"
                max={10000}
              />
            </div>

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

            <div className="rounded-xl border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-4 hover:border-[var(--color-primary)]/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="8" x2="12" y2="12"/>
                  <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Comparison Inputs</p>
              </div>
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
                  max={100000}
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
          </>
        }
        right={
          <>
            <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
              <ResultCard
                label="Net Annual Income"
                value={formatGBP(Math.round(netIncomeAfterFixed))}
                sublabel={`${formatGBP2(netIncomeAfterFixed / 12)}/mo`}
                variant="primary"
              />
            </div>

            <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-teal-50)] p-5 flex flex-col gap-3 hover:border-[var(--color-teal)]/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="1" x2="12" y2="23"/>
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Revenue Breakdown</p>
              </div>
              {[
                { label: `Gross revenue (${calcDaysBooked} nights)`, value: formatGBP(Math.round(grossRevenue)), color: "text-[var(--color-text-primary)]" },
                { label: `Management fee (${managementFeePct}%)`, value: `-${formatGBP(Math.round(managementFee))}`, color: "text-[var(--color-error)]" },
                { label: `Cleaning (~${Math.round(calcDaysBooked / 2.5)} cleans)`, value: `-${formatGBP(Math.round(cleaningTotal))}`, color: "text-[var(--color-error)]" },
                { label: "Net after variable costs", value: formatGBP(Math.round(netRevenueBeforeFixed)), color: "text-[var(--color-text-primary)]", bold: true },
                { label: "Council tax", value: `-${formatGBP(councilTax)}`, color: "text-[var(--color-error)]" },
                { label: "Insurance", value: `-${formatGBP(insurance)}`, color: "text-[var(--color-error)]" },
                { label: "Maintenance", value: `-${formatGBP(maintenance)}`, color: "text-[var(--color-error)]" },
              ].map(({ label, value, color, bold }) => (
                <div key={label} className={`flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded ${bold ? "border-t border-[var(--color-primary)]/10 pt-3" : ""}`}>
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className={`text-sm ${bold ? "font-semibold" : "font-semibold"} ${color} tabular-nums`}>{value}</span>
                </div>
              ))}
              <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-[var(--color-text-primary)]">Net annual income</span>
                <span className={`text-sm font-bold tabular-nums ${netIncomeAfterFixed >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-error)]"}`}>
                  {formatGBP(Math.round(netIncomeAfterFixed))}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-teal-50)] p-5 flex flex-col gap-3 hover:border-[var(--color-teal)]/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
                  <polyline points="17 6 23 6 23 12"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Yield Metrics</p>
              </div>
              {[
                { label: "Gross yield", value: `${grossYield.toFixed(2)}%` },
                { label: "Net yield", value: `${netYield.toFixed(2)}%` },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
                </div>
              ))}
              <div className="w-full bg-[var(--color-primary)]/10 rounded-full h-2 mt-1">
                <div
                  className="bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-teal)] h-2 rounded-full"
                  style={{ width: `${Math.min(100, netYield * 5)}%` }}
                />
              </div>
              <p className="text-xs text-[var(--color-text-secondary)]">Net yield vs. UK average gross rental yield ~5%</p>
            </div>

            <div className={`rounded-xl border p-5 flex flex-col gap-3 hover:shadow-lg transition-all duration-300 ${shortLetWins ? "border-[var(--color-success)]/40 bg-gradient-to-br from-[var(--color-success)]/10 to-[var(--color-success)]/10 hover:border-[var(--color-success)]" : "border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-warning)]/20 hover:border-[var(--color-warning)]/40 hover:scale-[1.01]"}`}>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <line x1="3" y1="9" x2="21" y2="9"/>
                  <line x1="9" y1="21" x2="9" y2="9"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Short-Let vs. Long-Let</p>
              </div>
              {[
                { label: "Short-let net/yr", value: formatGBP(Math.round(netIncomeAfterFixed)) },
                { label: "Long-let net/yr", value: formatGBP(Math.round(longLetRent * 12)) },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 -mx-2 px-2 py-1 rounded">
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
                </div>
              ))}
              <div className="border-t border-[var(--color-primary)]/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-[var(--color-text-primary)]">Short-let advantage</span>
                <span className={`text-sm font-bold tabular-nums ${shortLetWins ? "text-[var(--color-success)]" : "text-[var(--color-error)]"}`}>
                  {shortLetWins ? "+" : ""}{formatGBP(Math.round(shortLetAdvantage))}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 p-4 flex flex-col gap-2 hover:border-[var(--color-warning)]/60 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-[var(--color-warning)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="8" x2="12" y2="12"/>
                  <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <p className="text-xs font-semibold text-[var(--color-warning)] uppercase tracking-wider">Tax treatment note</p>
              </div>
              <p className="text-xs text-[var(--color-warning)] leading-relaxed">
                <strong>Furnished Holiday Let (FHL):</strong> Qualifies for plant &amp; machinery capital allowances. Mortgage interest attracts a {(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}% tax credit. <strong>Standard AST:</strong> Mortgage interest also attracts a {(UK_INCOME_TAX_BANDS.basicRate.rate * 100).toFixed(0)}% tax credit, but no FHL capital allowances. Tax treatment depends on your income bracket and whether you use a company structure.
              </p>
            </div>
          </>
        }
      />

      <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-teal-50)] p-6 flex flex-col gap-4 hover:border-[var(--color-teal)]/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10"/>
              <line x1="12" y1="20" x2="12" y2="4"/>
              <line x1="6" y1="20" x2="6" y2="14"/>
            </svg>
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">Short-Let vs Long-Let Comparison</p>
          </div>
          <div className="flex gap-4 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-[var(--color-primary)] rounded" />
              Net Income
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-[var(--color-error)]/50 rounded" />
              Costs
            </span>
          </div>
        </div>
        <div className="h-64">
          <LazyAirbnbChart data={comparisonData} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 bg-[var(--color-primary)] rounded" />
            <span>Short-let net: {formatGBP(Math.round(netIncomeAfterFixed))}/yr</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 bg-[var(--color-success)] rounded" />
            <span>Long-let net: {formatGBP(Math.round(longLetRent * 12))}/yr</span>
          </div>
        </div>
        <p className={`text-sm font-semibold ${shortLetWins ? 'text-[var(--color-success)]' : 'text-[var(--color-error)]'}`}>
          {shortLetWins ? `Short-let earns ${formatGBP(Math.round(shortLetAdvantage))} more per year` : `Long-let earns ${formatGBP(Math.round(Math.abs(shortLetAdvantage)))} more per year`}
        </p>
      </div>

      <div className="rounded-xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-teal-50)] p-6 flex flex-col gap-3 hover:border-[var(--color-teal)]/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-[var(--color-text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          <p className="text-sm font-semibold text-[var(--color-text-primary)]">UK Short-Let Market Context</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { city: "London", occupancy: "65–70%", note: "High nightly rates, strong demand" },
            { city: "Edinburgh", occupancy: "70–75%", note: "Festival drives peak demand" },
            { city: "Bath / Oxford", occupancy: "60–68%", note: "Popular short-let markets" },
          ].map(({ city, occupancy, note }) => (
            <div key={city} className="flex flex-col gap-1 group transition-all duration-200 hover:bg-[var(--color-primary)]/5 p-3 -mx-3 rounded-xl">
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">{city}</p>
              <p className="text-xs text-[var(--color-text-secondary)]">Occupancy: {occupancy}</p>
              <p className="text-xs text-[var(--color-text-secondary)]">{note}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] mt-2">
          Note: Many councils (especially London boroughs) now require planning permission for short lets over 90 nights/yr. Check your local authority rules before listing.
        </p>
      </div>
    </>
  );
}
