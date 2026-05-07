"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { formatGBP } from "@/lib/uk-tax-engine";

export function UkMarriageAllowanceCalculator() {
  const [lowerEarner, setLowerEarner] = useState(12000);
  const [higherEarner, setHigherEarner] = useState(35000);

  const PA = 12570;
  const TRANSFER = 1260;
  const BASIC_RATE = 0.20;

  // Marriage Allowance rules:
  // 1. Lower earner must have income below PA (£12,570)
  // 2. Higher earner must be a basic rate taxpayer (income under £50,271 for E&W)
  // 3. Higher earner gets TRANSFER amount added to their PA
  // 4. Lower earner loses TRANSFER from their PA
  // 5. Tax saving = TRANSFER × 20% = £252

  const lowerQualifies = lowerEarner < PA;
  const higherQualifies = higherEarner > PA && higherEarner < 50271;
  const eligible = lowerQualifies && higherQualifies;

  const taxSaving = TRANSFER * BASIC_RATE; // £252

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Lower earner annual income"
            prefix="£"
            value={lowerEarner.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setLowerEarner(Number(raw) || 0);
            }}
            helper="Must be below £12,570 to qualify"
          />
          <InputField
            label="Higher earner annual income"
            prefix="£"
            value={higherEarner.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setHigherEarner(Number(raw) || 0);
            }}
            helper="Must be between £12,570 and £50,270 (basic rate band)"
          />

          {!eligible && (
            <div className="bg-amber-50 border border-amber-300 rounded-card p-4 flex flex-col gap-2">
              {!lowerQualifies && (
                <p className="text-xs text-amber-800">
                  <strong>Lower earner doesn't qualify:</strong> Income is above £12,570. Marriage Allowance requires the lower earner to have unused personal allowance.
                </p>
              )}
              {!higherQualifies && (
                <p className="text-xs text-amber-800">
                  <strong>Higher earner doesn't qualify:</strong> Must be in the basic rate band (under £50,270) to claim Marriage Allowance. At £{higherEarner.toLocaleString()}, they're in a different band.
                </p>
              )}
            </div>
          )}

          <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Marriage Allowance:</strong> A lower earner can transfer £1,260 of their unused personal allowance to their spouse/civil partner. The higher earner gets a 20% tax reduction = £252/year. Only available to married couples or civil partners.
            </p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Annual Tax Saving"
            value={eligible ? formatGBP(taxSaving) : "£0"}
            sublabel={eligible ? "£21/month for the household" : "Not eligible — conditions not met"}
            variant="primary"
          />

          {eligible ? (
            <div className="rounded-card border border-green-400 bg-green-50 p-5 flex flex-col gap-3">
              <p className="text-xs uppercase tracking-wider text-green-800 font-medium">You're Eligible</p>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">PA transferred</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(TRANSFER)}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Tax saving (20%)</span>
                <span className="text-sm font-semibold text-green-700 tabular-nums">-{formatGBP(taxSaving)}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Monthly saving</span>
                <span className="text-sm font-bold text-green-700 tabular-nums">£21/month</span>
              </div>
              <p className="text-xs text-secondary leading-relaxed mt-2">
                Apply via HMRC's Personal Tax Account. Takes effect after current tax year.
              </p>
            </div>
          ) : (
            <div className="rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3">
              <p className="text-xs uppercase tracking-wider text-primary font-medium">Not Eligible</p>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Lower earner income</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(lowerEarner)}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-secondary">Higher earner income</span>
                <span className="text-sm font-semibold text-primary tabular-nums">{formatGBP(higherEarner)}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
