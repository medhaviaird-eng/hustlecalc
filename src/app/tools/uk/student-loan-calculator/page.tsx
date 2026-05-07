import type { Metadata } from "next";
import { UkStudentLoanCalculator } from "@/components/calculators/UkStudentLoanCalculator";

export const metadata: Metadata = {
  title: "UK Student Loan Calculator — GrindStack",
  description:
    "Estimate your UK student loan repayments by plan. See how long until your loan is written off, how much you'll repay total, and what a salary rise does to your monthly repayment.",
};

export default function StudentLoanPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Student Loan Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Plan 1, Plan 2, Plan 4, or no loan — see your monthly repayment, total paid, and when (or if) your loan gets written off after 30 years.
      </p>
      <div className="mb-16">
        <UkStudentLoanCalculator />
      </div>
    </main>
  );
}