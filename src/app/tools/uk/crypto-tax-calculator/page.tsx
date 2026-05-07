import type { Metadata } from "next";
import { UkCryptoTaxCalculator } from "@/components/calculators/UkCryptoTaxCalculator";

export const metadata: Metadata = {
  title: "UK Crypto Tax Calculator — GrindStack",
  description: "Calculate your UK CGT on crypto gains. Shows the £3,000 annual exemption, FIFO cost basis, and net proceeds after tax.",
};

export default function CryptoTaxPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Crypto Tax Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Calculate the CGT on your crypto disposals. Shows the £3,000 annual exemption, cost basis methods, and your net proceeds after HMRC takes its share.
      </p>
      <div className="mb-16"><UkCryptoTaxCalculator /></div>
    </main>
  );
}