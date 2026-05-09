// src/components/calculators/UkSavingsAccountComparison.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { validateCurrency, validatePositiveNumber } from "@/lib/validation";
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

function formatGBP(n: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

function formatGBP0(n: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

// UK Savings Account Types with typical rates (2024-25)
const ACCOUNT_TYPES = [
  {
    id: "easy_access",
    name: "Easy Access",
    description: "Withdraw anytime, no penalties",
    typicalRate: 3.25,
    icon: "🔓",
  },
  {
    id: "notice_30",
    name: "30-Day Notice",
    description: "30 days notice for withdrawals",
    typicalRate: 4.10,
    icon: "📅",
  },
  {
    id: "notice_90",
    name: "90-Day Notice",
    description: "90 days notice for withdrawals",
    typicalRate: 4.45,
    icon: "🗓️",
  },
  {
    id: "fixed_1yr",
    name: "1-Year Fixed Rate",
    description: "Locked in for 1 year",
    typicalRate: 4.75,
    icon: "🔐",
  },
  {
    id: "fixed_2yr",
    name: "2-Year Fixed Rate",
    description: "Locked in for 2 years",
    typicalRate: 4.50,
    icon: "🏦",
  },
  {
    id: "isa_easy",
    name: "Cash ISA (Easy Access)",
    description: "Tax-free savings",
    typicalRate: 3.50,
    icon: "💷",
  },
  {
    id: "isa_fixed",
    name: "ISA (Fixed Rate)",
    description: "Tax-free, fixed term",
    typicalRate: 4.00,
    icon: "📒",
  },
  {
    id: "lisa",
    name: "Lifetime ISA",
    description: "25% bonus, property/retirement",
    typicalRate: 4.25,
    icon: "🏠",
  },
];

// Calculate future value with monthly contributions
function calcFutureValue(
  principal: number,
  monthlyContrib: number,
  annualRate: number,
  years: number
): number {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  if (r === 0) return principal + monthlyContrib * n;
  const lumpFuture = principal * Math.pow(1 + r, n);
  const monthlyFuture = monthlyContrib * ((Math.pow(1 + r, n) - 1) / r);
  return lumpFuture + monthlyFuture;
}

interface AccountResult {
  id: string;
  name: string;
  icon: string;
  rate: number;
  finalValue: number;
  totalContribs: number;
  interestEarned: number;
  taxFreeInterest?: number;
}

export function UkSavingsAccountComparison() {
  const [deposit, setDeposit] = useState(5000);
  const [monthly, setMonthly] = useState(200);
  const [years, setYears] = useState(5);
  const [showISATax, setShowISATax] = useState(true);

  // Calculate results for all account types
  const results: AccountResult[] = ACCOUNT_TYPES.map((account) => {
    const finalValue = calcFutureValue(deposit, monthly, account.typicalRate, years);
    const totalContribs = deposit + monthly * years * 12;
    const interestEarned = finalValue - totalContribs;

    return {
      id: account.id,
      name: account.name,
      icon: account.icon,
      rate: account.typicalRate,
      finalValue,
      totalContribs,
      interestEarned,
      taxFreeInterest: account.id.includes("isa") ? interestEarned : undefined,
    };
  }).sort((a, b) => b.finalValue - a.finalValue);

  const bestAccount = results[0];
  const chartData = results.map((r) => ({
    name: r.name.replace(" (Easy Access)", "").replace(" (Fixed Rate)", ""),
    interest: Math.round(r.interestEarned),
    total: Math.round(r.finalValue),
    contribs: Math.round(r.totalContribs),
  }));

  return (
    <div className="flex flex-col gap-10">
      {/* Decorative header with blur orbs */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500/10 via-primary/5 to-blue-500/10 border border-primary/15 p-6 animate-slide-up" style={{ animationDelay: '0ms' }}>
        <div className="absolute -top-6 -right-6 w-32 h-32 bg-emerald-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/15 rounded-full blur-2xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-blue-500/5 rounded-full blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-primary flex items-center justify-center shadow-lg shadow-emerald-500/20 ring-1 ring-white/10">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0H5m14 0l2-1M3 7l2 1M9 7l2 1M15 7l2 1M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              <path d="M12 12v4M8 14h8"/>
            </svg>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-primary">Savings Account Comparison</h2>
            <p className="text-sm text-secondary">Compare different savings accounts and project your returns</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <div className="animate-slide-up" style={{ animationDelay: '50ms' }}>
            <InputField
              label="Initial deposit"
              prefix="£"
              value={deposit.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setDeposit(validateCurrency(Number(raw) || 0, 10_000_000));
              }}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
            <SliderInput
              label="Monthly contribution"
              value={monthly}
              onChange={setMonthly}
              min={0}
              max={2000}
              step={50}
              formatValue={(v) => `£${v}/month`}
            />
          </div>

          <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
            <SliderInput
              label="Investment period"
              value={years}
              onChange={setYears}
              min={1}
              max={10}
              step={1}
              formatValue={(v) => `${v} year${v !== 1 ? 's' : ''}`}
            />
          </div>

          <div className="flex items-center gap-3 animate-slide-up rounded-xl bg-primary/5 border border-primary/20 p-4 hover:shadow-md hover:shadow-primary/10 hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '200ms' }}>
            <input
              type="checkbox"
              id="showISATax"
              checked={showISATax}
              onChange={(e) => setShowISATax(e.target.checked)}
              className="w-4 h-4 rounded border-primary/30 text-primary focus:ring-primary"
            />
            <label htmlFor="showISATax" className="text-sm text-primary font-medium">
              Show tax-adjusted comparison (20% tax on non-ISA interest)
            </label>
          </div>

          <div className="bg-gradient-to-r from-blue-50/80 to-blue-50/40 border border-blue-200/60 rounded-xl p-5 animate-slide-up hover:shadow-lg hover:shadow-blue-500/10 transition-all duration-300" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center gap-2 mb-2">
              <svg className="w-4 h-4 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 16v-4M12 8h.01"/>
              </svg>
              <p className="text-xs uppercase tracking-wider text-blue-700 font-medium">Key Facts</p>
            </div>
            <p className="text-sm text-blue-800 leading-relaxed">
              <strong>Personal Savings Allowance (PSA):</strong> Basic rate taxpayers can earn £1,000 interest tax-free. Higher rate taxpayers get £500. Additional rate taxpayers get no PSA. ISAs provide unlimited tax-free interest.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up rounded-2xl bg-gradient-to-br from-green-600 via-green-600/95 to-green-600/90 p-6 shadow-xl shadow-green-600/20 hover:shadow-2xl hover:shadow-green-600/25 hover:scale-[1.02] transition-all duration-300" style={{ animationDelay: '50ms' }}>
            <ResultCard
              label="Best Option"
              value={bestAccount.name}
              sublabel={`${bestAccount.rate}% AER, ${formatGBP0(Math.round(bestAccount.finalValue))} after ${years}yr`}
              variant="primary"
            />
          </div>

          <div className="animate-slide-up rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-lg hover:shadow-primary/10 hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                <svg className="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Total at End</p>
            </div>
            {results.slice(0, 4).map((r, i) => (
              <div key={r.id} className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1.5 rounded-lg hover:scale-[1.01]">
                <span className="text-sm text-secondary flex items-center gap-2">
                  <span className="text-base">{r.icon}</span>
                  <span className={i === 0 ? 'font-semibold text-primary' : ''}>{r.name}</span>
                </span>
                <span className={`text-sm font-semibold tabular-nums ${i === 0 ? 'text-primary' : 'text-primary'}`}>
                  {formatGBP0(Math.round(r.finalValue))}
                </span>
              </div>
            ))}
            {results.length > 4 && (
              <p className="text-xs text-secondary text-center pt-2">
                + {results.length - 4} more options shown in chart
              </p>
            )}
          </div>

          <div className="animate-slide-up rounded-2xl border border-emerald-200/60 bg-gradient-to-br from-emerald-50/50 to-emerald-50/20 p-5 flex flex-col gap-3 hover:shadow-lg hover:shadow-emerald-500/10 hover:border-emerald-300/60 transition-all duration-300" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-sm">
                <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
                  <polyline points="17 6 23 6 23 12"/>
                </svg>
              </div>
              <p className="text-xs uppercase tracking-wider text-emerald-700 font-medium">Interest Earned</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-emerald-500/5 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary group-hover:text-primary transition-colors">Total contributions</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP0(Math.round(deposit + monthly * years * 12))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
              <span className="text-sm text-secondary">Best account interest</span>
              <span className="text-sm font-semibold text-green-600 tabular-nums">+{formatGBP0(Math.round(bestAccount.interestEarned))}</span>
            </div>
            {showISATax && (
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/5 -mx-2 px-2 py-1 rounded">
                <span className="text-sm text-secondary">ISA tax saving</span>
                <span className="text-sm font-semibold text-green-600 tabular-nums">+{formatGBP0(Math.round(Math.max(0, (bestAccount.interestEarned || 0) - 1000) * 0.20))}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section divider */}
      <div className="flex items-center gap-4 animate-slide-up" style={{ animationDelay: '150ms' }}>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        <span className="text-xs text-secondary/60 uppercase tracking-widest font-medium">Chart</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      </div>

      {/* Comparison Chart */}
      <div className="relative overflow-hidden animate-slide-up rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-6 flex flex-col gap-4 hover:shadow-lg hover:shadow-primary/10 hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '200ms' }}>
        <div className="absolute -top-8 -right-8 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl" />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
              <svg className="w-5 h-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10"/>
                <line x1="12" y1="20" x2="12" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="14"/>
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-primary">Account Comparison</p>
              <p className="text-xs text-secondary">Projected returns over {years} year{years !== 1 ? 's' : ''}</p>
            </div>
          </div>
          <div className="flex gap-4 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-green-500 rounded" />
              Interest
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-primary rounded" />
              Contributions
            </span>
          </div>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fill: '#6b7280' }}
                angle={-30}
                textAnchor="end"
                height={60}
              />
              <YAxis
                tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`}
                tick={{ fontSize: 11, fill: '#6b7280' }}
                width={55}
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
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="contribs" name="Contributions" fill="#1e3a5f" radius={[4, 4, 0, 0]} />
              <Bar dataKey="interest" name="Interest" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-secondary">
          Comparison based on £{formatGBP0(deposit)} initial deposit + £{monthly}/month for {years} year{years !== 1 ? 's' : ''}. Rates are typical AER (Annual Equivalent Rate).
        </p>
      </div>

      {/* Account Details Table */}
      <div className="relative overflow-hidden animate-slide-up rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-6 flex flex-col gap-4 hover:shadow-lg hover:shadow-primary/10 hover:border-primary/30 transition-all duration-300" style={{ animationDelay: '250ms' }}>
        <div className="absolute -top-4 -right-4 w-20 h-20 bg-blue-500/10 rounded-full blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
            <svg className="w-5 h-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="8" y1="6" x2="21" y2="6"/>
              <line x1="8" y1="12" x2="21" y2="12"/>
              <line x1="8" y1="18" x2="21" y2="18"/>
              <line x1="3" y1="6" x2="3.01" y2="6"/>
              <line x1="3" y1="12" x2="3.01" y2="12"/>
              <line x1="3" y1="18" x2="3.01" y2="18"/>
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-primary">Full Comparison Table</p>
            <p className="text-xs text-secondary">All account types ranked by final value</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-primary/10">
                <th className="text-left pb-3 pr-4 font-semibold text-primary">Account Type</th>
                <th className="text-right pb-3 px-2 font-semibold text-primary">Rate (AER)</th>
                <th className="text-right pb-3 px-2 font-semibold text-primary">Final Value</th>
                <th className="text-right pb-3 px-2 font-semibold text-primary">Interest</th>
                <th className="text-right pb-3 pl-2 font-semibold text-primary">Tax-Free?</th>
              </tr>
            </thead>
            <tbody className="space-y-2">
              {results.map((r, i) => (
                <tr
                  key={r.id}
                  className={`border-b border-primary/5 hover:bg-primary/5 cursor-pointer transition-all duration-150 ${i === 0 ? 'bg-green-50/50 hover:bg-green-100/50' : ''}`}
                >
                  <td className="py-3 pr-4">
                    <span className="font-semibold text-primary flex items-center gap-2">
                      {i === 0 && <span className="text-green-600">★</span>}
                      <span>{r.icon}</span>
                      {r.name}
                    </span>
                    <br />
                    <span className="text-xs text-secondary">
                      {ACCOUNT_TYPES.find((a) => a.id === r.id)?.description}
                    </span>
                  </td>
                  <td className="text-right px-2 font-semibold text-primary tabular-nums">
                    {r.rate.toFixed(2)}%
                  </td>
                  <td className="text-right px-2 font-semibold text-primary tabular-nums">
                    {formatGBP0(Math.round(r.finalValue))}
                  </td>
                  <td className="text-right px-2 font-semibold text-green-600 tabular-nums">
                    +{formatGBP0(Math.round(r.interestEarned))}
                  </td>
                  <td className="text-right pl-2">
                    {r.taxFreeInterest !== undefined ? (
                      <span className="text-xs font-semibold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                        YES
                      </span>
                    ) : (
                      <span className="text-xs text-secondary">No</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
