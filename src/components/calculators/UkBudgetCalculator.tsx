"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";

export function UkBudgetCalculator() {
  const [netMonthly, setNetMonthly] = useState(2500);
  const [rent, setRent] = useState(900);
  const [bills, setBills] = useState(300);
  const [food, setFood] = useState(250);
  const [transport, setTransport] = useState(100);
  const [subscriptions, setSubscriptions] = useState(80);
  const [discretionary, setDiscretionary] = useState(300);
  const [savings, setSavings] = useState(300);

  const needs = rent + bills + food + transport;
  const wants = subscriptions + discretionary;
  const total = needs + wants + savings;
  const savingsPercent = (savings / netMonthly) * 100;
  const needsPercent = (needs / netMonthly) * 100;
  const wantsPercent = (wants / netMonthly) * 100;
  const overBudget = Math.max(0, total - netMonthly);

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-5">
          <InputField
            label="Monthly net income"
            prefix="£"
            value={netMonthly.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setNetMonthly(Number(raw) || 0);
            }}
          />

          <div className="p-4 bg-surface border border-primary/20 rounded-card flex flex-col gap-3">
            <p className="text-sm font-semibold text-primary">Needs (50% target)</p>
            <SliderInput label="Rent / mortgage" value={rent} onChange={setRent} min={0} max={netMonthly} step={25} formatValue={(v) => `£${v}`} />
            <SliderInput label="Bills (utilities, insurance, phone)" value={bills} onChange={setBills} min={0} max={netMonthly} step={10} formatValue={(v) => `£${v}`} />
            <SliderInput label="Food & groceries" value={food} onChange={setFood} min={0} max={netMonthly} step={10} formatValue={(v) => `£${v}`} />
            <SliderInput label="Transport" value={transport} onChange={setTransport} min={0} max={netMonthly} step={10} formatValue={(v) => `£${v}`} />
          </div>

          <div className="p-4 bg-surface border border-primary/20 rounded-card flex flex-col gap-3">
            <p className="text-sm font-semibold text-primary">Wants (30% target)</p>
            <SliderInput label="Subscriptions (Netflix, gym, etc.)" value={subscriptions} onChange={setSubscriptions} min={0} max={netMonthly} step={5} formatValue={(v) => `£${v}`} />
            <SliderInput label="Discretionary (dining, shopping, entertainment)" value={discretionary} onChange={setDiscretionary} min={0} max={netMonthly} step={10} formatValue={(v) => `£${v}`} />
          </div>

          <SliderInput
            label="Savings / debt repayment"
            value={savings}
            onChange={setSavings}
            min={0}
            max={netMonthly}
            step={25}
            formatValue={(v) => `£${v}`}
          />
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {overBudget > 0 ? (
            <ResultCard
              label="Over Budget By"
              value={formatGBP(Math.round(overBudget))}
              sublabel="You're spending more than you earn"
              variant="primary"
            />
          ) : (
            <ResultCard
              label="Monthly Surplus"
              value={formatGBP(Math.round(netMonthly - total))}
              sublabel="You're on track"
              variant="primary"
            />
          )}

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">50/30/20 Breakdown</p>
            {[
              { label: "Needs", amount: needs, percent: needsPercent, target: 50, color: "#0F4C5C" },
              { label: "Wants", amount: wants, percent: wantsPercent, target: 30, color: "#C9A84C" },
              { label: "Savings", amount: savings, percent: savingsPercent, target: 20, color: "#4A7C59" },
            ].map(({ label, amount, percent, target, color }) => {
              const onTrack = Math.abs(percent - target) <= 10;
              return (
                <div key={label}>
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <span className="text-sm text-secondary">{label} ({target}%)</span>
                    <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(amount)} ({percent.toFixed(0)}%)</span>
                  </div>
                  <div className="w-full bg-primary/10 rounded-full h-2 mb-2">
                    <div className="h-2 rounded-full transition-all" style={{ width: `${Math.min(100, percent)}%`, backgroundColor: color }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">What to Focus On</p>
            {savingsPercent < 20 && (
              <p className="text-xs text-amber-800">⚠ Savings below 20% — review discretionary spending first.</p>
            )}
            {needsPercent > 55 && (
              <p className="text-xs text-amber-800">⚠ Needs above 55% — consider whether rent is affordable or if a move is needed.</p>
            )}
            {savingsPercent >= 20 && needsPercent <= 55 && (
              <p className="text-xs text-green-700">✓ Your budget is well-balanced.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
