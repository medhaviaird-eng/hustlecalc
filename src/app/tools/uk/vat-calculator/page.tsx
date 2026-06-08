import type { Metadata } from "next";
import { UkVatCalculator } from "@/components/calculators/UkVatCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK VAT Calculator — GrindStack",
  description:
    "Add or remove VAT from any amount at the standard 20% rate, reduced 5% rate, or zero rate. Compare current and historical UK VAT rates and see exactly what you're paying.",
};

const faqItems = [
  {
    question: "What are the current UK VAT rates?",
    answer:
      "The standard VAT rate is 20% and applies to most goods and services. A reduced rate of 5% applies to items like home energy, child car seats, and some mobility aids. Zero rate (0%) applies to most food, books, children's clothing, and public transport. Some items are exempt from VAT entirely, such as education and healthcare.",
  },
  {
    question: "How do I add VAT to a net amount?",
    answer:
      "To add VAT to a net (excluding VAT) amount, multiply by 1.20 for the standard rate. For example, £100 + 20% VAT = £120. You can also reverse this to find the VAT content — £120 ÷ 6 = £20 VAT.",
  },
  {
    question: "How do I remove VAT from a gross amount?",
    answer:
      "To extract VAT from a gross (inclusive of VAT) amount at the standard rate, divide by 6 to get the VAT portion, or divide by 1.20 to get the net. For example, £120 ÷ 6 = £20 VAT; £120 ÷ 1.20 = £100 net.",
  },
  {
    question: "Are there items that are exempt from UK VAT?",
    answer:
      "Yes. VAT-exempt items include: food (except restaurant meals), education, healthcare, insurance, finance and banking services, postage stamps, and public transport. Businesses registered for VAT still cannot reclaim VAT on exempt purchases.",
  },
];

export default function VatCalculatorPage() {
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK VAT Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Add or remove VAT at the standard 20% rate, reduced 5% rate, or zero rate. See the exact VAT content of any price and compare scenarios side by side.
      </p>
      <div className="mb-16"><UkVatCalculator /></div>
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
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Budget Calculator", slug: "budget-calculator" },
            { name: "Self-Employed Tax Calculator", slug: "self-employed-tax-calculator" },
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
