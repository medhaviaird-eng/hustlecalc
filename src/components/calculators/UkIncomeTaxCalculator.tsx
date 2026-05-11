"use client";

import { useState, useEffect, useRef } from "react";
import { CalculatorShell } from "@/components/CalculatorShell";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { TaxBandsChart, TaxBandEntry } from "@/components/ui/TaxBandsChart";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { SCOTTISH_TAX_BANDS } from "@/lib/uk-tax-data";
import { CalculatorActions } from "@/components/CalculatorActions";

type Country = 'england' | 'scotland' | 'wales' | 'northern_ireland';

const COUNTRY_OPTIONS: { value: Country; label: string }[] = [
  { value: "england", label: "England & Wales" },
  { value: "scotland", label: "Scotland" },
  { value: "wales", label: "Wales" },
  { value: "northern_ireland", label: "Northern Ireland" },
];

const CURRENT_TAX_YEAR = "2026/27";
const PREV_TAX_YEAR = "2025/26";

const ENGLAND_BANDS = [
  { threshold: 0, rate: 0, name: "Personal Allowance", maxThreshold: 12570 },
  { threshold: 12570, rate: 20, name: "Basic Rate", maxThreshold: 52020 },
  { threshold: 52020, rate: 40, name: "Higher Rate", maxThreshold: 125570 },
  { threshold: 125570, rate: 45, name: "Additional Rate", maxThreshold: Infinity },
];

const SCOTLAND_BANDS = [
  { threshold: 0, rate: 0, name: "Personal Allowance", maxThreshold: 12570 },
  { threshold: 12570, rate: 19, name: "Starter Rate", maxThreshold: 14866 },
  { threshold: 14866, rate: 20, name: "Basic Rate", maxThreshold: 26156 },
  { threshold: 26156, rate: 21, name: "Intermediate Rate", maxThreshold: 43662 },
  { threshold: 43662, rate: 42, name: "Higher Rate", maxThreshold: 75000 },
  { threshold: 75000, rate: 45, name: "Advanced Rate", maxThreshold: 125570 },
  { threshold: 125570, rate: 47, name: "Top Rate", maxThreshold: Infinity },
];

function computeTax(income: number, country: Country, pensionAnnual: number): { incomeTax: number; taxBands: TaxBandEntry[]; taxableIncome: number } {
  const personalAllowance = income > 100000 ? Math.max(0, 12570 - (income - 100000) / 2) : 12570;
  const taxableBeforePA = Math.max(0, income - personalAllowance);
  const pensionDeduction = Math.min(pensionAnnual, income);
  const taxableIncome = Math.max(0, taxableBeforePA - pensionDeduction);

  const bands = country === "scotland" ? SCOTLAND_BANDS : ENGLAND_BANDS;
  let remaining = taxableIncome;
  let totalTax = 0;
  const taxBands: TaxBandEntry[] = [];
  let cumulativeTax = 0;

  for (const band of bands) {
    if (remaining <= 0 || band.threshold >= taxableIncome) break;
    const bandSize = Math.min(remaining, band.maxThreshold - band.threshold);
    if (bandSize > 0) {
      const bandTax = bandSize * (band.rate / 100);
      cumulativeTax += bandTax;
      totalTax += bandTax;
      taxBands.push({ band: band.name, rate: band.rate, taxableInBand: bandSize, taxInBand: bandTax, cumulativeTax });
      remaining -= bandSize;
    }
  }

  return { incomeTax: totalTax, taxBands, taxableIncome };
}

function computePrevYearTax(income: number): { tax: number; personalAllowance: number } {
  const pa = income > 100000 ? Math.max(0, 12570 - (income - 100000) / 2) : 12570;
  const taxable = Math.max(0, income - pa);
  const basicRateLimit = 37700;
  const basic = Math.min(taxable, basicRateLimit - 12570) * 0.20;
  const higher = Math.max(0, taxable - basicRateLimit) * 0.40;
  return { tax: basic + higher, personalAllowance: pa };
}

