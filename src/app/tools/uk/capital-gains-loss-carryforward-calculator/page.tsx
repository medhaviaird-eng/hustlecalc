import type { Metadata } from "next";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { UkCapitalGainsLossCarryforwardCalculator } from "@/components/calculators/UkCapitalGainsLossCarryforwardCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Capital Gains Loss Carryforward Calculator — GrindStack",
  description:
    "Track capital gains and losses across multiple tax years and calculate how losses can be carried forward to offset future gains. See your annual exempt amount usage and CGT liability.",
};

const faqItems = [
  {
    question: "Can I carry forward capital losses in the UK?",
    answer:
      "Yes. Capital losses can be carried forward indefinitely to offset against future capital gains. However, losses must first be set against gains in the year they arose before they can be carried forward. You can also backfill losses from the previous 4 tax years when filing your Self Assessment return.",
  },
  {
    question: "What is the annual Capital Gains Tax exempt amount?",
    answer:
      `The annual exempt amount (AEA) for individuals is ${CGT_RATES.annualExemption.toLocaleString()} per tax year (2026-27). This is the amount of net capital gains you can make each year without paying any CGT. Using this allowance every year is one of the most effective ways to reduce your lifetime CGT bill.`
  },
  {
    question: "How do losses from residential property differ from other assets?",
    answer:
      "Losses on residential property cannot be set against gains from other assets like shares — they can only be set against other residential property gains. This is known as 'property loss restriction'. However, you can still carry these losses forward to offset future residential property gains.",
  },
  {
    question: "Do I have to report capital gains on my tax return?",
    answer:
      "You must report and pay CGT on residential property within 60 days of the sale through the Capital Gains Tax on UK Property portal. For other assets, you report gains through Self Assessment by 31 January following the tax year. If your total gains are below the annual exempt amount, you do not normally need to report them.",
  },
];

export default function CapitalGainsLossCarryforwardCalculatorPage() {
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Capital Gains Loss Carryforward Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Track capital gains and losses across multiple tax years. See how carried-forward losses can reduce your future CGT bill and how close you are to using your annual exempt amount.
      </p>
      <div className="mb-16"><UkCapitalGainsLossCarryforwardCalculator /></div>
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
            { name: "Capital Gains Tax Calculator", slug: "capital-gains-tax-calculator" },
            { name: "Self-Employed Tax Calculator", slug: "self-employed-tax-calculator" },
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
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
