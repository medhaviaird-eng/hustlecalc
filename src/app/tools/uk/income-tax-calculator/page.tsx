import type { Metadata } from "next";
import { UkIncomeTaxCalculator } from "@/components/calculators/UkIncomeTaxCalculator";

export const metadata: Metadata = {
  title: "UK Income Tax Calculator — GrindStack",
  description:
    "Calculate your UK income tax by band. See exactly what you pay in basic, higher, and additional rate tax. Supports England, Scotland, Wales, and Northern Ireland.",
};

export default function IncomeTaxCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Income Tax Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See exactly how much income tax you pay on your salary. Band-by-band breakdown for England & Wales, Scotland, and Northern Ireland — 2024-25 rates.
      </p>
      <div className="mb-16">
        <UkIncomeTaxCalculator />
      </div>
    </main>
  );
}
