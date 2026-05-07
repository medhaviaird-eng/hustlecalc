import type { Metadata } from "next";
import { UkAffordabilityCalculator } from "@/components/calculators/UkAffordabilityCalculator";

export const metadata: Metadata = {
  title: "UK Affordability Calculator — GrindStack",
  description: "See how much you can afford to borrow based on your income. Compare different income multiples and monthly payment impacts.",
};

export default function AffordabilityCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Affordability Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See how much you can afford to borrow at different income multiples. Shows what the monthly payment would be and whether it fits within the 35% safe threshold.
      </p>
      <div className="mb-16"><UkAffordabilityCalculator /></div>
    </main>
  );
}
