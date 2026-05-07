import type { Metadata } from "next";
import { UkCostOfLivingCalculator } from "@/components/calculators/UkCostOfLivingCalculator";

export const metadata: Metadata = {
  title: "UK Cost of Living Calculator — GrindStack",
  description: "Compare purchasing power across UK regions. See how far your salary goes in London vs the North East, and what's the real cost difference.",
};

export default function CostOfLivingPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Cost of Living Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Compare how far your salary goes in different UK regions. See the real cost of living difference between London and the regions — and what you need to earn to maintain the same purchasing power.
      </p>
      <div className="mb-16"><UkCostOfLivingCalculator /></div>
    </main>
  );
}
