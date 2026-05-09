"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2, getMarginalRate } from "@/lib/uk-tax-engine";
import { validateCurrency, clampNumber } from "@/lib/validation";
import { PENSION_ANNUAL_ALLOWANCE, STATE_PENSION, SCOTTISH_TAX_BANDS } from "@/lib/uk-tax-data";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

type Country = "england" | "scotland" | "wales" | "northern_ireland";
type RetirementAge = 55 | 57 | 60 | 65;

// 2024/25 annuity rates (approximate, per £100,000 of pension — age dependent)
// Source: Canada Life / LV= indicative rates
const ANNUITY_RATES: Record<RetirementAge, number> = {
  55: 0.042,  // 4.2% per annum
  57: 0.045,  // 4.5%
  60: 0.050,  // 5.0%
  65: 0.060,  // 6.0%
};

const STATE_PENSION_ANNUAL = STATE_PENSION.fullNewStatePension * 52;

function computeDrawdownTax(
  annualWithdrawal: number,
  statePension: number,
  country: Country
): number {
  const totalIncome = statePension + annualWithdrawal;
  const personalAllowance = 12570;
  const incomeAbovePA = Math.max(0, totalIncome - personalAllowance);

  // Scotland has distinct tax bands; rest of UK shares same structure
  if (country === "scotland") {
    const { starterRate, basicRate, intermediateRate, higherRate, advancedRate, topRate } = SCOTTISH_TAX_BANDS;

    let tax = 0;
    let remaining = incomeAbovePA;

    // Starter rate 19% (band: 2306 - 13991)
    if (remaining > starterRate.threshold) {
      const starterBand = Math.min(remaining, starterRate.threshold);
      tax += starterBand * starterRate.rate;
      remaining -= starterBand;
    } else {
      return 0; // All income within personal allowance
    }

    // Basic rate 20% (band: 13991 - 25100)
    const basicBandWidth = basicRate.threshold - starterRate.threshold;
    if (remaining > 0) {
      const basicBand = Math.min(remaining, basicBandWidth);
      tax += basicBand * basicRate.rate;
      remaining -= basicBand;
    }

    // Intermediate rate 21% (band: 25100 - 43137)
    const intermediateBandWidth = intermediateRate.threshold - basicRate.threshold;
    if (remaining > 0) {
      const intermediateBand = Math.min(remaining, intermediateBandWidth);
      tax += intermediateBand * intermediateRate.rate;
      remaining -= intermediateBand;
    }

    // Higher rate 42% (band: 43137 - 125140)
    const higherBandWidth = higherRate.threshold - intermediateRate.threshold;
    if (remaining > 0) {
      const higherBand = Math.min(remaining, higherBandWidth);
      tax += higherBand * higherRate.rate;
      remaining -= higherBand;
    }

    // Advanced rate 45% (band: 125140 - infinity)
    const advancedBandWidth = advancedRate.threshold - higherRate.threshold;
    if (remaining > 0) {
      const advancedBand = Math.min(remaining, advancedBandWidth);
      tax += advancedBand * advancedRate.rate;
      remaining -= advancedBand;
    }

    // Top rate 47%
    if (remaining > 0) {
      tax += remaining * topRate.rate;
    }

    // Subtract state pension tax (state pension is included in total income but has its own treatment)
    const pensionAbovePA = Math.max(0, statePension - personalAllowance);
    if (pensionAbovePA <= 0) return Math.max(0, tax);

    // Recalculate pension's share of tax using Scotland bands
    const pensionIncome = pensionAbovePA;
    let pensionTax = 0;
    let pensionRemaining = pensionIncome;

    if (pensionRemaining > starterRate.threshold) {
      const starterBand = Math.min(pensionRemaining, starterRate.threshold);
      pensionTax += starterBand * starterRate.rate;
      pensionRemaining -= starterBand;
    }
    const pBasicBandWidth = basicRate.threshold - starterRate.threshold;
    if (pensionRemaining > 0) {
      const basicBand = Math.min(pensionRemaining, pBasicBandWidth);
      pensionTax += basicBand * basicRate.rate;
      pensionRemaining -= basicBand;
    }
    const pIntermediateBandWidth = intermediateRate.threshold - basicRate.threshold;
    if (pensionRemaining > 0) {
      const intermediateBand = Math.min(pensionRemaining, pIntermediateBandWidth);
      pensionTax += intermediateBand * intermediateRate.rate;
      pensionRemaining -= intermediateBand;
    }
    const pHigherBandWidth = higherRate.threshold - intermediateRate.threshold;
    if (pensionRemaining > 0) {
      const higherBand = Math.min(pensionRemaining, pHigherBandWidth);
      pensionTax += higherBand * higherRate.rate;
      pensionRemaining -= higherBand;
    }
    const pAdvancedBandWidth = advancedRate.threshold - higherRate.threshold;
    if (pensionRemaining > 0) {
      const advancedBand = Math.min(pensionRemaining, pAdvancedBandWidth);
      pensionTax += advancedBand * advancedRate.rate;
      pensionRemaining -= advancedBand;
    }
    if (pensionRemaining > 0) {
      pensionTax += pensionRemaining * topRate.rate;
    }

    return Math.max(0, tax - pensionTax);
  }

  // England/Wales/Northern Ireland income tax bands
  const basicThreshold = personalAllowance + 37700;
  const higherThreshold = personalAllowance + 37700 + 125140;

  let tax = 0;
  let remaining = incomeAbovePA;

  // Basic rate 20%
  const basicBand = Math.min(remaining, Math.max(0, basicThreshold - personalAllowance));
  tax += basicBand * 0.20;
  remaining -= basicBand;

  // Higher rate 40%
  if (remaining > 0) {
    const higherBand = Math.min(remaining, higherThreshold - basicThreshold);
    tax += higherBand * 0.40;
    remaining -= higherBand;
  }

  // Additional rate 45%
  if (remaining > 0) {
    tax += remaining * 0.45;
  }

  // Minus tax on state pension portion already included
  // (We've taxed total income; need to isolate pension portion tax)
  const pensionAbovePA = Math.max(0, statePension - personalAllowance);
  const pensionBasic = Math.min(pensionAbovePA, basicBand);
  const pensionHigher = pensionAbovePA - pensionBasic;
  const statePensionTax =
    pensionBasic * 0.20 +
    pensionHigher * 0.40 +
    Math.max(0, pensionAbovePA - pensionBasic - pensionHigher) * 0.40;

  return Math.max(0, tax - statePensionTax);
}

