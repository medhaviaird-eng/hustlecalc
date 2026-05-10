"use client";

import { useState, useMemo } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP } from "@/lib/uk-tax-engine";
import { ISA_LIMITS, SAVINGS_ACCOUNT_TYPES } from "@/lib/uk-tax-data";
import { validateCurrency } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface IsaTypeConfig {
  id: string;
  label: string;
  annualLimit: number;
  typicalRate: number;
}

const ISA_TYPES: IsaTypeConfig[] = [
  { id: "stocks", label: "Stocks & Shares ISA", annualLimit: ISA_LIMITS.stocksAndShares, typicalRate: 7.0 },
  { id: "cash", label: "Cash ISA", annualLimit: ISA_LIMITS.cash, typicalRate: SAVINGS_ACCOUNT_TYPES.find(a => a.id === "isa_easy")?.typicalRate ?? 3.50 },
  { id: "lifetime", label: "Lifetime ISA (LISA)", annualLimit: ISA_LIMITS.lifetime, typicalRate: SAVINGS_ACCOUNT_TYPES.find(a => a.id === "lisa")?.typicalRate ?? 4.25 },
];

const LISA_BONUS_RATE = 0.25;
const LISA_MAX_ANNUAL_CONTRIBUTION = ISA_LIMITS.lifetime;

type IsaTypeId = "stocks" | "cash" | "lifetime";

function clampPositive(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(value, max));
}

function calcFutureValue(
  principal: number,
  monthlyContrib: number,
  annualRate: number,
  years: number
): number {
  const safePrincipal = Number.isFinite(principal) ? Math.max(0, principal) : 0;
  const safeMonthly = Number.isFinite(monthlyContrib) ? Math.max(0, monthlyContrib) : 0;
  const safeRate = Number.isFinite(annualRate) ? Math.max(0, annualRate) : 0;
  const safeYears = Number.isFinite(years) ? Math.max(0, Math.floor(years)) : 0;

  const r = safeRate / 100 / 12;
  const n = safeYears * 12;

  if (n === 0) return safePrincipal;
  if (r === 0) return safePrincipal + safeMonthly * n;
  const lumpFuture = safePrincipal * Math.pow(1 + r, n);
  const monthlyFuture = safeMonthly * ((Math.pow(1 + r, n) - 1) / r);
  return lumpFuture + monthlyFuture;
}

interface AnnualSummaryYear {
  year: number;
  age: number;
  contributions: number;
  growth: number;
  total: number;
  lisaBonus: number;
}

function generateAnnualSummaryCSV(
  startAge: number,
  lumpSum: number,
  monthlyCapped: number,
  annualRate: number,
  years: number,
  isaType: string
): string {
  const rows: AnnualSummaryYear[] = [];
  const isLifetime = isaType === "lifetime";
  const annualContribsForLISA = isLifetime ? Math.min(monthlyCapped * 12, LISA_MAX_ANNUAL_CONTRIBUTION) : 0;

  for (let yr = 0; yr <= years; yr++) {
    const rYr = annualRate / 100 / 12;
    const nYr = yr * 12;
    const lumpFV = lumpSum * Math.pow(1 + rYr, nYr);
    const monthlyFV = monthlyCapped > 0 && rYr > 0
      ? monthlyCapped * ((Math.pow(1 + rYr, nYr) - 1) / rYr)
      : monthlyCapped * nYr;
    const totalVal = lumpFV + monthlyFV;
    const contribs = lumpSum + monthlyCapped * nYr;
    const growth = totalVal - contribs;

    let lisaBonusFV = 0;
    if (isLifetime && annualContribsForLISA > 0) {
      const lisaBonusMonthlyYr = annualContribsForLISA * LISA_BONUS_RATE / 12;
      lisaBonusFV = rYr > 0
        ? lisaBonusMonthlyYr * ((Math.pow(1 + rYr, nYr) - 1) / rYr)
        : lisaBonusMonthlyYr * nYr;
    }
    const totalWithLISA = isLifetime ? totalVal + lisaBonusFV : totalVal;

    rows.push({
      year: yr,
      age: startAge + yr,
      contributions: Math.round(contribs),
      growth: Math.round(growth),
      total: Math.round(totalWithLISA),
      lisaBonus: isLifetime ? Math.round(lisaBonusFV) : 0,
    });
  }

  const headers = ["Year", "Age", "Total Contributions", "Investment Growth", "ISA Balance", "LISA Bonus"];
  const csvRows = rows.map((r) =>
    [r.year, r.age, r.contributions, r.growth, r.total, r.lisaBonus].join(",")
  );

  return [headers.join(","), ...csvRows].join("\n");
}

