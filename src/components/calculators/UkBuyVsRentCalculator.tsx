// src/components/calculators/UkBuyVsRentCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";

/** UK stamp duty rates (2024–25, England & Wales, main residence) */
function computeStampDuty(price: number): number {
  if (price <= 125000) return 0;
  if (price <= 250000) return (price - 125000) * 0.02;
  if (price <= 925000) return 2500 + (price - 250000) * 0.05;
  if (price <= 1500000) return 37500 + (price - 925000) * 0.1;
  return 93750 + (price - 1500000) * 0.12;
}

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

  const depositAmt = propertyPrice * (depositPct / 100);
  const loanAmt = propertyPrice - depositAmt;
  const stampDuty = computeStampDuty(propertyPrice);
  const monthlyRate = mortgageRate / 100 / 12;
  const totalMonths = mortgageYears * 12;

  // Monthly mortgage payment (repayment formula)
  const monthlyPayment =
    monthlyRate > 0 && totalMonths > 0
      ? (loanAmt * (monthlyRate * Math.pow(1 + monthlyRate, totalMonths))) /
        (Math.pow(1 + monthlyRate, totalMonths) - 1)
      : 0;

  let outstandingBalance = loanAmt;
  let cumBuyCost = stampDuty + depositAmt; // upfront costs
  let cumRentCost = 0;
  let depositInvested = depositAmt;
  let totalInterestPaid = 0;

  const years: YearlyBreakdown[] = [];

  for (let y = 1; y <= 10; y++) {
    let yearInterest = 0;
    let yearPrincipal = 0;
    let yearMortgagePayment = 0;

    // Simulate 12 months of mortgage payments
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

    // Opportunity cost: deposit growing in investment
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

  // Break-even rent-to-buy ratio: what monthly rent would make buying break even?
  // Solve: totalRentCost = totalBuyCost → sum of rent payments over 10 years = totalBuyCost
  // Assuming flat rent (no inflation) for simplicity: rent * 12 * 10 ≈ totalBuyCost
  // With inflation, break-even is more complex; we compute a ratio based on year 1 costs
  const buyYear1Cost =
    years[0].mortgagePayment +
    years[0].maintenanceCost +
    years[0].homeInsurance +
    years[0].groundRent;
  const breakEvenMonthlyRent = (totalBuyCost - depositAmt * (1 + investmentReturn / 100) ** 10) / (12 * 10);
  const currentRatio = monthlyRent / (monthlyPayment > 0 ? monthlyPayment : 1);
  const breakEvenRatio = breakEvenMonthlyRent > 0 ? breakEvenMonthlyRent / (monthlyPayment > 0 ? monthlyPayment : 1) : 0;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT — Inputs */}
        <div className="flex flex-col gap-6">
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
            formatValue={(v) => `${v} years`}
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
        </div>

        {/* RIGHT — Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label={buyWins ? "Buying Wins" : "Renting Wins"}
            value={formatGBP(Math.round(savings))}
            sublabel={`10-year saving (${buyWins ? "buy" : "rent"} is cheaper)`}
            variant={buyWins ? "primary" : "neutral"}
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              10-Year Cost Summary
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Buying total cost</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(totalBuyCost))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Renting total cost</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(totalRentCost))}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Difference</span>
              <span
                className={`text-sm font-bold tabular-nums ${
                  buyWins ? "text-green-700" : "text-red-600"
                }`}
              >
                {buyWins ? "" : "+"}
                {formatGBP(Math.round(savings))}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Key Metrics
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Loan amount</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(loanAmt))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Monthly mortgage</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(monthlyPayment)}/mo
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Upfront costs (SDLT + deposit)</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                {formatGBP(Math.round(stampDuty + depositAmt))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Total mortgage interest (10yr)</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                {formatGBP(Math.round(totalInterestPaid))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Property value (yr 10)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(Math.round(lastYear.propertyValue))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Equity at yr 10</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {formatGBP(Math.round(lastYear.equity))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Mortgage outstanding (yr 10)</span>
              <span className="text-sm font-semibold text-secondary tabular-nums">
                {formatGBP(Math.round(lastYear.outstandingMortgage))}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">
              Break-Even Analysis
            </p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Rent-to-mortgage ratio</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {(currentRatio * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Break-even rent</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(Math.max(0, breakEvenMonthlyRent))}/mo
              </span>
            </div>
            <p className="text-xs text-secondary leading-relaxed">
              At {formatGBP2(Math.max(0, breakEvenMonthlyRent))}/mo rent, buying and renting cost the same over 10 years.
            </p>
          </div>
        </div>
      </div>

      {/* Year-by-year table */}
      <div className="flex flex-col gap-4">
        <h2 className="font-serif text-2xl text-primary">Year-by-Year Breakdown</h2>
        <div className="overflow-x-auto rounded-card border border-primary/20">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface border-b border-primary/20">
                <th className="text-left px-4 py-3 text-xs font-medium text-primary">Year</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-primary">Mortgage</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-primary">Interest</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-primary">Maint.</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-primary">Property Value</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-primary">Equity</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-primary">Rent Cost</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-primary">Cum. Buy</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-primary">Cum. Rent</th>
              </tr>
            </thead>
            <tbody>
              {years.map((yr) => (
                <tr key={yr.year} className="border-b border-primary/10 hover:bg-surface/60">
                  <td className="px-4 py-3 font-medium text-primary tabular-nums">{yr.year}</td>
                  <td className="text-right px-4 py-3 text-secondary tabular-nums">
                    {formatGBP(Math.round(yr.mortgagePayment))}
                  </td>
                  <td className="text-right px-4 py-3 text-secondary tabular-nums">
                    {formatGBP(Math.round(yr.interestPaid))}
                  </td>
                  <td className="text-right px-4 py-3 text-secondary tabular-nums">
                    {formatGBP(Math.round(yr.maintenanceCost))}
                  </td>
                  <td className="text-right px-4 py-3 text-secondary tabular-nums">
                    {formatGBP(Math.round(yr.propertyValue))}
                  </td>
                  <td className="text-right px-4 py-3 text-green-700 font-semibold tabular-nums">
                    {formatGBP(Math.round(yr.equity))}
                  </td>
                  <td className="text-right px-4 py-3 text-secondary tabular-nums">
                    {formatGBP(Math.round(yr.rentCost))}
                  </td>
                  <td className="text-right px-4 py-3 text-secondary tabular-nums">
                    {formatGBP(Math.round(yr.cumulativeBuyCost))}
                  </td>
                  <td className="text-right px-4 py-3 text-secondary tabular-nums">
                    {formatGBP(Math.round(yr.cumulativeRentCost))}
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