function projectDrawdown(
  fund: number,
  annualWithdrawal: number,
  growthRate: number,
  inflationRate: number,
  years: number,
  statePension: number,
  country: Country
) {
  const data = [];
  let remaining = fund;
  let inflatedWithdrawal = annualWithdrawal;

  for (let yr = 0; yr <= years; yr++) {
    if (yr > 0) {
      inflatedWithdrawal = annualWithdrawal * Math.pow(1 + inflationRate / 100, yr - 1);
      remaining = remaining * (1 + growthRate / 100) - inflatedWithdrawal;
      if (remaining < 0) remaining = 0;
    }
    const tax = computeDrawdownTax(inflatedWithdrawal, statePension, country);
    const netAnnual = inflatedWithdrawal - tax;
    const cumulativeNet = netAnnual * yr;
    data.push({
      year: yr,
      fund: Math.round(Math.max(0, remaining)),
      withdrawal: Math.round(inflatedWithdrawal),
      tax: Math.round(tax),
      netAnnual: Math.round(netAnnual),
      cumulativeNet: Math.round(cumulativeNet),
    });
    if (remaining <= 0) break;
  }
  return data;
}

function projectAnnuity(pensionPurchase: number, annuityRate: number, years: number) {
  const annualIncome = pensionPurchase * annuityRate;
  const data = [];
  for (let yr = 0; yr <= years; yr++) {
    const cumulativeGross = annualIncome * yr;
    data.push({
      year: yr,
      fund: 0,
      withdrawal: Math.round(annualIncome),
      tax: 0,
      netAnnual: Math.round(annualIncome),
      cumulativeNet: Math.round(cumulativeGross),
    });
  }
  return data;
}

