import type { Metadata } from "next";
import { UkDebtPayoffCalculator } from "@/components/calculators/UkDebtPayoffCalculator";

export const metadata: Metadata = {
  title: "UK Debt Calculator — GrindStack",
  description: "Compare snowball vs avalanche debt payoff strategies. See exactly which method saves you the most in interest and time.",
};

export default function DebtCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Debt Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Add your debts, see which payoff strategy saves you the most. Snowball (smallest first) vs Avalanche (highest APR first).
      </p>
      <div className="mb-16"><UkDebtPayoffCalculator /></div>
    </main>
  );
}
