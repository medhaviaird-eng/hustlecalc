import type { Metadata } from "next";
import { UkSoleTraderVsLimitedCalculator } from "@/components/calculators/UkSoleTraderVsLimitedCalculator";

export const metadata: Metadata = {
  title: "UK Sole Trader vs Limited Company Calculator — GrindStack",
  description: "Compare the total tax bill of running your business as a sole trader vs limited company. See which structure saves you more.",
};

export default function SoleTraderVsLimitedPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">Sole Trader vs Limited Company</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See which business structure saves you the most in taxes. Compares sole trader (income tax + NIC) vs limited company (corporation tax + dividend tax).
      </p>
      <div className="mb-16"><UkSoleTraderVsLimitedCalculator /></div>
    </main>
  );
}