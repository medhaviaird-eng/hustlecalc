import type { Metadata } from "next";
import { UkEmergencyFundCalculator } from "@/components/calculators/UkEmergencyFundCalculator";

export const metadata: Metadata = {
  title: "UK Emergency Fund Calculator — GrindStack",
  description: "See how much you need saved for a financial cushion, how long your current savings would last, and how long it takes to build your target fund.",
};

export default function EmergencyFundPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Emergency Fund Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See how much you need saved, how long your current savings would last, and how long it takes to build your target emergency fund at your current savings rate.
      </p>
      <div className="mb-16"><UkEmergencyFundCalculator /></div>
    </main>
  );
}
