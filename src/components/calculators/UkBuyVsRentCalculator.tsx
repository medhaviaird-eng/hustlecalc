// src/components/calculators/UkBuyVsRentCalculator.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { CalculatorActions } from "@/components/CalculatorActions";

interface YearlyBreakdown {
  year: number;
  mortgagePayment: number;
  interestPaid: number;
  principalPaid: number;
  maintenanceCost: number;
  groundRent: number;
  homeInsurance: number;
  propertyValue: number;
  outstandingMortgage: number;
  equity: number;
  rentCost: number;
  depositOppCost: number;
  cumulativeBuyCost: number;
  cumulativeRentCost: number;
}

export function UkBuyVsRentCalculator() {
  const [propertyPrice, setPropertyPrice] = useState(350000);
  const [depositPct, setDepositPct] = useState(15);
  const [mortgageRate, setMortgageRate] = useState(5.5);
  const [mortgageYears, setMortgageYears] = useState(25);
  const [monthlyRent, setMonthlyRent] = useState(1500);
  const [rentInflation, setRentInflation] = useState(3.0);
  const [investmentReturn, setInvestmentReturn] = useState(6.0);
  const [appreciation, setAppreciation] = useState(3.5);
  const [maintenancePct, setMaintenancePct] = useState(1.5);
  const [groundRent, setGroundRent] = useState(200);
  const [homeInsurance, setHomeInsurance] = useState(350);
  const [apiStampDuty, setApiStampDuty] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);

    fetch("/api/uk-tax/stamp-duty", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyPrice, isFirstTimeBuyer: false, isAdditionalProperty: false, country: "england" }),
      signal: controller.signal,
    })
      .then((res) => { if (!res.ok) throw new Error("API error"); return res.json(); })
      .then((data) => { if (data.stampDuty != null) setApiStampDuty(data.stampDuty); })
      .catch((err) => { if (err.name === "AbortError") return; }).finally(() => { if (!controller.signal.aborted) setIsLoading(false); });

    return () => controller.abort();
  }, [propertyPrice]);

  const depositAmt = propertyPrice * (depositPct / 100);
  const loanAmt = propertyPrice - depositAmt;
  const stampDuty = apiStampDuty ?? 0;
  const monthlyRate = mortgageRate / 100 / 12;
  const totalMonths = mortgageYears * 12;

  const rawMonthlyPayment =
    monthlyRate > 0 && totalMonths > 0
      ? (loanAmt * (monthlyRate * Math.pow(1 + monthlyRate, totalMonths))) /
        (Math.pow(1 + monthlyRate, totalMonths) - 1)
      : 0;
  const monthlyPayment = Math.round(rawMonthlyPayment * 100) / 100;

  let outstandingBalance = loanAmt;
  let cumBuyCost = stampDuty + depositAmt;
  let cumRentCost = 0;
  let depositInvested = depositAmt;
  let totalInterestPaid = 0;

  const years: YearlyBreakdown[] = [];

  for (let y = 1; y <= 10; y++) {
    let yearInterest = 0;
    let yearPrincipal = 0;
    let yearMortgagePayment = 0;

    let balance = outstandingBalance;
    for (let m = 0; m < 12; m++) {
      if (balance > 0) {
        const interest = balance * monthlyRate;
        const principal = Math.min(monthlyPayment - interest, balance);
        yearInterest += interest;
        yearPrincipal += principal;
        yearMortgagePayment += monthlyPayment;
        balance = Math.max(0, balance - principal);
      }
    }

    totalInterestPaid += yearInterest;
    outstandingBalance = Math.max(0, outstandingBalance - yearPrincipal);

    const propertyValue = propertyPrice * Math.pow(1 + appreciation / 100, y);
    const equity = propertyValue - outstandingBalance;
    const annualMaintenance = propertyValue * (maintenancePct / 100);
    const annualInsurance = homeInsurance;
    const annualGroundRent = groundRent * 12;

    const rentCost = monthlyRent * 12 * Math.pow(1 + rentInflation / 100, y - 1);
    cumRentCost += rentCost;

    depositInvested *= 1 + investmentReturn / 100;
    const depositOppCost = depositInvested;

    cumBuyCost += yearMortgagePayment + annualMaintenance + annualInsurance + annualGroundRent;

    years.push({
      year: y,
      mortgagePayment: yearMortgagePayment,
      interestPaid: yearInterest,
      principalPaid: yearPrincipal,
      maintenanceCost: annualMaintenance,
      groundRent: annualGroundRent,
      homeInsurance: annualInsurance,
      propertyValue,
      outstandingMortgage: outstandingBalance,
      equity,
      rentCost,
      depositOppCost,
      cumulativeBuyCost: cumBuyCost,
      cumulativeRentCost: cumRentCost,
    });
  }

  const lastYear = years[years.length - 1];
  const totalBuyCost = lastYear.cumulativeBuyCost;
  const totalRentCost = lastYear.cumulativeRentCost;
  const buyWins = totalBuyCost < totalRentCost;
  const savings = Math.abs(totalBuyCost - totalRentCost);

  const breakEvenMonthlyRent = (totalBuyCost - depositAmt * (1 + investmentReturn / 100) ** 10) / (12 * 10);
  const currentRatio = monthlyRent / (monthlyPayment > 0 ? monthlyPayment : 1);

  const resultsSummary = `Price: ${formatGBP(propertyPrice)} | Rent: ${formatGBP(monthlyRent)}/mo | ${buyWins ? "Buying" : "Renting"} saves ${formatGBP(Math.round(savings))} over 10 years`;

  return (
    <>
      <CalculatorActions calculatorName="UK Buy vs Rent Calculator" resultsSummary={resultsSummary} />
      <CalculatorShell
        header={
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
            <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
            <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                  <polyline points="9 22 9 12 15 12 15 22"/>
                </svg>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Property</p>
                <div className="flex items-center gap-2">
                  <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Buy vs Rent Calculator</h2>
                  {isLoading && (
                    <span className="text-[10px] text-[var(--color-warning)] bg-[var(--color-warning)]/10 px-1.5 py-0.5 rounded border border-[var(--color-warning)]/20 font-medium">
                      syncing
                    </span>
                  )}
                </div>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Compare the true cost of buying versus renting over 10 years</p>
              </div>
            </div>
          </div>
        }
        left={
          <>
            <InputField
              label="Property price"
              prefix="£"
              value={propertyPrice > 0 ? propertyPrice.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setPropertyPrice(Number(raw) || 0);
              }}
              helper={`Stamp duty: ${formatGBP(Math.round(stampDuty))} (included in upfront costs)`}
            />

            <SliderInput
              label="Deposit"
              value={depositPct}
              onChange={setDepositPct}
              min={5}
              max={75}
              step={1}
              formatValue={(v) => `${v}% — ${formatGBP(Math.round(depositAmt))}`}
            />

            <SliderInput
              label="Mortgage rate"
              value={mortgageRate}
              onChange={setMortgageRate}
              min={1}
              max={10}
              step={0.1}
              formatValue={(v) => `${v.toFixed(1)}%`}
            />

            <SliderInput
              label="Mortgage term"
              value={mortgageYears}
              onChange={setMortgageYears}
              min={5}
              max={30}
              step={1}
              formatValue={(v) => `${v} year${v !== 1 ? "s" : ""}`}
            />

            <InputField
              label="Monthly rent (current)"
              prefix="£"
              value={monthlyRent > 0 ? monthlyRent.toString() : ""}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setMonthlyRent(Number(raw) || 0);
              }}
            />

            <SliderInput
              label="Rent inflation rate"
              value={rentInflation}
              onChange={setRentInflation}
              min={0}
              max={8}
              step={0.5}
              formatValue={(v) => `${v.toFixed(1)}%/yr`}
            />

            <SliderInput
              label="Investment return rate (deposit opportunity cost)"
              value={investmentReturn}
              onChange={setInvestmentReturn}
              min={0}
              max={12}
              step={0.5}
              formatValue={(v) => `${v.toFixed(1)}%/yr`}
            />

            <SliderInput
              label="Annual property appreciation"
              value={appreciation}
              onChange={setAppreciation}
              min={-2}
              max={10}
              step={0.5}
              formatValue={(v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)}%/yr`}
            />

            <SliderInput
              label="Maintenance (% of property value)"
              value={maintenancePct}
              onChange={setMaintenancePct}
              min={0}
              max={5}
              step={0.1}
              formatValue={(v) => `${v.toFixed(1)}% — ${formatGBP(Math.round(propertyPrice * (v / 100)))}/yr`}
            />

            <SliderInput
              label="Ground rent"
              value={groundRent}
              onChange={setGroundRent}
              min={0}
              max={1000}
              step={10}
              formatValue={(v) => `${formatGBP(v)}/mo`}
            />

            <SliderInput
              label="Home insurance"
              value={homeInsurance}
              onChange={setHomeInsurance}
              min={0}
              max={2000}
              step={25}
              formatValue={(v) => `${formatGBP(v)}/yr`}
            />
          </>
        }
        right={
          <>
            <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary)]/95 to-[var(--color-primary)]/90 p-6 shadow-xl shadow-[var(--color-primary)]/20 hover:shadow-2xl hover:shadow-[var(--color-primary)]/25 hover:scale-[1.02] transition-all duration-300">
              <ResultCard
                label={buyWins ? "Buying Wins" : "Renting Wins"}
                value={formatGBP(Math.round(savings))}
                sublabel={`10-year saving (${buyWins ? "buy" : "rent"} is cheaper)`}
                variant={buyWins ? "primary" : "neutral"}
              />
            </div>

            <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">10-Year Cost Summary</p>
              {[
                { label: "Buying total cost", value: formatGBP(Math.round(totalBuyCost)) },
                { label: "Renting total cost", value: formatGBP(Math.round(totalRentCost)) },
                { label: "Difference", value: `${buyWins ? "" : "+"}${formatGBP(Math.round(savings))}`, color: buyWins ? "text-[var(--color-success)]" : "text-[var(--color-error)]" },
              ].map(({ label, value, color }) => (
                <div key={label} className={`flex items-start justify-between gap-3 ${label === "Difference" ? "border-t border-[var(--color-primary)]/10 pt-3" : ""}`}>
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className={`text-sm font-semibold tabular-nums ${color || "text-[var(--color-text-primary)]"}`}>{value}</span>
                </div>
              ))}
            </div>

            <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Key Metrics</p>
              {[
                { label: "Loan amount", value: formatGBP(Math.round(loanAmt)) },
                { label: "Monthly mortgage", value: `${formatGBP2(monthlyPayment)}/mo` },
                { label: "Upfront costs (SDLT + deposit)", value: formatGBP(Math.round(stampDuty + depositAmt)), color: "text-[var(--color-error)]" },
                { label: "Total mortgage interest (10yr)", value: formatGBP(Math.round(totalInterestPaid)), color: "text-[var(--color-error)]" },
                { label: "Property value (yr 10)", value: formatGBP(Math.round(lastYear.propertyValue)) },
                { label: "Equity at yr 10", value: formatGBP(Math.round(lastYear.equity)), color: "text-[var(--color-success)]" },
                { label: "Mortgage outstanding (yr 10)", value: formatGBP(Math.round(lastYear.outstandingMortgage)) },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className={`text-sm font-semibold tabular-nums ${color || ""}`}>{value}</span>
                </div>
              ))}
            </div>

            <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3">
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Break-Even Analysis</p>
              {[
                { label: "Rent-to-mortgage ratio", value: `${(currentRatio * 100).toFixed(1)}%` },
                { label: "Break-even rent", value: `${formatGBP2(Math.max(0, breakEvenMonthlyRent))}/mo` },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-[var(--color-text-secondary)]">{label}</span>
                  <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">{value}</span>
                </div>
              ))}
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                At {formatGBP2(Math.max(0, breakEvenMonthlyRent))}/mo rent, buying and renting cost the same over 10 years.
              </p>
            </div>
          </>
        }
      />

      <div className="flex flex-col gap-4">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)]">Year-by-Year Breakdown</h2>
        <div className="overflow-x-auto rounded-card border border-[var(--color-primary)]/20">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[var(--color-surface)] border-b border-[var(--color-primary)]/20">
                <th className="text-left px-4 py-3 text-xs font-medium text-[var(--color-text-primary)]">Year</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-[var(--color-text-primary)]">Mortgage</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-[var(--color-text-primary)]">Interest</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-[var(--color-text-primary)]">Maint.</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-[var(--color-text-primary)]">Property Value</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-[var(--color-text-primary)]">Equity</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-[var(--color-text-primary)]">Rent Cost</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-[var(--color-text-primary)]">Cum. Buy</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-[var(--color-text-primary)]">Cum. Rent</th>
              </tr>
            </thead>
            <tbody>
              {years.map((yr) => (
                <tr key={yr.year} className="border-b border-[var(--color-primary)]/10 hover:bg-[var(--color-surface)]/60">
                  <td className="px-4 py-3 font-medium text-[var(--color-text-primary)] tabular-nums">{yr.year}</td>
                  <td className="text-right px-4 py-3 text-[var(--color-text-secondary)] tabular-nums">{formatGBP(Math.round(yr.mortgagePayment))}</td>
                  <td className="text-right px-4 py-3 text-[var(--color-text-secondary)] tabular-nums">{formatGBP(Math.round(yr.interestPaid))}</td>
                  <td className="text-right px-4 py-3 text-[var(--color-text-secondary)] tabular-nums">{formatGBP(Math.round(yr.maintenanceCost))}</td>
                  <td className="text-right px-4 py-3 text-[var(--color-text-secondary)] tabular-nums">{formatGBP(Math.round(yr.propertyValue))}</td>
                  <td className="text-right px-4 py-3 text-[var(--color-success)] font-semibold tabular-nums">{formatGBP(Math.round(yr.equity))}</td>
                  <td className="text-right px-4 py-3 text-[var(--color-text-secondary)] tabular-nums">{formatGBP(Math.round(yr.rentCost))}</td>
                  <td className="text-right px-4 py-3 text-[var(--color-text-secondary)] tabular-nums">{formatGBP(Math.round(yr.cumulativeBuyCost))}</td>
                  <td className="text-right px-4 py-3 text-[var(--color-text-secondary)] tabular-nums">{formatGBP(Math.round(yr.cumulativeRentCost))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