export function UkIncomeTaxCalculator() {
  const [grossAnnual, setGrossAnnual] = useState(45000);
  const [country, setCountry] = useState<Country>("england");
  const [pensionAnnual, setPensionAnnual] = useState(0);
  const [showHistoricalComparison, setShowHistoricalComparison] = useState(false);

  const [incomeTaxApi, setIncomeTaxApi] = useState<number | null>(null);
  const [bandsApi, setBandsApi] = useState<TaxBandEntry[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (grossAnnual === 0) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);

    fetch(`/api/uk-tax/income-tax?grossAnnual=${grossAnnual}&country=${country}&pensionAnnual=${pensionAnnual}`, {
      signal: controller.signal,
    })
      .then((res) => res.ok ? res.json() : Promise.reject(res))
      .then((data) => {
        setIncomeTaxApi(data.incomeTax);
        setBandsApi(data.taxBands || null);
      })
      .catch((err) => { if (err.name === "AbortError") return; })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });

    return () => controller.abort();
  }, [grossAnnual, country, pensionAnnual]);

  const clientResult = computeTax(grossAnnual, country, pensionAnnual);
  const incomeTax = incomeTaxApi ?? clientResult.incomeTax;
  const taxBands = bandsApi ?? clientResult.taxBands;
  const taxableIncome = clientResult.taxableIncome;
  const monthlyTax = incomeTax / 12;
  const personalAllowance = grossAnnual > 100000 ? Math.max(0, 12570 - (grossAnnual - 100000) / 2) : 12570;
  const taxableAfterPA = Math.max(0, grossAnnual - personalAllowance);
  const taxableAfterPension = Math.max(0, taxableAfterPA - pensionAnnual);

  const { tax: prevYearTax, personalAllowance: prevYearPersonalAllowance } = computePrevYearTax(grossAnnual);
  const taxDifference = incomeTax - prevYearTax;

  const resultsSummary = `Gross income: ${formatGBP(grossAnnual)}, Country: ${country}, Pension: ${formatGBP(pensionAnnual)}, Annual tax: ${formatGBP(Math.round(incomeTax))}, Monthly: ${formatGBP(Math.round(monthlyTax))}`;

  return (
    <>
      <CalculatorActions calculatorName="Income Tax" resultsSummary={resultsSummary} />
    <CalculatorShell
      header={
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-emerald-500/10 border border-primary/15 p-6">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
          <div className="absolute top-4 right-4 w-2 h-2 bg-emerald-500/30 rounded-full" />
          <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-primary/20 rounded-full" />
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-emerald-600 flex items-center justify-center shadow-lg shadow-primary/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs uppercase tracking-widest text-secondary mb-1 truncate">UK Taxation</p>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-xl sm:text-2xl text-primary">Income Tax Calculator</h2>
                {isLoading && (
                  <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium">
                    syncing
                  </span>
                )}
              </div>
              <p className="text-sm text-secondary leading-relaxed">Calculate UK income tax by country with pension relief</p>
            </div>
          </div>
        </div>
      }
      left={
        <>
          <InputField
            label="Gross annual salary"
            prefix="£"
            value={grossAnnual > 0 ? grossAnnual.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setGrossAnnual(validateCurrency(Number(raw) || 0));
            }}
          />

          <SelectField
            label="Country (for tax band)"
            value={country}
            onChange={(e) => setCountry(e.target.value as Country)}
            options={COUNTRY_OPTIONS}
          />

          <SliderInput
            label="Pension contribution (annual)"
            value={pensionAnnual}
            onChange={setPensionAnnual}
            min={0}
            max={60000}
            step={500}
            formatValue={(v) => `£${v.toLocaleString()}`}
          />

          {country === "scotland" && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Scotland:</strong> Starter 19% (first £2,306), Basic 20% (£2,307–£13,991), Intermediate 21% (£13,992–£25,100), Higher 42% (£25,101–£43,137), Advanced 45% (£43,138–£125,140), then 47%+. Different from England & Wales.
              </p>
            </div>
          )}

          {taxableIncome > 100000 && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>PA taper:</strong> Income over £100,000 reduces personal allowance by £1 for every £2 over. Your PA is {formatGBP(personalAllowance)}, down from £12,570.
              </p>
            </div>
          )}

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-4 hover:bg-primary/5 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span className="text-sm font-medium text-primary">Historical Comparison</span>
              </div>
              <button
                onClick={() => setShowHistoricalComparison(!showHistoricalComparison)}
                className={`text-xs px-3 py-1 rounded-full transition-colors ${showHistoricalComparison ? 'bg-primary text-white' : 'bg-primary/10 text-primary hover:bg-primary/20'}`}
              >
                {showHistoricalComparison ? 'Hide' : 'Show'}
              </button>
            </div>

            {showHistoricalComparison && (
              <div className="flex flex-col gap-4">
                <p className="text-xs text-secondary">
                  Compare your tax liability for {CURRENT_TAX_YEAR} vs {PREV_TAX_YEAR}.
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-card border border-primary/20 bg-surface p-4">
                    <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">{PREV_TAX_YEAR}</p>
                    <p className="font-serif text-xl text-primary">{formatGBP(Math.round(prevYearTax))}</p>
                    <p className="text-xs text-secondary mt-1">Personal allowance: {formatGBP(prevYearPersonalAllowance)}</p>
                  </div>
                  <div className={`rounded-card border p-4 ${taxDifference > 0 ? 'border-error bg-error/5' : taxDifference < 0 ? 'border-green-400 bg-green-50' : 'border-primary/20 bg-surface'}`}>
                    <p className="text-xs uppercase tracking-wider text-primary font-medium mb-2">{CURRENT_TAX_YEAR}</p>
                    <p className="font-serif text-xl text-primary">{formatGBP(Math.round(incomeTax))}</p>
                    <p className="text-xs text-secondary mt-1">Personal allowance: {formatGBP(personalAllowance)}</p>
                  </div>
                </div>

                {taxDifference !== 0 && (
                  <div className={`rounded-card p-3 ${taxDifference > 0 ? 'bg-error/5 border border-error/30' : 'bg-green-50 border border-green-400/40'}`}>
                    <p className="text-xs font-medium" style={{ color: taxDifference > 0 ? 'var(--color-error)' : '#16a34a' }}>
                      {taxDifference > 0
                        ? `You pay ${formatGBP(Math.round(taxDifference))} MORE tax in ${CURRENT_TAX_YEAR} due to frozen personal allowance`
                        : `You pay ${formatGBP(Math.round(Math.abs(taxDifference)))} LESS tax in ${CURRENT_TAX_YEAR}`
                      }
                    </p>
                  </div>
                )}

                <div className="bg-primary/5 rounded-card p-3">
                  <p className="text-xs text-primary font-medium mb-1">Why the difference?</p>
                  <p className="text-xs text-secondary">
                    The personal allowance has been frozen at £12,570 since 2021/22. In previous years it would have increased with inflation. This "fiscal drag" means more income is dragged into higher tax brackets.
                  </p>
                </div>
              </div>
            )}
          </div>
        </>
      }
      right={
        <>
          <div className="rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-6 shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/25 hover:scale-[1.02] transition-all duration-300">
            <ResultCard
              label="Annual Income Tax"
              value={formatGBP(Math.round(incomeTax))}
              sublabel={`${(incomeTax / Math.max(1, taxableAfterPA) * 100).toFixed(1)}% effective rate`}
              variant="primary"
            />
          </div>

          {taxBands.length > 0 && (
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:bg-primary/5 transition-colors">
              <TaxBandsChart
                bands={taxBands}
                taxableIncome={taxableAfterPension}
                personalAllowance={personalAllowance}
                country={country}
              />
            </div>
          )}

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:bg-primary/5 transition-colors">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Allowances</p>
            </div>
            {[
              { label: "Personal Allowance", value: formatGBP(personalAllowance), color: "text-green-700" },
              ...(pensionAnnual > 0 ? [{ label: "Pension deduction", value: `-${formatGBP(pensionAnnual)}`, color: "text-green-700" as const }] : []),
              { label: "Taxable income", value: formatGBP(taxableAfterPension), bold: true },
            ].map(({ label, value, color, bold }) => (
              <div key={label} className={`flex items-start justify-between gap-3 ${bold ? 'border-t border-primary/10 pt-3' : ''}`}>
                <span className="text-sm text-secondary">{label}</span>
                <span className={`text-sm ${color || (bold ? 'font-bold text-primary' : 'font-semibold text-primary')} tabular-nums`}>{value}</span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-surface to-primary/5 border border-primary/20 p-6 hover:shadow-lg hover:border-primary/30 transition-all duration-300">
            <ResultCard
              label="Monthly Tax"
              value={formatGBP(Math.round(monthlyTax))}
              sublabel={`${formatGBP(Math.round(incomeTax / 52))}/week`}
              variant="neutral"
            />
          </div>
        </>
      }
    />
    </>
  );
}
