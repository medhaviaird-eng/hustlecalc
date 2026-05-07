import type { Metadata } from "next";
import { UkSavingsInterestTaxCalculator } from "@/components/calculators/UkSavingsInterestTaxCalculator";

export const metadata: Metadata = {
  title: "UK Savings Interest Tax Calculator — GrindStack",
  description: "Check if your savings interest exceeds your Personal Savings Allowance. See exactly how much tax you owe on non-ISA savings.",
};

export default function SavingsTaxCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Savings Interest Tax Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See how much of your savings interest is tax-free under the Personal Savings Allowance, and how much tax you owe on the rest.
      </p>
      <div className="mb-16"><UkSavingsInterestTaxCalculator /></div>
    </main>
  );
}