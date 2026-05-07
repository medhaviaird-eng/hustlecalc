// src/app/tools/uk/national-insurance-calculator/page.tsx
import type { Metadata } from "next";
import { UkNationalInsuranceCalculator } from "@/components/calculators/UkNationalInsuranceCalculator";

export const metadata: Metadata = {
  title: "UK National Insurance Calculator — GrindStack",
  description:
    "Calculate your UK National Insurance contributions. See exactly how much NI you pay and what's included in the 8% and 2% bands.",
};

export default function NICalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK National Insurance Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See exactly how much National Insurance you pay on your salary. 2024-25 rates: no NI below £12,570, 8% up to £50,270, then 2% above that.
      </p>
      <div className="mb-16">
        <UkNationalInsuranceCalculator />
      </div>
    </main>
  );
}
