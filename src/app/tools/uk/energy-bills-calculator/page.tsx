import type { Metadata } from "next";
import { UkEnergyBillsCalculator } from "@/components/calculators/UkEnergyBillsCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Energy Bills Calculator — GrindStack",
  description:
    "Estimate your UK household energy bills based on Ofgem price caps and your consumption. See the impact of different tariffs, payment methods, and usage levels on your annual energy costs.",
};

const faqItems = [
  {
    question: "What is the Ofgem energy price cap?",
    answer:
      "The Ofgem price cap sets a maximum amount that energy suppliers can charge per unit of gas and electricity for customers on standard variable tariffs. It is reviewed quarterly and adjusted based on wholesale energy costs. The cap is expressed as a standing charge per day plus a per-kWh unit rate. The current cap level can be found on Ofgem's website.",
  },
  {
    question: "How are energy bills calculated?",
    answer:
      "Energy bills are calculated using: (daily standing charge × 365) + (electricity kWh used × unit rate) + (gas kWh used × unit rate). Different payment methods (direct debit, prepayment, credit) have different unit rates — prepayment customers typically pay more than direct debit customers.",
  },
  {
    question: "What is the difference between standard and economy 7 meters?",
    answer:
      "Economy 7 (or white meter) gives you cheaper off-peak electricity rates for 7 hours at night, but higher daytime rates. It is suited to homes with storage heaters or hot water tanks that can run on night-time electricity. Whether it works for you depends on your usage pattern — if most of your electricity is used during the day, Economy 7 is unlikely to save you money.",
  },
  {
    question: "Should I switch to a fixed-rate energy tariff?",
    answer:
      "Fixed-rate tariffs lock in a unit rate for a set period, protecting you from price cap rises but also preventing you from benefiting if prices fall. Historically, fixed tariffs have often been more expensive than the price cap when wholesale prices are high. Use our calculator to compare scenarios and decide based on your expected usage and risk tolerance.",
  },
];

export default function EnergyBillsCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqItems.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: item.answer,
              },
            })),
          }),
        }}
      />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Energy Bills Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Estimate your household energy bills using Ofgem price cap rates. Choose your tariff type, payment method, and usage levels to see your estimated annual and monthly costs.
      </p>
      <div className="mb-16"><UkEnergyBillsCalculator /></div>
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Frequently Asked Questions</h2>
        <div className="flex flex-col gap-6">
          {faqItems.map((item, i) => (
            <div key={i} className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{item.question}</h3>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{item.answer}</p>
              {i < faqItems.length - 1 && <div className="border-t border-[var(--color-primary)]/10 mt-2" />}
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Calculators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: "Budget Calculator", slug: "budget-calculator" },
            { name: "Cost of Living Calculator", slug: "cost-of-living-calculator" },
            { name: "Inflation Calculator", slug: "inflation-calculator" },
          ].map((tool) => (
            <a
              key={tool.slug}
              href={`/tools/uk/${tool.slug}`}
              className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
            >
              <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)] leading-snug mb-1">
                {tool.name}
              </h3>
              <p className="text-xs text-[var(--color-text-secondary)]">→ Explore</p>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