export function UkPensionWithdrawalCalculator() {
  // Core inputs
  const [pensionFund, setPensionFund] = useState(300000);
  const [retirementAge, setRetirementAge] = useState<RetirementAge>(65);
  const [retirementDuration, setRetirementDuration] = useState(25);
  const [annualWithdrawal, setAnnualWithdrawal] = useState(20000);
  const [growthRate, setGrowthRate] = useState(5);
  const [inflationRate, setInflationRate] = useState(2.5);
  const [country, setCountry] = useState<Country>("england");
  const [lumpSumTaken, setLumpSumTaken] = useState(true);

  // Computed values
  const taxFreeLumpSum = lumpSumTaken ? pensionFund * 0.25 : 0;
  const remainingAfterUFPLS = pensionFund - taxFreeLumpSum;

  // Annuity rate based on retirement age
  const annuityRate = ANNUITY_RATES[retirementAge];
  const annuityAnnualIncome = remainingAfterUFPLS * annuityRate;
  const annuityTax = computeDrawdownTax(annuityAnnualIncome, STATE_PENSION_ANNUAL, country);
  const annuityNetAnnual = annuityAnnualIncome - annuityTax;

  // Drawdown calculations
  const drawdownData = useMemo(
    () =>
      projectDrawdown(
        remainingAfterUFPLS,
        annualWithdrawal,
        growthRate,
        inflationRate,
        retirementDuration,
        STATE_PENSION_ANNUAL,
        country
      ),
    [remainingAfterUFPLS, annualWithdrawal, growthRate, inflationRate, retirementDuration, country]
  );

  const annuityData = useMemo(
    () => projectAnnuity(remainingAfterUFPLS, annuityRate, retirementDuration),
    [remainingAfterUFPLS, annuityRate, retirementDuration]
  );

  // Combined data for chart (fund remaining over time)
  const chartData = useMemo(() => {
    return Array.from({ length: retirementDuration + 1 }, (_, i) => ({
      year: i,
      drawdown: drawdownData[i]?.fund ?? 0,
      annuity: annuityData[i]?.fund ?? 0,
    }));
  }, [drawdownData, annuityData, retirementDuration]);

  // Summary figures
  const drawdownFinalFund = drawdownData[drawdownData.length - 1]?.fund ?? 0;
  const drawdownTotalNet =
    drawdownData.reduce((sum, d) => sum + d.netAnnual, 0) +
    (lumpSumTaken ? taxFreeLumpSum : 0);
  const drawdownTotalTax = drawdownData.reduce((sum, d) => sum + d.tax, 0);

  const annuityTotalNet =
    annuityData.reduce((sum, d) => sum + d.netAnnual, 0) +
    (lumpSumTaken ? taxFreeLumpSum : 0);

  const marginalRate = getMarginalRate(
    annualWithdrawal + STATE_PENSION_ANNUAL,
    country
  );

  // Country labels
  const countryLabels: Record<Country, string> = {
    england: "England & Wales",
    scotland: "Scotland",
    northern_ireland: "Northern Ireland",
    wales: "Wales",
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-surface via-primary/5 to-primary/10 p-6 animate-fade-in-up">
        <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-accent/10 to-primary/5 rounded-full -translate-y-1/2 translate-x-1/4 blur-2xl" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-accent/10 to-primary/5 rounded-full translate-y-1/2 -translate-x-1/4 blur-2xl" />
        <div className="absolute top-4 right-12 w-3 h-3 bg-accent/40 rounded-full animate-pulse" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20 border border-primary/20">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
              <polyline points="3.29 7 12 12 20.71 7" />
              <line x1="12" y1="22" x2="12" y2="12" />
            </svg>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-accent font-semibold mb-0.5">Retirement Planning</p>
            <h2 className="font-serif text-2xl text-primary">Pension Withdrawal Calculator</h2>
            <p className="text-sm text-secondary mt-0.5">Compare drawdown vs annuity tax implications for your UK pension</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* LEFT: Inputs */}
        <div className="flex flex-col gap-6">
          {/* Fund Section */}
          <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-4 animate-fade-in-up hover:border-primary/30 hover:shadow-md transition-all duration-300">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="M12 9v6M9 12h6" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Pension Fund</p>
            </div>
            <InputField
              label="Total pension fund value"
              prefix="£"
              value={pensionFund.toString()}
              onChange={(v) => {
                const raw = v.replace(/[^0-9]/g, "");
                setPensionFund(validateCurrency(Number(raw) || 0));
              }}
            />
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="lumpSum"
                checked={lumpSumTaken}
                onChange={(e) => setLumpSumTaken(e.target.checked)}
                className="w-4 h-4 rounded border-primary/30 text-primary focus:ring-primary"
              />
              <label htmlFor="lumpSum" className="text-sm text-primary font-medium">
                Take 25% tax-free lump sum ({formatGBP(Math.round(pensionFund * 0.25))})
              </label>
            </div>
            <div className="bg-primary/5 rounded-lg p-3">
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs text-secondary">Remaining after lump sum</span>
                <span className="text-xs font-semibold text-primary tabular-nums">
                  {formatGBP(remainingAfterUFPLS)}
                </span>
              </div>
            </div>
          </div>

          {/* Retirement Section */}
          <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-4 animate-fade-in-up hover:border-primary/30 hover:shadow-md transition-all duration-300" style={{ animationDelay: "50ms" }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Retirement Timing</p>
            </div>
            <SelectField
              label="Retirement age"
              value={retirementAge}
              onChange={(e) => setRetirementAge(Number(e.target.value) as RetirementAge)}
              options={[
                { value: "55", label: "55 (current minimum)" },
                { value: "57", label: "57 (from 2028)" },
                { value: "60", label: "60" },
                { value: "65", label: "65" },
              ]}
            />
            <SliderInput
              label="Retirement duration"
              value={retirementDuration}
              onChange={(v) => setRetirementDuration(clampNumber(v, 5, 50))}
              min={5}
              max={50}
              step={1}
              formatValue={(v) => `${v} years`}
            />
            <SelectField
              label="Tax region"
              value={country}
              onChange={(e) => setCountry(e.target.value as Country)}
              options={[
                { value: "england", label: "England & Wales" },
                { value: "scotland", label: "Scotland" },
                { value: "wales", label: "Wales" },
                { value: "northern_ireland", label: "Northern Ireland" },
              ]}
            />
          </div>

          {/* Drawdown Section */}
          <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-4 animate-fade-in-up hover:border-primary/30 hover:shadow-md transition-all duration-300" style={{ animationDelay: "100ms" }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Flexible Drawdown Settings</p>
            </div>
            <SliderInput
              label="Annual withdrawal target"
              value={annualWithdrawal}
              onChange={(v) => setAnnualWithdrawal(clampNumber(v, 0, Math.min(pensionFund, 200000)))}
              min={0}
              max={Math.min(pensionFund, 200000)}
              step={500}
              formatValue={(v) => `£${v.toLocaleString()}/yr`}
            />
            <SliderInput
              label="Expected fund growth rate"
              value={growthRate}
              onChange={(v) => setGrowthRate(clampNumber(v, 0, 12))}
              min={0}
              max={12}
              step={0.5}
              formatValue={(v) => `${v}%`}
            />
            <SliderInput
              label="Inflation rate"
              value={inflationRate}
              onChange={(v) => setInflationRate(clampNumber(v, 0, 10))}
              min={0}
              max={10}
              step={0.5}
              formatValue={(v) => `${v}%`}
            />
            <div className="bg-primary/5 rounded-lg p-3 flex items-start justify-between gap-3">
              <span className="text-xs text-secondary">Marginal tax rate on withdrawals</span>
              <span className="text-xs font-semibold text-primary tabular-nums">
                {(marginalRate * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Info box */}
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-2xl p-4 animate-fade-in-up hover:shadow-md transition-all duration-300" style={{ animationDelay: "150ms" }}>
            <div className="flex items-start gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600 mt-0.5 flex-shrink-0">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>2024/25 UK Rules:</strong> You can access your pension from age 55 (rising to 57 from 6 April 2028). The first 25% is tax-free; the remainder is taxed as income. State Pension ({formatGBP(STATE_PENSION_ANNUAL)}/yr) is included in income calculations for tax purposes.
              </p>
            </div>
          </div>

          {drawdownFinalFund <= 0 && retirementDuration > 0 && (
            <div className="bg-red-50 border border-red-300 rounded-card p-4 animate-slide-up hover:bg-red-100/50 transition-colors">
              <div className="flex items-start gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-600 mt-0.5 flex-shrink-0">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
                <p className="text-xs text-red-800 leading-relaxed">
                  <strong>Fund depleted:</strong> At your current withdrawal rate, the pension fund runs out before the end of retirement. Consider reducing annual withdrawals or increasing growth assumptions.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          {/* Drawdown Result */}
          <ResultCard
            label="Flexible Drawdown — Total Net Income"
            value={formatGBP(Math.round(drawdownTotalNet))}
            sublabel={`Over ${retirementDuration} years after tax`}
            variant="primary"
          />

          {/* Annuity Result */}
          <ResultCard
            label="Annuity Purchase — Total Gross Income"
            value={formatGBP(Math.round(annuityTotalNet))}
            sublabel={`Over ${retirementDuration} years (before tax)`}
            variant="accent"
          />

          {/* Comparison Card */}
          <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-fade-in-up hover:border-primary/30 hover:shadow-md transition-all duration-300" style={{ animationDelay: "100ms" }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M9 7h6M9 11h6M9 15h4" />
                <rect x="3" y="3" width="18" height="18" rx="2" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Withdrawal Strategy Comparison</p>
            </div>
            {/* Drawdown row */}
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Annual drawdown (gross)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(annualWithdrawal)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Tax on drawdown/yr</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">
                -{formatGBP(Math.round(computeDrawdownTax(annualWithdrawal, STATE_PENSION_ANNUAL, country)))}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Net drawdown/yr</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">
                {formatGBP(Math.round(annualWithdrawal - computeDrawdownTax(annualWithdrawal, STATE_PENSION_ANNUAL, country)))}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Tax-free lump sum</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(taxFreeLumpSum))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Fund remaining (end)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {drawdownFinalFund > 0 ? formatGBP(drawdownFinalFund) : "Depleted"}
              </span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total net income (drawdown)</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(drawdownTotalNet))}</span>
            </div>
          </div>

          {/* Annuity Card */}
          <div className="rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/5 to-surface p-5 flex flex-col gap-3 animate-fade-in-up hover:border-accent/50 hover:shadow-md transition-all duration-300" style={{ animationDelay: "150ms" }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-accent font-medium">Annuity Purchase ({retirementAge}y)</p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Annuity rate</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{(annuityRate * 100).toFixed(1)}%</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Annual annuity income</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(Math.round(annuityAnnualIncome))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Tax on annuity/yr</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP(Math.round(annuityTax))}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded-lg transition-all duration-200">
              <span className="text-sm text-secondary">Net annuity/yr</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">{formatGBP(Math.round(annuityNetAnnual))}</span>
            </div>
            <div className="border-t border-accent/20 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Total gross income (annuity)</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(annuityTotalNet))}</span>
            </div>
          </div>

          {/* State Pension Card */}
          <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 animate-fade-in-up hover:border-primary/30 hover:shadow-md transition-all duration-300" style={{ animationDelay: "200ms" }}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">State Pension (2024/25)</p>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Annual State Pension</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(STATE_PENSION_ANNUAL)}</span>
            </div>
            <div className="flex items-start justify-between gap-3 hover:bg-primary/5 p-2 -mx-2 rounded transition-colors">
              <span className="text-sm text-secondary">Weekly</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP2(STATE_PENSION_ANNUAL / 52)}</span>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs text-blue-800">
                <strong>Note:</strong> State Pension is included in your total income for tax calculations. Your pension withdrawals stack on top for tax purposes.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Fund Projection Chart */}
      <div className="animate-fade-in-up rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-6 flex flex-col gap-4 hover:border-primary/30 hover:shadow-md transition-all" style={{ animationDelay: "250ms" }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-sm">
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-primary">Fund Value Over Retirement</p>
          </div>
          <div className="flex gap-4 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-primary rounded" />
              Flexible Drawdown
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-accent/50 rounded" />
              Annuity (no fund left)
            </span>
          </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="year"
                tickFormatter={(v) => `Yr ${v}`}
                tick={{ fontSize: 11, fill: "#6b7280" }}
              />
              <YAxis
                tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`}
                tick={{ fontSize: 11, fill: "#6b7280" }}
                width={55}
              />
              <Tooltip
                formatter={(value: number) => formatGBP(value)}
                labelFormatter={(label) => `Year ${label}`}
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Line
                type="monotone"
                dataKey="drawdown"
                name="Drawdown Fund"
                stroke="#1e3a5f"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="annuity"
                name="Annuity Fund"
                stroke="#94a3b8"
                strokeWidth={1.5}
                strokeDasharray="5 5"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-secondary">
          Drawdown allows your remaining fund to continue growing (or depleting). An annuity purchase provides a guaranteed income but no remaining fund.
        </p>
      </div>

      {/* Key Differences */}
      <div className="animate-fade-in-up rounded-2xl border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:border-primary/30 hover:shadow-md transition-all" style={{ animationDelay: "300ms" }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-sm">
            <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <p className="text-xs uppercase tracking-wider text-primary font-medium">Drawdown vs Annuity — Key Differences</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl p-3 hover:from-primary/10 hover:to-primary/15 hover:shadow-md transition-all duration-200 cursor-default">
            <p className="text-xs font-semibold text-primary mb-1">Flexible Drawdown</p>
            <p className="text-xs text-secondary leading-relaxed">
              Keep your fund invested and withdraw as needed. 25% tax-free lump sum. Funds can run out if withdrawals exceed growth. More flexibility but requires investment management.
            </p>
          </div>
          <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl p-3 hover:from-primary/10 hover:to-primary/15 hover:shadow-md transition-all duration-200 cursor-default">
            <p className="text-xs font-semibold text-primary mb-1">Annuity Purchase</p>
            <p className="text-xs text-secondary leading-relaxed">
              Use your pension fund to buy a guaranteed income for life. No investment risk. 25% tax-free lump sum available. Once purchased, the income cannot be changed.
            </p>
          </div>
          <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl p-3 hover:from-primary/10 hover:to-primary/15 hover:shadow-md transition-all duration-200 cursor-default">
            <p className="text-xs font-semibold text-primary mb-1">UFPLS Option</p>
            <p className="text-xs text-secondary leading-relaxed">
              Take up to 25% of your pension as a tax-free sum each time you make a withdrawal. The remaining 75% is taxed as income. Useful for irregular needs.
            </p>
          </div>
          <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl p-3 hover:from-primary/10 hover:to-primary/15 hover:shadow-md transition-all duration-200 cursor-default">
            <p className="text-xs font-semibold text-primary mb-1">State Pension Integration</p>
            <p className="text-xs text-secondary leading-relaxed">
              Your State Pension ({formatGBP(STATE_PENSION_ANNUAL)}/yr) counts as income and pushes into higher tax bands if your private pension withdrawals are large.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
