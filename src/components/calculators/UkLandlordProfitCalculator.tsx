"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";

export function UkLandlordProfitCalculator() {
  const [propertyValue, setPropertyValue] = useState(250000);
  const [monthlyRent, setMonthlyRent] = useState(1200);
  const [voidWeeks, setVoidWeeks] = useState(2);
  const [mortgagePayment, setMortgagePayment] = useState(600);
  const [annualMaintenance, setAnnualMaintenance] = useState(1200);
  const [insurance, setInsurance] = useState(200);
  const [lettingFees, setLettingFees] = useState(8);
  const [incomeTaxBand, setIncomeTaxBand] = useState<string>("basic");

  const RATES: Record<string, number> = { basic: 0.20, higher: 0.40, additional: 0.45 };

  const grossRentAnnual = monthlyRent * 12;
  const voidLoss = (monthlyRent * voidWeeks) / 52 * 12;
  const netRent = grossRentAnnual - voidLoss;
  const mortgageAnnual = mortgagePayment * 12;
  const lettingFeeAnnual = netRent * (lettingFees / 100);
  const allowableDeductions = mortgageAnnual + annualMaintenance + insurance + lettingFeeAnnual;
  const netProfit = netRent - allowableDeductions;
  const taxOnProfit = netProfit > 0 ? netProfit * (RATES[incomeTaxBand] ?? 0.20) : 0;
  const netAfterTax = netProfit - taxOnProfit;
  const grossYield = (grossRentAnnual / propertyValue) * 100;
  const netYield = (netAfterTax / propertyValue) * 100;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Property value"
            prefix="£"
            value={propertyValue.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setPropertyValue(Number(raw) || 0);
            }}
          />
          <InputField
            label="Monthly rent achieved"
            prefix="£"
            value={monthlyRent.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setMonthlyRent(Number(raw) || 0);
            }}
          />
          <SliderInput
            label="Void weeks per year"
            value={voidWeeks}
            onChange={setVoidWeeks}
            min={0}
            max={12}
            step={1}
            formatValue={(v) => `${v} weeks`}
          />
          <InputField
            label="Monthly mortgage payment"
            prefix="£"
            value={mortgagePayment.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setMortgagePayment(Number(raw) || 0);
            }}
          />
          <InputField
            label="Annual maintenance & repairs"
            prefix="£"
            value={annualMaintenance.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAnnualMaintenance(Number(raw) || 0);
            }}
          />
          <InputField
            label="Annual buildings insurance"
            prefix="£"
            value={insurance.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setInsurance(Number(raw) || 0);
            }}
          />
          <SliderInput
            label="Letting agent fee"
            value={lettingFees}
            onChange={setLettingFees}
            min={0}
            max={20}
            step={1}
            formatValue={(v) => `${v}% of net rent`}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-primary">Your income tax band</span>
            <select
              value={incomeTaxBand}
              onChange={(e) => setIncomeTaxBand(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-primary/20 bg-surface text-sm text-primary"
            >
              <option value="basic">Basic rate (20%)</option>
              <option value="higher">Higher rate (40%)</option>
              <option value="additional">Additional rate (45%)</option>
            </select>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Net Annual Profit"
            value={formatGBP(Math.round(netAfterTax))}
            sublabel={`${netYield.toFixed(1)}% net yield on property value`}
            variant="primary"
          />

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Rental P&L</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross rent</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(grossRentAnnual)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Void loss ({voidWeeks} wks)</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP(Math.round(voidLoss))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Mortgage payments</span>
              <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(mortgageAnnual)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Maintenance</span>
              <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(annualMaintenance)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Insurance</span>
              <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(insurance)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Letting fees ({lettingFees}%)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">-{formatGBP(Math.round(lettingFeeAnnual))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net profit (pre-tax)</span>
              <span className="text-sm font-bold text-primary tabular-nums">{formatGBP(Math.round(netProfit))}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Tax at {(RATES[incomeTaxBand] * 100).toFixed(0)}%</span>
              <span className="text-sm font-semibold text-red-600 tabular-nums">-{formatGBP(Math.round(taxOnProfit))}</span>
            </div>
            <div className="border-t border-primary/10 pt-3 flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-primary">Net profit (after tax)</span>
              <span className="text-sm font-bold text-green-700 tabular-nums">{formatGBP(Math.round(netAfterTax))}</span>
            </div>
          </div>

          <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">Yield Analysis</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Gross yield</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{grossYield.toFixed(2)}%</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Net yield (pre-tax)</span>
              <span className="text-sm font-semibold text-primary tabular-nums">{(netProfit / propertyValue * 100).toFixed(2)}%</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-secondary">Net yield (after tax)</span>
              <span className="text-sm font-semibold text-green-700 tabular-nums">{netYield.toFixed(2)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}