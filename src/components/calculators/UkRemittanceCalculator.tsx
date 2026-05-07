// src/components/calculators/UkRemittanceCalculator.tsx
"use client";

import { useState } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { formatGBP, formatGBP2 } from "@/lib/uk-tax-engine";

// GBP to target currency mid-market base rates (approximate live rates)
const MID_RATES: Record<string, number> = {
  EUR: 1.17,
  USD: 1.27,
  INR: 106.5,
  PHP: 74.2,
  GBP: 1.0,
  AUD: 1.93,
  CAD: 1.73,
  JPY: 191.0,
  PLN: 4.98,
  ZAR: 23.4,
  NGN: 1980,
  BDT: 149.5,
  PKR: 354,
};

type Provider = "bank" | "wise" | "revolut" | "western_union" | "remitly";
type Speed = "standard" | "express" | "instant";
type Currency = keyof typeof MID_RATES;

interface TransferOption {
  provider: Provider;
  label: string;
  spreadPct: number;      // hidden margin added to mid-market rate
  flatFeeGBP: number;
  speed: Speed;
  speedLabel: string;
}

const PROVIDERS: TransferOption[] = [
  { provider: "bank", label: "High Street Bank (Wire)", spreadPct: 0.75, flatFeeGBP: 20, speed: "standard", speedLabel: "1–3 days" },
  { provider: "bank", label: "High Street Bank (Express)", spreadPct: 0.75, flatFeeGBP: 30, speed: "express", speedLabel: "Same day" },
  { provider: "wise", label: "Wise", spreadPct: 0.0, flatFeeGBP: 2.5, speed: "standard", speedLabel: "1–2 days" },
  { provider: "wise", label: "Wise (Instant)", spreadPct: 0.0, flatFeeGBP: 8, speed: "instant", speedLabel: "Minutes" },
  { provider: "revolut", label: "Revolut (Free Tier ≤£500/mo)", spreadPct: 0, flatFeeGBP: 0, speed: "standard", speedLabel: "1–2 days" },
  { provider: "revolut", label: "Revolut (Standard 0.5%)", spreadPct: 0.5, flatFeeGBP: 0, speed: "standard", speedLabel: "1–2 days" },
  { provider: "revolut", label: "Revolut (Premium 1%)", spreadPct: 1.0, flatFeeGBP: 0, speed: "standard", speedLabel: "1–2 days" },
  { provider: "remitly", label: "Remitly (Economy)", spreadPct: 0.5, flatFeeGBP: 3.99, speed: "standard", speedLabel: "2–5 days" },
  { provider: "remitly", label: "Remitly (Express)", spreadPct: 0.5, flatFeeGBP: 7.99, speed: "express", speedLabel: "Minutes–hours" },
  { provider: "western_union", label: "Western Union", spreadPct: 2.0, flatFeeGBP: 5, speed: "standard", speedLabel: "1–5 days" },
  { provider: "western_union", label: "Western Union (Cash Pickup)", spreadPct: 3.0, flatFeeGBP: 8, speed: "instant", speedLabel: "Minutes" },
];

const CURRENCIES: { value: Currency; label: string }[] = [
  { value: "EUR", label: "EUR — Euro" },
  { value: "USD", label: "USD — US Dollar" },
  { value: "INR", label: "INR — Indian Rupee" },
  { value: "PHP", label: "PHP — Philippine Peso" },
  { value: "AUD", label: "AUD — Australian Dollar" },
  { value: "CAD", label: "CAD — Canadian Dollar" },
  { value: "JPY", label: "JPY — Japanese Yen" },
  { value: "PLN", label: "PLN — Polish Zloty" },
  { value: "ZAR", label: "ZAR — South African Rand" },
  { value: "NGN", label: "NGN — Nigerian Naira" },
  { value: "BDT", label: "BDT — Bangladeshi Taka" },
  { value: "PKR", label: "PKR — Pakistani Rupee" },
];

const CURRENCY_SYMBOLS: Record<string, string> = {
  EUR: "€",
  USD: "$",
  INR: "₹",
  PHP: "₱",
  AUD: "A$",
  CAD: "C$",
  JPY: "¥",
  PLN: "zł",
  ZAR: "R",
  NGN: "₦",
  BDT: "৳",
  PKR: "₨",
};

function computeOption(opt: TransferOption, amountGBP: number, midRate: number) {
  // effective rate = midRate * (1 - spreadPct/100)
  const effectiveRate = midRate * (1 - opt.spreadPct / 100);
  const destinationAmount = amountGBP * effectiveRate;
  const flatFeeGBP = opt.flatFeeGBP;
  // cost in GBP: fees + (amount * spread)
  const spreadCostGBP = amountGBP * (opt.spreadPct / 100);
  const totalCostGBP = flatFeeGBP + spreadCostGBP;
  // total GBP out including what you send
  const totalGBPSent = amountGBP + flatFeeGBP;
  return { effectiveRate, destinationAmount, flatFeeGBP, spreadCostGBP, totalCostGBP, totalGBPSent };
}

