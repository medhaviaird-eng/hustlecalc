"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

function formatGBP2(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

export function UkEmergencyFundCalculator() {
  const [monthlyExpenses, setMonthlyExpenses] = useState(1500);
  const [savings, setSavings] = useState(5000);
  const [monthlySaveRate, setMonthlySaveRate] = useState(300);
  const [monthsTarget, setMonthsTarget] = useState(6);

  const target = monthlyExpenses * monthsTarget;
  const shortfall = Math.max(0, target - savings);
  const monthsToBuild = monthlySaveRate > 0 ? Math.ceil(shortfall / monthlySaveRate) : 999;
  const currentMonths = monthlyExpenses > 0 ? savings / monthlyExpenses : 0;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Monthly expenses (burn rate)"
            prefix="£"
            value={monthlyExpenses.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setMonthlyExpenses(Number(raw) || 0);
            }}
            helper="Everything you spend per month — rent, food, bills, debts"
          />
          <InputField
            label="Current emergency savings"
            prefix="£"
            value={savings.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setSavings(Number(raw) || 0);
            }}
          />
          <SliderInput
            label="Monthly savings rate"
            value={monthlySaveRate}
            onChange={setMonthlySaveRate}
            min={0}
            max={3000}
            step={25}
            formatValue={(v) => `£${v}/month`}
          />
          <SliderInput
            label="Target: months of expenses"
            value={monthsTarget}
            onChange={setMonthsTarget}
            min={1}
            max={18}
            step={1}
            formatValue={(v) => `${v} months`}
          />

          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>3 / 6 / 12 month rule:</strong> 3 months is a minimum (job loss could last 3-6 months). 6 months is standard for most people. 12 months is recommended for freelancers, self-employed, or single-income households with dependents.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Target Fund"
            value={formatGBP(Math.round(target))}
            sublabel={`${monthsTarget} months at ${formatGBP2(monthlyExpenses)}/month`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Progress</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Current savings</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(savings)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Target</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(target))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Shortfall</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(shortfall))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3">
              <div className="w-full bg-primary/10 rounded-full h-3 mb-2">
                <div
                  className="bg-primary h-3 rounded-full transition-all"
                  style={{ width: `${Math.min(100, (savings / target) * 100)}%` }}
                />
              </div>
              <p className="text-xs text-secondary text-right">
                {Math.round((savings / target) * 100)}% funded
              </p>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Time to Build</p>
            {[
              { months: 3, label: "3-month fund" },
              { months: 6, label: "6-month fund" },
              { months: 12, label: "12-month fund" },
            ].map(({ months, label }) => {
              const t = monthlyExpenses * months;
              const shortfall = Math.max(0, t - savings);
              const mo = monthlySaveRate > 0 ? Math.ceil(shortfall / monthlySaveRate) : 999;
              return (
                <div key={months} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-secondary">{label}</span>
                  <span className={`text-sm font-semibold tabular-nums ${months === monthsTarget ? "text-primary" : "text-secondary"}`}>
                    {mo > 120 ? "N/A" : `${mo} months`}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">How Long Savings Last</p>
            <p className="font-serif text-2xl text-primary">{currentMonths.toFixed(1)} months</p>
            <p className="text-xs text-secondary mt-1">of expenses covered by current savings</p>
          </div>
        </div>
      </div>
    </div>
  );
}
