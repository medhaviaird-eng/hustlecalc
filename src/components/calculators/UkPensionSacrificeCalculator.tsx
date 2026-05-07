// src/components/calculators/UkPensionSacrificeCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";
import { computeFullUkTaxBreakdown, type Country } from "@/lib/uk-tax-engine";

export function UkPensionSacrificeCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(45000);
  const [contributionAnnual, setContributionAnnual] = useState(5000);
  const [isSalarySacrifice, setIsSalarySacrifice] = useState(false);
  const [country, setCountry] = useState<Country>("england");

  const noPensionResult = computeFullUkTaxBreakdown({
    grossAnnual,
    country,
    studentLoanPlan: "none",
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  });

  const pensionResult = computeFullUkTaxBreakdown({
    grossAnnual,
    country,
    studentLoanPlan: "none",
    pensionContributionAnnual: isSalarySacrifice ? 0 : contributionAnnual,
    salarySacrificeAnnual: isSalarySacrifice ? contributionAnnual : 0,
    giftAidAnnual: 0,
  });

  const niSaving = isSalarySacrifice
    ? Math.max(0, grossAnnual - 9100) * 0.138 - Math.max(0, grossAnnual - contributionAnnual - 9100) * 0.138
    : 0;

  const takeHomeReduction = noPensionResult.netAnnual - pensionResult.netAnnual;
  const taxSaving = noPensionResult.incomeTax - pensionResult.incomeTax;
  const niSavingAmt = noPensionResult.nationalInsurance - pensionResult.nationalInsurance;

  const marginalRate = grossAnnual > 125140 ? 0.45 : grossAnnual > 37700 ? 0.40 : 0.20;
  const reliefValue = contributionAnnual * marginalRate;
  const realCost = Math.max(0, contributionAnnual - reliefValue - niSaving);

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={grossAnnual.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(Number(raw) || 0);
            }}
          />

          <SliderInput
            label="Annual pension contribution"
            value={contributionAnnual}
            onChange={setContributionAnnual}
            min={0}
            max={Math.min(60000, grossAnnual)}
            step={500}
            formatValue={(v) => `£${v.toLocaleString()}`}
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-primary">Salary Sacrifice</span>
              <button
                onClick={() => setIsSalarySacrifice(!isSalarySacrifice)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
                  isSalarySacrifice ? "bg-primary" : "bg-primary/20"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                    isSalarySacrifice ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
            <p className="text-xs text-secondary">
              {isSalarySacrifice
                ? "Reduces gross — saves income tax AND NI. Employer also saves NI."
                : "Relief at source: pension provider reclaims basic rate. NI still paid on full salary."}
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-primary">Country</span>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value as Country)}
              className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="england">England & Wales</option>
              <option value="scotland">Scotland</option>
              <option value="northern_ireland">Northern Ireland</option>
            </select>
          </div>

          {grossAnnual > 100000 && (
            <div className="bg-green-50 border border-green-300 rounded-card p-4">
              <p className="text-xs text-green-800 font-medium">Pension more valuable at this income</p>
              <p className="text-xs text-green-700 mt-1">
                Personal allowance tapers above £100,000. Pension contributions reduce taxable income, potentially restoring your PA.
              </p>
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Real Cost to You"
            value={formatGBP(Math.round(Math.max(0, contributionAnnual - reliefValue - niSaving)))}
            sublabel={`£${contributionAnnual.toLocaleString()} gross costs £X net after savings`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Savings Breakdown</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross contribution</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(contributionAnnual)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Income tax saved</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                -{formatGBP(Math.round(taxSaving))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">NI saved (you)</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                -{formatGBP(Math.round(niSavingAmt))}
              </span>
            </div>
            {isSalarySacrifice && niSaving > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Employer NI saved</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">
                  -{formatGBP(Math.round(niSaving))}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net cost (take-home loss)</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                -{formatGBP(Math.round(takeHomeReduction))}
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Take-Home Impact</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Without pension</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(noPensionResult.netMonthly)}/mo
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">With pension</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP2(pensionResult.netMonthly)}/mo
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Monthly difference</span>
              <span className="text-sm font-bold text-primary tabular-nums">
                -{formatGBP2(takeHomeReduction / 12)}/mo
              </span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">
              Relief Efficiency
            </p>
            <p className="font-serif text-2xl text-primary leading-tight">
              {(marginalRate * 100).toFixed(0)}%
            </p>
            <p className="text-xs text-secondary mt-1">
              You save {(marginalRate * 100).toFixed(0)}p per £1 contributed as a {(marginalRate >= 0.40 ? "higher" : "basic")} rate taxpayer
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}