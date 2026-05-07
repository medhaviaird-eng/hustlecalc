import type { Metadata } from "next";
import { UkCouncilTaxCalculator } from "@/components/calculators/UkCouncilTaxCalculator";

export const metadata: Metadata = {
  title: "UK Council Tax Calculator — GrindStack",
  description: "Estimate your council tax bill by band. Shows annual, monthly, and weekly costs with the 25% single person discount.",
};

export default function CouncilTaxPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Council Tax Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Estimate your council tax bill by band. Shows all bands for comparison and the 25% single occupier discount.
      </p>
      <div className="mb-16"><UkCouncilTaxCalculator /></div>
    </main>
  );
}
