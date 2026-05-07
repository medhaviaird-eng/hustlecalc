import type { Metadata } from "next";
import { UkLoanCalculator } from "@/components/calculators/UkLoanCalculator";

export const metadata: Metadata = {
  title: "UK Loan Calculator — GrindStack",
  description: "Calculate your UK monthly loan payment, total interest, and total cost. Supports any loan amount, rate, and term.",
};

export default function LoanCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Loan Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See your exact monthly payment, total interest, and the true cost of any loan. Includes a full amortization table so you can see exactly how much of each payment goes to principal vs interest.
      </p>
      <div className="mb-16"><UkLoanCalculator /></div>
    </main>
  );
}
