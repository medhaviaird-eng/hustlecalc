import type { Metadata } from "next";
import { UkLandlordProfitCalculator } from "@/components/calculators/UkLandlordProfitCalculator";

export const metadata: Metadata = {
  title: "UK Landlord Profit Calculator — GrindStack",
  description: "Calculate your rental property profit after mortgage, maintenance, insurance, letting fees, and void periods. See your net yield.",
};

export default function LandlordProfitPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Landlord Profit Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Calculate your rental property's true profitability. Enter all costs — mortgage, maintenance, insurance, void periods — to see your net yield after tax.
      </p>
      <div className="mb-16"><UkLandlordProfitCalculator /></div>
    </main>
  );
}