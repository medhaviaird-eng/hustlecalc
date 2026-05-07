import type { Metadata } from "next";
import { UkSelfEmployedTaxCalculator } from "@/components/calculators/UkSelfEmployedTaxCalculator";

export const metadata: Metadata = {
  title: "UK Self-Employed Tax Calculator — GrindStack",
  description: "Estimate your Class 2 + Class 4 NIC and income tax as a UK self-employed person. See your quarterly payment schedule.",
};

export default function SelfEmployedTaxPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Self-Employed Tax Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Calculate your Class 2 and Class 4 National Insurance contributions, income tax, and quarterly payment schedule as a UK self-employed person.
      </p>
      <div className="mb-16"><UkSelfEmployedTaxCalculator /></div>
    </main>
  );
}
