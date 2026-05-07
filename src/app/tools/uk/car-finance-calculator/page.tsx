import type { Metadata } from "next";
import { UkCarFinanceCalculator } from "@/components/calculators/UkCarFinanceCalculator";

export const metadata: Metadata = {
  title: "UK Car Finance Calculator — GrindStack",
  description: "Compare HP, PCP, and leasing for any car. See the true total cost, monthly payments, and what happens at the end of the term.",
};

export default function CarFinancePage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Car Finance Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Compare Hire Purchase, PCP, and leasing side-by-side. See exactly what each option costs over the full term and what happens when it's done.
      </p>
      <div className="mb-16"><UkCarFinanceCalculator /></div>
    </main>
  );
}