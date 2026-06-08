import type { Metadata } from "next";
import { INHERITANCE_TAX } from "@/lib/uk-tax-data";
import { UkInheritanceTaxCalculator } from "@/components/calculators/UkInheritanceTaxCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Inheritance Tax Calculator — GrindStack",
  description:
    "Calculate potential Inheritance Tax (IHT) liability on your estate. Includes nil-rate band, residence nil-rate band, tapered gifts, and charity exemptions.",
};

const faqItems = [
  {
    question: "What is the Inheritance Tax nil-rate band?",
    answer:
      `The standard nil-rate band is £${INHERITANCE_TAX.nilRateBand.toLocaleString()}, meaning the first £${INHERITANCE_TAX.nilRateBand.toLocaleString()} of your estate is tax-free. This has been frozen at this level since 2009 and will remain frozen until April 2028.`,
  },
  {
    question: "What is the residence nil-rate band?",
    answer:
      `If you pass your home to direct descendants (children, grandchildren), you may get an additional £${INHERITANCE_TAX.residenceNilRateBand.toLocaleString()} nil-rate band (2026-27). This is being phased in and is means-tested for estates over £2 million.`,
  },
  {
    question: "How do tapered gifts work?",
    answer:
      "Gifts made 3-7 years before death may be subject to taper relief, reducing the tax burden. The closer to death, the higher the tax. Gifts made more than 7 years before death are fully exempt.",
  },
  {
    question: "Can I reduce my IHT bill?",
    answer:
      `Yes. Strategies include: making regular gifts from surplus income, using the annual exemption (£${INHERITANCE_TAX.annualGiftExemption.toLocaleString()}/year), leaving 10%+ to charity for a reduced ${(INHERITANCE_TAX.reducedRate * 100).toFixed(0)}% rate, and making lifetime gifts. Consult a financial adviser for personalized advice.`,
  },
];

export default function InheritanceTaxCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Inheritance Tax Calculator", description: "Calculate potential Inheritance Tax (IHT) liability on your estate including nil-rate band, residence nil-rate band, tapered gifts, and charity exemptions.", url: "/tools/uk/inheritance-tax-calculator", category: "UK Finance" }} />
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
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>

      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK Inheritance Tax Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Estimate your potential Inheritance Tax (IHT) liability. Enter your estate value, any gifts made in the last 7 years, and charity donations to see your estimated IHT bill.
      </p>

      <div className="mb-16">
        <UkInheritanceTaxCalculator />
      </div>

      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">
          Frequently Asked Questions
        </h2>
        <div className="flex flex-col gap-6">
          {faqItems.map((item, i) => (
            <div key={i} className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{item.question}</h3>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{item.answer}</p>
              {i < faqItems.length - 1 && (
                <div className="border-t border-[var(--color-primary)]/10 mt-2" />
              )}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Calculators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: "Capital Gains Tax Calculator", slug: "capital-gains-tax-calculator" },
            { name: "Estate Planning Guide", slug: "#" },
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