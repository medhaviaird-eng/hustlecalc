import type { Metadata } from "next";
import { UkCreditCardPayoffCalculator } from "@/components/calculators/UkCreditCardPayoffCalculator";

export const metadata: Metadata = {
  title: "UK Credit Card Payoff Calculator — GrindStack",
  description: "See the true cost of minimum payments vs fixed payments vs balance transfer. Shows how much interest you're really paying.",
};

export default function CreditCardPayoffPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Credit Card Payoff Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See exactly how much your credit card is really costing you. Compare minimum payments, fixed payments, and balance transfers to find the fastest and cheapest way to clear your balance.
      </p>
      <div className="mb-16"><UkCreditCardPayoffCalculator /></div>
    </main>
  );
}