export function UkRemittanceCalculator() {
  const [amountGBP, setAmountGBP] = useState(1000);
  const [currency, setCurrency] = useState<Currency>("EUR");
  const [speed, setSpeed] = useState<Speed>("standard");

  const midRate = MID_RATES[currency] ?? 1.17;
  const sym = CURRENCY_SYMBOLS[currency] ?? currency;

  // Filter options by speed
  const options = PROVIDERS.filter((o) => o.speed === speed);

  const results = options.map((opt) => ({
    opt,
    ...computeOption(opt, amountGBP, midRate),
  }));

  const best = results.reduce((a, b) => (a.totalCostGBP < b.totalCostGBP ? a : b));
  const worst = results.reduce((a, b) => (a.totalCostGBP > b.totalCostGBP ? a : b));
  const savings = worst.totalCostGBP - best.totalCostGBP;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        <div className="flex flex-col gap-6">
          <InputField
            label="Amount to send (GBP)"
            prefix="£"
            value={amountGBP > 0 ? amountGBP.toString() : ""}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setAmountGBP(Number(raw) || 0);
            }}
          />

          <SelectField
            label="Send to currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as Currency)}
            options={CURRENCIES}
          />

          <SelectField
            label="Transfer speed"
            value={speed}
            onChange={(e) => setSpeed(e.target.value as Speed)}
            options={[
              { value: "standard", label: "Standard (1–5 days)" },
              { value: "express", label: "Express (same day / hours)" },
              { value: "instant", label: "Instant (minutes)" },
            ]}
          />

          <div className="bg-surface rounded-card border border-primary/20 p-4 text-xs text-secondary leading-relaxed space-y-1">
            <p><strong>Mid-market rate</strong> is the interbank exchange rate — the true, unmanipulated rate without any provider markup. All providers add their margin on top.</p>
            <p><strong>Spread cost</strong> is the hidden fee built into the exchange rate itself, not shown as a separate charge.</p>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <ResultCard
            label="Mid-market rate"
            value={`1 GBP = ${midRate.toFixed(4)} ${currency}`}
            sublabel="Interbank / true rate (no markup)"
            variant="neutral"
          />

          <ResultCard
            label="Best total cost"
            value={formatGBP2(best.totalCostGBP)}
            sublabel={best.opt.label}
            variant="primary"
          />

          {savings > 0.01 && (
            <div className="rounded-card border border-green-300 bg-green-50 p-5 flex flex-col gap-2">
              <p className="text-xs uppercase tracking-wider text-green-800 font-medium">Savings vs worst option</p>
              <p className="text-xl font-bold text-green-800 tabular-nums">
                {formatGBP2(savings)}
              </p>
              <p className="text-xs text-green-700">
                {best.opt.label} saves {formatGBP2(savings)} compared to {worst.opt.label}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Full comparison table */}
      <div className="overflow-x-auto rounded-card border border-primary/20">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface">
              <th className="text-left px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Provider</th>
              <th className="text-right px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Rate applied</th>
              <th className="text-right px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Transfer fee</th>
              <th className="text-right px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Spread cost</th>
              <th className="text-right px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">You get {sym}</th>
              <th className="text-right px-4 py-3 text-xs uppercase tracking-wider font-medium text-primary">Total cost (GBP)</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => {
              const isBest = r.opt.provider === best.opt.provider && r.opt.spreadPct === best.opt.spreadPct;
              return (
                <tr key={i} className={isBest ? "bg-green-50" : "border-t border-primary/10"}>
                  <td className="px-4 py-3 font-medium text-primary">
                    {isBest && <span className="mr-1">★</span>}
                    {r.opt.label}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-secondary">
                    {r.effectiveRate.toFixed(4)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-secondary">
                    {r.flatFeeGBP > 0 ? formatGBP2(r.flatFeeGBP) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-secondary">
                    {r.spreadCostGBP > 0.01 ? formatGBP2(r.spreadCostGBP) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-primary tabular-nums">
                    {sym}{r.destinationAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className={`px-4 py-3 text-right tabular-nums font-semibold ${isBest ? "text-green-700" : "text-red-600"}`}>
                    {formatGBP2(r.totalCostGBP)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Notes */}
      <div className="bg-amber-50 border border-amber-300 rounded-card p-4">
        <p className="text-xs text-amber-800 leading-relaxed">
          <strong>Wise:</strong> charges a transparent flat fee and uses the mid-market rate — no hidden spread. Usually the cheapest for most transfers. Wise is regulated by the FCA.
          <br /><br />
          <strong>Revolut:</strong> free tier (£500/month) uses the mid-market rate. Above that, a spread is applied (0.5% standard, 1% above £1,000/month). The effective rate depends on your subscription tier and transfer volume.
          <br /><br />
          <strong>Banks:</strong> add a 0.5–1.5% exchange rate spread on top of their fees — often the most expensive option despite appearing cheap.
          <br /><br />
          <strong>Western Union / Remitly:</strong> competitive for cash pickup locations but generally more expensive than Wise for bank-account transfers.
          <br /><br />
          <strong>HMRC gift rules:</strong> if you are gifting money overseas, be aware of overseas transfer rules. For regular remittances from the UK you may need to complete an FB92 customs declaration for amounts over £10,000.
        </p>
      </div>
    </div>
  );
}