import type { Metadata } from "next";
import { UkCapitalGainsCalculator } from "@/components/calculators/UkCapitalGainsCalculator";

export const metadata: Metadata = {
  title: "UK Capital Gains Tax Calculator — GrindStack",
  description: "Calculate your UK CGT on shares, property, or crypto. Shows the £3,000 annual exemption, rates by asset type, and net proceeds after tax.",
};

export default function CapitalGainsPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Capital Gains Tax Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Calculate exactly how much CGT you owe on any asset. Shows the £3,000 annual exemption, how rates differ between shares and property, and your net proceeds after tax.
      </p>
      <div className="mb-16"><UkCapitalGainsCalculator /></div>
    </main>
  );
}
