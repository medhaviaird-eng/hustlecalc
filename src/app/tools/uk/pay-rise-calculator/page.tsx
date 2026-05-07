import type { Metadata } from "next";
import { UkPayRiseCalculator } from "@/components/calculators/UkPayRiseCalculator";

export const metadata: Metadata = {
  title: "UK Pay Rise Calculator — GrindStack",
  description:
    "See exactly how much a pay rise adds to your monthly take-home after income tax and NI. Includes threshold-crossing warnings (higher rate, PA taper).",
};

export default function PayRisePage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Pay Rise Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Negotiated a raise? See exactly how much lands in your bank each month — not just the headline number. Includes warnings when your raise crosses tax band thresholds.
      </p>
      <div className="mb-16">
        <UkPayRiseCalculator />
      </div>
    </main>
  );
}