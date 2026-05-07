import type { Metadata } from "next";
import { UkDividendTaxCalculator } from "@/components/calculators/UkDividendTaxCalculator";

export const metadata: Metadata = {
  title: "UK Dividend Tax Calculator — GrindStack",
  description: "Calculate your UK dividend tax. Shows the £500 allowance, rates by band (8.75%, 33.75%, 39.35%), and net dividend after tax.",
};

export default function DividendTaxPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Dividend Tax Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Calculate exactly how much dividend tax you owe. Shows the £500 allowance, your rate by income tax band, and your net dividend after tax.
      </p>
      <div className="mb-16"><UkDividendTaxCalculator /></div>
    </main>
  );
}
