import type { Metadata } from "next";
import { UkChildBenefitCalculator } from "@/components/calculators/UkChildBenefitCalculator";

export const metadata: Metadata = {
  title: "UK Child Benefit Tax Calculator — GrindStack",
  description: "Calculate the HCTC taper on your Child Benefit. See how much is clawed back at your income level and how much you keep each month.",
};

export default function ChildBenefitPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Child Benefit Tax Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Calculate the tax charge on your Child Benefit. The HCTC taper claws back 10% for every £100 of income above £60,000 — fully clawed back above £80,000.
      </p>
      <div className="mb-16"><UkChildBenefitCalculator /></div>
    </main>
  );
}
