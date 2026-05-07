// src/app/tools/uk/bonus-calculator/page.tsx
import type { Metadata } from "next";
import { UkBonusCalculator } from "@/components/calculators/UkBonusCalculator";

export const metadata: Metadata = {
  title: "UK Bonus Tax Calculator — GrindStack",
  description:
    "See exactly how much of your bonus lands in your pocket after income tax and National Insurance. Includes employer NI cost.",
};

export default function BonusCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Bonus Tax Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Bonuses are taxed at your marginal rate — see exactly what hits your bank account and what your employer actually pays.
      </p>
      <div className="mb-16">
        <UkBonusCalculator />
      </div>
    </main>
  );
}