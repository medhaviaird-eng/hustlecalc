import type { Metadata } from "next";
import { UkMarriageAllowanceCalculator } from "@/components/calculators/UkMarriageAllowanceCalculator";

export const metadata: Metadata = {
  title: "UK Marriage Allowance Calculator — GrindStack",
  description: "Check if you qualify for Marriage Allowance — transferring £1,260 of your PA to your spouse. Shows whether you're eligible and the annual tax saving.",
};

export default function MarriageAllowancePage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Marriage Allowance Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Check if your household qualifies for Marriage Allowance. Lower earner transfers £1,260 of PA to higher earner — saves £252/year.
      </p>
      <div className="mb-16"><UkMarriageAllowanceCalculator /></div>
    </main>
  );
}
