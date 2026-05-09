import type { Metadata } from "next";
import { UkSavingsAccountComparison } from "@/components/calculators/UkSavingsAccountComparison";

export const metadata: Metadata = {
  title: "UK Savings Account Comparison — Best Savings Rates — GrindStack",
  description:
    "Compare easy access, notice, and fixed-rate savings accounts. See which UK savings account gives you the best returns on your deposit and monthly contributions.",
};

export default function UkSavingsAccountComparisonPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-8">
      <div className="mb-8">
        <p className="text-xs font-medium text-secondary uppercase tracking-widest mb-2">
          🇬🇧 United Kingdom
        </p>
        <h1 className="font-serif text-3xl md:text-4xl text-primary mb-3">
          UK Savings Account Comparison
        </h1>
        <p className="text-secondary text-base leading-relaxed max-w-2xl">
          Compare different UK savings accounts to find the best option for your money. See how much interest you could earn from easy access, notice accounts, fixed rates, and ISAs.
        </p>
      </div>

      <UkSavingsAccountComparison />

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
            href="/tools/uk/emergency-fund-calculator"
            className="group block bg-surface rounded-card border border-primary/20 p-4 hover:border-primary/40 hover:shadow-card transition-all"
          >
            <h3 className="font-sans font-semibold text-sm text-primary group-hover:text-primary mb-1">
              Emergency Fund Calculator
            </h3>
            <p className="text-xs text-secondary">How much to save based on your monthly burn rate</p>
          </a>
        </div>
      </div>
    </main>
  );
}
