// src/app/tools/uk/pension-salary-sacrifice-calculator/page.tsx
import type { Metadata } from "next";
import { UkPensionSacrificeCalculator } from "@/components/calculators/UkPensionSacrificeCalculator";

export const metadata: Metadata = {
  title: "UK Pension Salary Sacrifice Calculator — GrindStack",
  description:
    "Compare relief-at-source vs salary sacrifice pension contributions. See the real cost to you, what you save in tax and NI, and whether salary sacrifice beats relief at source.",
};

export default function PensionSacrificePage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        Pension Salary Sacrifice Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Confused about whether to salary sacrifice into your pension? See exactly what it costs you, what you save in tax and NI, and whether salary sacrifice beats relief at source.
      </p>
      <div className="mb-16">
        <UkPensionSacrificeCalculator />
      </div>
    </main>
  );
}