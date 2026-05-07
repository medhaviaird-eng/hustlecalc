import type { Metadata } from "next";
import { UkRentAffordabilityCalculator } from "@/components/calculators/UkRentAffordabilityCalculator";

export const metadata: Metadata = {
  title: "UK Rent Affordability Calculator — GrindStack",
  description: "See how much rent is safe at your salary level. Based on the 30-33% gross income rule with real UK take-home pay calculations.",
};

export default function RentAffordabilityPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Rent Affordability Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See how much rent you can safely afford based on your salary. Uses UK net take-home pay so you see the real picture — not just gross income numbers.
      </p>
      <div className="mb-16"><UkRentAffordabilityCalculator /></div>
    </main>
  );
}