import type { Metadata } from "next";
import { UkStampDutyCalculator } from "@/components/calculators/UkStampDutyCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Stamp Duty Calculator — GrindStack",
  description:
    "Calculate UK Stamp Duty Land Tax on residential property purchases. See the SDLT rate for England, Scotland, Wales, and Northern Ireland with exemptions for first-time buyers.",
};

const faqItems = [
  {
    question: "How is Stamp Duty calculated in the UK?",
    answer:
      "Stamp Duty Land Tax (SDLT) is calculated on a tiered system where different portions of the property price fall into different tax bands. In England and Northern Ireland, the standard rates start at 0% up to £125,000, then 2% up to £250,000, 5% up to £925,000, 10% up to £1.5 million, and 12% above that. Scotland uses Land and Buildings Transaction Tax (LBTT) with different bands, and Wales uses Land Transaction Tax (LTT).",
  },
  {
    question: "Do first-time buyers pay less Stamp Duty?",
    answer:
      "In England and Northern Ireland, first-time buyers are exempt on properties up to £425,000 and pay 5% on the portion between £425,001 and £625,000. No SDLT is due on the first £425,000 for qualifying first-time buyers. Scotland and Wales have their own first-time buyer relief schemes with different thresholds.",
  },
  {
    question: "What is the additional Stamp Duty for Buy-to-Let?",
    answer:
      "Since April 2016, an additional 3% SDLT is charged on purchases of residential properties where the buyer already owns another property. This surcharge applies on top of the standard SDLT rates and means most buy-to-let purchases and second homes start at the 3% rate in band one.",
  },
  {
    question: "Are there any Stamp Duty exemptions?",
    answer:
      "Transfers of property between spouses or civil partners as part of a divorce or separation are exempt. Property left in wills is generally exempt. Commercial property and land purchases have different rules. There is also a small-value exemption threshold — no SDLT is due on purchases of £40,000 or less.",
  },
];

export default function StampDutyCalculatorPage() {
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Stamp Duty Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Calculate Stamp Duty Land Tax on residential property purchases across England, Scotland, Wales, and Northern Ireland. Includes first-time buyer relief and buy-to-let surcharge calculations.
      </p>
      <div className="mb-16"><UkStampDutyCalculator /></div>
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
            { name: "Buy vs. Rent Calculator", slug: "buy-vs-rent-calculator" },
            { name: "Mortgage Affordability Calculator", slug: "mortgage-affordability-calculator" },
            { name: "Budget Calculator", slug: "budget-calculator" },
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