function downloadCSV(content: string, filename: string): void {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function UkIsaCalculator() {
  const [lumpSum, setLumpSum] = useState(5000);
  const [monthly, setMonthly] = useState(200);
  const [isaType, setIsaType] = useState<IsaTypeId>("stocks");
  const [years, setYears] = useState(10);

  const isaConfig = ISA_TYPES.find((t) => t.id === isaType) ?? ISA_TYPES[0];
  const { annualLimit, typicalRate } = isaConfig;

  const monthlyCapped = useMemo(() => {
    return clampPositive(monthly, annualLimit);
  }, [monthly, annualLimit]);

  const { lumpFuture, monthlyFuture, totalFuture } = useMemo(() => {
    const r = typicalRate / 100 / 12;
    const n = years * 12;
    const lumpFV = lumpSum * Math.pow(1 + r, n);
    const monthlyFV = monthlyCapped > 0 && r > 0
      ? monthlyCapped * ((Math.pow(1 + r, n) - 1) / r)
      : monthlyCapped * n;
    return { lumpFuture: lumpFV, monthlyFuture: monthlyFV, totalFuture: lumpFV + monthlyFV };
  }, [lumpSum, monthlyCapped, typicalRate, years]);

  const lisaBonusFuture = useMemo(() => {
    if (isaType !== "lifetime") return 0;
    const r = typicalRate / 100 / 12;
    const n = years * 12;
    const annualContribsForLISA = Math.min(monthlyCapped * 12, LISA_MAX_ANNUAL_CONTRIBUTION);
    const lisaBonusMonthly = annualContribsForLISA * LISA_BONUS_RATE / 12;
    if (lisaBonusMonthly <= 0 || r <= 0) return lisaBonusMonthly * n;
    return lisaBonusMonthly * ((Math.pow(1 + r, n) - 1) / r);
  }, [isaType, monthlyCapped, typicalRate, years]);

  const totalWithBonus = isaType === "lifetime" ? lumpFuture + monthlyFuture + lisaBonusFuture : totalFuture;

  const projectionData = useMemo(() => {
    return Array.from({ length: years + 1 }, (_, yr) => {
      const rYr = typicalRate / 100 / 12;
      const nYr = yr * 12;
      const lumpFV = lumpSum * Math.pow(1 + rYr, nYr);
      const monthlyFV = monthlyCapped > 0 && rYr > 0
        ? monthlyCapped * ((Math.pow(1 + rYr, nYr) - 1) / rYr)
        : monthlyCapped * nYr;
      const totalVal = lumpFV + monthlyFV;
      const contribs = lumpSum + monthlyCapped * nYr;

      const annualContribsForLISA = Math.min(monthlyCapped * 12, LISA_MAX_ANNUAL_CONTRIBUTION);
      const lisaBonusMonthlyYr = annualContribsForLISA * LISA_BONUS_RATE / 12;
      const lisaBonusFV = lisaBonusMonthlyYr > 0 && rYr > 0
        ? lisaBonusMonthlyYr * ((Math.pow(1 + rYr, nYr) - 1) / rYr)
        : lisaBonusMonthlyYr * nYr;
      const totalWithLISA = isaType === "lifetime" ? totalVal + lisaBonusFV : totalVal;

      const doubleVal = calcFutureValue(lumpSum * 2, monthlyCapped * 2, typicalRate, yr);
      const halfVal = calcFutureValue(Math.max(0, lumpSum / 2), Math.max(0, monthlyCapped / 2), typicalRate, yr);
      const maxVal = calcFutureValue(0, annualLimit / 12, typicalRate, yr);

      return {
        year: yr,
        contributions: Math.round(contribs),
        growth: Math.round(totalVal - contribs),
        total: Math.round(totalWithLISA),
        doubleTotal: Math.round(doubleVal),
        halfTotal: Math.round(halfVal),
        maxTotal: Math.round(maxVal),
      };
    });
  }, [years, lumpSum, monthlyCapped, typicalRate, isaType, annualLimit]);

  const projectionBreakdownRows = [
    { label: "Lump sum at end", amount: Math.round(lumpFuture) },
    { label: "Contributions at end", amount: Math.round(monthlyFuture) },
    { label: "Total growth", amount: Math.round(totalFuture - lumpSum - monthlyFuture) },
  ];

  const periodRows = [5, 10, 20, 30].map((yr) => {
    const rYr = typicalRate / 100 / 12;
    const nYr = yr * 12;
    const lumpFV = lumpSum * Math.pow(1 + rYr, nYr);
    const monthlyFV = monthlyCapped > 0 && rYr > 0
      ? monthlyCapped * ((Math.pow(1 + rYr, nYr) - 1) / rYr)
      : monthlyCapped * nYr;
    const baseVal = lumpFV + monthlyFV;
    const annualContribsForLISA = Math.min(monthlyCapped * 12, LISA_MAX_ANNUAL_CONTRIBUTION);
    const lisaBonusFV = isaType === "lifetime"
      ? (annualContribsForLISA * LISA_BONUS_RATE / 12) * ((Math.pow(1 + rYr, nYr) - 1) / rYr)
      : 0;
    return { years: yr, value: isaType === "lifetime" ? baseVal + lisaBonusFV : baseVal };
  });

  const resultsSummary = `ISA type: ${isaConfig.label}, Lump sum: ${formatGBP(lumpSum)}, Monthly: ${formatGBP(monthly)}, Rate: ${typicalRate}%, Period: ${years} years, Projected value: ${formatGBP(Math.round(isaType === "lifetime" ? totalWithBonus : totalFuture))}`;

  return (
    <>
      <CalculatorActions calculatorName="ISA Growth" resultsSummary={resultsSummary} />
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-emerald-500/10 border border-primary/15 p-6">
        <div className="absolute -top-8 -right-8 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-emerald-600 flex items-center justify-center shadow-lg shadow-primary/20">
            <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
              <line x1="12" y1="22.08" x2="12" y2="12"/>
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-primary">ISA Growth Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Project your ISA savings with compound growth over time</p>
          </div>
        </div>
      </div>

      <CalculatorShell
        header={
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
              <line x1="12" y1="22.08" x2="12" y2="12"/>
            </svg>
            <p className="text-xs uppercase tracking-wider text-primary font-medium">ISA Configuration</p>
          </div>
        }
        left={
          <>
            <SelectField
              label="ISA type"
              value={isaType}
              onChange={(e) => {
                const newType = e.target.value;
                const validType = ISA_TYPES.find((t) => t.id === newType);
                if (validType) {
                  setIsaType(newType as IsaTypeId);
                }
              }}
              options={ISA_TYPES.map((t) => ({ value: t.id, label: t.label }))}
            />

            <InputField
              label="Starting lump sum"
              prefix="£"
              value={lumpSum.toString()}
              max={10000000}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                const parsed = parseInt(raw, 10);
                setLumpSum(validateCurrency(parsed, 10000000));
              }}
            />

            <SliderInput
              label="Monthly contribution"
              value={monthly}
              onChange={setMonthly}
              min={0}
              max={annualLimit / 12}
              step={10}
              formatValue={(v) => `£${v}/month`}
              helper={`Annual limit: £${annualLimit.toLocaleString()} (${isaConfig.label})`}
            />

            <SliderInput
              label="Investment period"
              value={years}
              onChange={setYears}
              min={1}
              max={40}
              step={1}
              formatValue={(v) => `${v} years`}
            />

            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Note:</strong> Growth rates are illustrative estimates, not guaranteed. Stocks & Shares ISAs can go down as well as up. Past performance is not a reliable indicator of future results.
              </p>
            </div>
          </>
        }
        right={
          <>
            <ResultCard
              label={`Projected Value (${years}yr)`}
              value={formatGBP(Math.round(isaType === "lifetime" ? totalWithBonus : totalFuture))}
              sublabel={isaType === "lifetime" ? "incl. £1 bonus per £4 saved" : `at ${typicalRate}% avg growth`}
              variant="primary"
            />

            <div className="rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="1" x2="12" y2="23"/>
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Projection Breakdown</p>
              </div>
              {projectionBreakdownRows.map(({ label, amount }) => (
                <div key={label} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">{label}</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(amount)}</span>
                </div>
              ))}
              {isaType === "lifetime" && (
                <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">LISA bonus (25%)</span>
                  <span className="text-sm font-semibold text-green-700 tabular-nums">+{formatGBP(Math.round(lisaBonusFuture))}</span>
                </div>
              )}
              <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
                <span className="text-sm font-semibold text-primary">Total</span>
                <span className="text-sm font-bold text-primary tabular-nums">
                  {formatGBP(Math.round(isaType === "lifetime" ? totalWithBonus : totalFuture))}
                </span>
              </div>
            </div>

            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
                  <polyline points="17 6 23 6 23 12"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Annual Growth at Different Periods</p>
              </div>
              {periodRows.map(({ years: yr, value }) => (
                <div key={yr} className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
                  <span className="text-sm text-secondary">{yr} years</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(value))}</span>
                </div>
              ))}
            </div>

            <div className="rounded-card border border-primary/20 bg-surface p-5">
              <div className="flex items-center gap-2 mb-3">
                <svg className="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="12" y1="18" x2="12" y2="12"/>
                  <line x1="9" y1="15" x2="15" y2="15"/>
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Export Summary</p>
              </div>
              <p className="text-xs text-secondary mb-3 leading-relaxed">
                Download a year-by-year breakdown of your ISA projections as a CSV file.
              </p>
              <button
                type="button"
                onClick={() => {
                  const csv = generateAnnualSummaryCSV(30, lumpSum, monthlyCapped, typicalRate, years, isaType);
                  downloadCSV(csv, `isa-projection-${isaType}-${new Date().toISOString().split('T')[0]}.csv`);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white text-sm font-medium rounded-xl hover:bg-primary/90 transition-all duration-200 shadow-md hover:shadow-lg"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                  <polyline points="7 10 12 15 17 10"/>
                  <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                Download Annual Summary (CSV)
              </button>
            </div>
          </>
        }
      />

      <div className="flex items-center gap-4">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        <span className="text-xs text-secondary/60 uppercase tracking-widest font-medium">Projection</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-surface via-surface to-primary/5 border border-primary/15 p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-md shadow-primary/20">
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10"/>
                <line x1="12" y1="20" x2="12" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="14"/>
              </svg>
            </div>
            <p className="text-sm font-bold text-primary">Compound Growth Projection</p>
          </div>
          <div className="flex gap-4 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-primary rounded" />
              Current
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-emerald-500 rounded" />
              Double
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-amber-500 rounded" />
              Half
            </span>
          </div>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={projectionData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="year"
                tickFormatter={(v) => `Yr ${v}`}
                tick={{ fontSize: 11, fill: '#6b7280' }}
              />
              <YAxis
                tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`}
                tick={{ fontSize: 11, fill: '#6b7280' }}
                width={50}
              />
              <Tooltip
                formatter={(value: number) => formatGBP(value)}
                labelFormatter={(label) => `Year ${label}`}
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="halfTotal" name="Half Contrib" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="total" name="Current" fill="#1e3a5f" radius={[4, 4, 0, 0]} />
              <Bar dataKey="doubleTotal" name="Double" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-secondary">
          Comparison showing how different contribution amounts affect your ISA growth over {years} years at {typicalRate}% annual growth.
        </p>
      </div>
    </>
  );
}
