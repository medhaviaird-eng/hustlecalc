import type { Metadata } from "next";
import { UkMortgageAffordabilityCalculator } from "@/components/calculators/UkMortgageAffordabilityCalculator";

export const metadata: Metadata = {
  title: "UK Mortgage Affordability Calculator — GrindStack",
  description: "See how much mortgage you can get based on UK income multiples. Shows max borrowing, monthly payment, and income spent percentage.",
};

export default function MortgageAffordabilityPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Mortgage Affordability Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See how much you can borrow using UK mortgage income multiples. Enter your salary (and partner's), deposit, and rate to see your max mortgage, monthly payment, and what percentage of income goes to mortgage costs.
      </p>
      <div className="mb-16"><UkMortgageAffordabilityCalculator /></div>
    </main>
  );
}