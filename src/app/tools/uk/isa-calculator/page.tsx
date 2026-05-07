import type { Metadata } from "next";
import { UkIsaCalculator } from "@/components/calculators/UkIsaCalculator";

export const metadata: Metadata = {
  title: "UK ISA Calculator — GrindStack",
  description: "Compare growth projections across Cash ISA, Stocks & Shares ISA, and Lifetime ISA. See what compound interest and the LISA bonus could be worth.",
};

export default function IsaCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK ISA Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Compare how your money could grow in a Cash ISA, Stocks & Shares ISA, or Lifetime ISA. See the LISA 25% government bonus in action.
      </p>
      <div className="mb-16"><UkIsaCalculator /></div>
    </main>
  );
}