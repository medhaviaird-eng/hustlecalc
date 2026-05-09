// src/components/calculators/UkAirbnbCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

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

  // Comparison chart data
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

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative gradient header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-teal-500/10 border border-primary/15 p-6 animate-fade-in-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute -top-6 -right-6 w-28 h-28 bg-teal-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-3 -left-3 w-20 h-20 bg-primary/10 rounded-full blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-teal-500 flex items-center justify-center shadow-lg shadow-primary/20">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-secondary mb-1">Property Income</p>
            <h2 className="font-serif text-2xl text-primary mb-1">Airbnb / Short-Let Calculator</h2>
            <p className="text-sm text-secondary leading-relaxed">Compare short-let vs long-let rental income, yields, and tax treatment</p>
          </div>
        </div>
      </div>

      {/* Section divider */}
      <div className="flex items-center gap-4 animate-slide-up" style={{ animationDelay: '25ms' }}>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        <span className="text-xs text-secondary/60 uppercase tracking-widest font-medium">Property Details</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT — Inputs */}
        <div className="flex flex-col gap-5">
          {/* Property Details card */}
          <div className="rounded-xl border border-primary/20 bg-surface p-5 flex flex-col gap-4 animate-slide-up hover:border-primary/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '50ms' }}>
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Nightly Rate</p>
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

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <SliderInput
              label="Occupancy rate"
              value={occupancyRate}
              onChange={setOccupancyRate}
              min={10}
              max={95}
              step={5}
              formatValue={(v) => `${v}% — ${Math.round(365 * (v / 100))} nights/yr`}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
            <SliderInput
              label="Management fee"
              value={managementFeePct}
              onChange={setManagementFeePct}
              min={0}
              max={30}
              step={1}
              formatValue={(v) => `${v}% — typically 15–22% for full management`}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '200ms' }}>
            <SliderInput
              label="Cleaning cost per booking"
              value={cleaningCost}
              onChange={setCleaningCost}
              min={0}
              max={300}
              step={5}
              formatValue={(v) => `${formatGBP(v)}/booking`}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '250ms' }}>
            <SliderInput
              label="Void nights (no income)"
              value={voidNights}
              onChange={setVoidNights}
              min={0}
              max={120}
              step={5}
              formatValue={(v) => `${v} nights/yr — already factored in occupancy`}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '300ms' }}>
            <SliderInput
              label="Council tax"
              value={councilTax}
              onChange={setCouncilTax}
              min={0}
              max={5000}
              step={50}
              formatValue={(v) => `${formatGBP(v)}/yr`}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '350ms' }}>
            <SliderInput
              label="Buildings & contents insurance"
              value={insurance}
              onChange={setInsurance}
              min={0}
              max={2000}
              step={25}
              formatValue={(v) => `${formatGBP(v)}/yr`}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '400ms' }}>
            <SliderInput
              label="Maintenance & repairs"
              value={maintenance}
              onChange={setMaintenance}
              min={0}
              max={5000}
              step={50}
              formatValue={(v) => `${formatGBP(v)}/yr`}
            />
          </div>

          {/* Comparison inputs card */}
          <div className="rounded-xl border border-primary/20 bg-surface p-5 flex flex-col gap-4 animate-slide-up hover:border-primary/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '450ms' }}>
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">
                Comparison Inputs
              </p>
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
        </div>

        {/* RIGHT — Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {/* Icon badge */}
          <div className="flex items-center gap-2 mb-2 animate-slide-up" style={{ animationDelay: '25ms' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <line x1="12" y1="1" x2="12" y2="23"/>
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
            </svg>
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Income Summary</p>
          </div>

          <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label="Net Annual Income"
              value={formatGBP(Math.round(netIncomeAfterFixed))}
              sublabel={`${formatGBP2(netIncomeAfterFixed / 12)}/mo`}
              variant="primary"
            />
          </div>

          <div className="animate-slide-up rounded-xl border border-primary/20 bg-gradient-to-br from-surface to-teal-50/20 p-5 flex flex-col gap-3 hover:border-teal-500/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23"/>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">
                Revenue Breakdown
              </p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Gross revenue ({calcDaysBooked} nights)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(grossRevenue))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Management fee ({managementFeePct}%)</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(Math.round(managementFee))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Cleaning (~{Math.round(calcDaysBooked / 2.5)} cleans)</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(Math.round(cleaningTotal))}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Net after variable costs</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(netRevenueBeforeFixed))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Council tax</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(councilTax)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Insurance</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(insurance)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Maintenance</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(maintenance)}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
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

          <div className="animate-slide-up rounded-xl border border-primary/20 bg-gradient-to-br from-surface to-teal-50/20 p-5 flex flex-col gap-3 hover:border-teal-500/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
                <polyline points="17 6 23 6 23 12"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Yield Metrics</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Gross yield</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {grossYield.toFixed(2)}%
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Net yield</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {netYield.toFixed(2)}%
              </span>
            </div>
            <div className="w-full bg-primary/10 rounded-full h-2 mt-1">
              <div
                className="bg-gradient-to-r from-primary to-teal-500 h-2 rounded-full"
                style={{ width: `${Math.min(100, netYield * 5)}%` }}
              />
            </div>
            <p className="text-xs text-secondary">Net yield vs. UK average gross rental yield ~5%</p>
          </div>

          {/* Long-let comparison */}
          <div
            className={`animate-slide-up rounded-xl border p-5 flex flex-col gap-3 hover:shadow-lg transition-all duration-300 ${
              shortLetWins
                ? "border-green-300 bg-gradient-to-br from-green-50/50 to-emerald-50/50 hover:border-green-400"
                : "border-primary/20 bg-gradient-to-br from-surface to-amber-50/20 hover:border-amber-400/40 hover:scale-[1.01]"
            }`}
            style={{ animationDelay: '200ms' }}
          >
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <line x1="3" y1="9" x2="21" y2="9"/>
                <line x1="9" y1="21" x2="9" y2="9"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">
                Short-Let vs. Long-Let
              </p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Short-let net/yr</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(netIncomeAfterFixed))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Long-let net/yr</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(longLetRent * 12))}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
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
          <div className="animate-slide-up rounded-xl border border-amber-200/60 bg-gradient-to-br from-amber-50/50 to-orange-50/30 p-4 flex flex-col gap-2 hover:border-amber-300 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-amber-800" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <p className="text-xs font-semibold text-amber-800 uppercase tracking-wider">
                Tax treatment note
              </p>
            </div>
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Furnished Holiday Let (FHL):</strong> Qualifies for plant &amp; machinery capital allowances. Mortgage interest attracts a 20% tax credit (marginal rate relief was removed from April 2020). <strong>Standard AST:</strong> Mortgage interest also attracts a 20% tax credit, but no FHL capital allowances. Tax treatment depends on your income bracket and whether you use a company structure.
            </p>
          </div>
        </div>
      </div>

      {/* Profitability Comparison Chart */}
      <div className="animate-slide-up rounded-xl border border-primary/20 bg-gradient-to-br from-surface to-teal-50/20 p-6 flex flex-col gap-4 hover:border-teal-500/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '300ms' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10"/>
              <line x1="12" y1="20" x2="12" y2="4"/>
              <line x1="6" y1="20" x2="6" y2="14"/>
            </svg>
            <p className="text-sm font-semibold text-primary">Short-Let vs Long-Let Comparison</p>
          </div>
          <div className="flex gap-4 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-primary rounded" />
              Net Income
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-red-400 rounded" />
              Costs
            </span>
          </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                type="number"
                tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`}
                tick={{ fontSize: 11, fill: '#6b7280' }}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 12, fill: '#6b7280' }}
                width={70}
              />
              <Tooltip
                formatter={(value: number) => formatGBP(value)}
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="costs" name="Costs" fill="#f87171" stackId="a" radius={[0, 0, 0, 0]} />
              <Bar dataKey="net" name="Net Income" fill="#1e3a5f" stackId="a" radius={[0, 4, 4, 0]}>
                {comparisonData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.isShortLet ? '#1e3a5f' : '#10b981'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 bg-primary rounded" />
            <span>Short-let net: {formatGBP(Math.round(netIncomeAfterFixed))}/yr</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 bg-emerald-500 rounded" />
            <span>Long-let net: {formatGBP(Math.round(longLetRent * 12))}/yr</span>
          </div>
        </div>
        <p className={`text-sm font-semibold ${shortLetWins ? 'text-green-600' : 'text-red-600'}`}>
          {shortLetWins ? `Short-let earns ${formatGBP(Math.round(shortLetAdvantage))} more per year` : `Long-let earns ${formatGBP(Math.round(Math.abs(shortLetAdvantage)))} more per year`}
        </p>
      </div>

      {/* UK market context */}
      <div className="animate-slide-up rounded-xl border border-primary/20 bg-gradient-to-br from-surface to-teal-50/20 p-6 flex flex-col gap-3 hover:border-teal-500/30 hover:shadow-lg hover:scale-[1.01] transition-all duration-300" style={{ animationDelay: '350ms' }}>
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          <p className="text-sm font-semibold text-primary">UK Short-Let Market Context</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { city: "London", occupancy: "65–70%", note: "High nightly rates, strong demand" },
            { city: "Edinburgh", occupancy: "70–75%", note: "Festival drives peak demand" },
            { city: "Bath / Oxford", occupancy: "60–68%", note: "Popular short-let markets" },
          ].map(({ city, occupancy, note }) => (
            <div key={city} className="flex flex-col gap-1 group transition-all duration-200 hover:bg-primary/5 p-3 -mx-3 rounded-xl">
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
