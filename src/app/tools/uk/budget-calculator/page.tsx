import type { Metadata } from "next";
import { UkBudgetCalculator } from "@/components/calculators/UkBudgetCalculator";

export const metadata: Metadata = {
  title: "UK Budget Calculator — GrindStack",
  description: "Apply the 50/30/20 rule to your UK income. See how your spending breaks down into needs, wants, and savings — and whether you're on track.",
};

export default function BudgetCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Budget Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Apply the 50/30/20 rule to your monthly income. See how your spending breaks down into needs, wants, and savings — and get recommendations on where to adjust.
      </p>
      <div className="mb-16"><UkBudgetCalculator /></div>
    </main>
  );
}
