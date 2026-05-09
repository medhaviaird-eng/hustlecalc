import type { Metadata } from "next";
import { UkInflationCalculator } from "@/components/calculators/UkInflationCalculator";

export const metadata: Metadata = {
  title: "UK Inflation Calculator — Purchasing Power & Inflation Impact — GrindStack",
  description:
    "Understand how inflation erodes your purchasing power over time. See what your money will be worth in 5, 10, or 20 years, and learn how to protect your savings.",
};

export default function UkInflationCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-8">
      <div className="mb-8">
        <p className="text-xs font-medium text-secondary uppercase tracking-widest mb-2">
          🇬🇧 United Kingdom
        </p>
        <h1 className="font-serif text-3xl md:text-4xl text-primary mb-3">
          UK Inflation Calculator
        </h1>
        <p className="text-secondary text-base leading-relaxed max-w-2xl">
          See how inflation affects your purchasing power over time. Understand what your savings will be worth in the future and how UK price increases impact your lifestyle.
        </p>
      </div>

      <UkInflationCalculator />

      {/* Related UK calculators */}
      <div className="mt-12 pt-8 border-t border-primary/10">
        <p className="text-xs font-medium text-secondary uppercase tracking-widest mb-4">
          Related Calculators
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <a
            href="/tools/uk/isa-calculator"
            className="group block bg-surface rounded-card border border-primary/20 p-4 hover:border-primary/40 hover:shadow-card transition-all"
          >
            <h3 className="font-sans font-semibold text-sm text-primary group-hover:text-primary mb-1">
              ISA Calculator
            </h3>
            <p className="text-xs text-secondary">Growth projections across Cash, Stocks & Shares, and Lifetime ISA</p>
          </a>
          <a
            href="/tools/uk/savings-interest-tax-calculator"
            className="group block bg-surface rounded-card border border-primary/20 p-4 hover:border-primary/40 hover:shadow-card transition-all"
          >
            <h3 className="font-sans font-semibold text-sm text-primary group-hover:text-primary mb-1">
              Savings Interest Tax
            </h3>
            <p className="text-xs text-secondary">Check if your savings interest exceeds your PSA allowance</p>
          </a>
          <a
            href="/tools/uk/salary-calculator"
            className="group block bg-surface rounded-card border border-primary/20 p-4 hover:border-primary/40 hover:shadow-card transition-all"
          >
            <h3 className="font-sans font-semibold text-sm text-primary group-hover:text-primary mb-1">
              Salary Calculator
            </h3>
            <p className="text-xs text-secondary">See your exact monthly take-home from any gross salary</p>
          </a>
        </div>
      </div>
    </main>
  );
}
