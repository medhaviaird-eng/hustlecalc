import type { Metadata } from "next";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { UkCapitalGainsCalculator } from "@/components/calculators/UkCapitalGainsCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Capital Gains Calculator — GrindStack",
  description:
    "Calculate your UK Capital Gains Tax on asset sales. Enter the sale proceeds and original cost to see your gain, tax allowance usage, and estimated CGT liability.",
};

const faqItems = [
  {
    question: "What is Capital Gains Tax in the UK?",
    answer:
      "Capital Gains Tax (CGT) is a tax on the profit made when you sell or dispose of an asset that has increased in value. It is the gain — the difference between what you paid for it and what you sold it for — that is taxed, not the full sale amount. CGT rates are 18% for basic-rate taxpayers and 24% for higher/additional-rate taxpayers on residential property.",
  },
  {
    question: "What is the annual Capital Gains Tax exempt amount?",
    answer:
      `Each individual has an annual exempt amount (AEA) of ${CGT_RATES.annualExemption.toLocaleString()} for 2026-27. This means you can make ${CGT_RATES.annualExemption.toLocaleString()} of net capital gains per year without paying any CGT. Married couples and civil partners can each use their own AEA, potentially sheltering ${(CGT_RATES.annualExemption * 2).toLocaleString()} per year. Using this allowance every year is one of the most effective CGT planning strategies.`
  },
  {
    question: "Do I have to pay CGT on my home?",
    answer:
      "Usually not. Your main home (principal private residence) is exempt from CGT under Private Residence Relief. However, you may owe CGT if you have a lodger, run a business from home, or the property has a large garden (over 0.5 hectares). Also, if you have more than one home, only one can qualify for the full relief at a time.",
  },
  {
    question: "Can I reduce my Capital Gains Tax bill?",
    answer:
      `Yes. Strategies include: using your £${CGT_RATES.annualExemption.toLocaleString()} annual exempt amount each year, transferring assets to your spouse or civil partner to double the exempt amount, investing in tax-efficient vehicles like ISAs and pensions, offsetting losses against gains, and timing sales to use your personal allowance. Business Asset Disposal Relief reduces CGT to 10% on qualifying business gains up to a lifetime limit of £1 million.`,
  },
];

export default function CapitalGainsCalculatorPage() {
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Capital Gains Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Calculate the Capital Gains Tax on your asset sale. Enter the sale proceeds and original cost to see your net gain, how much of your annual allowance you are using, and your estimated CGT bill.
      </p>
      <div className="mb-16"><UkCapitalGainsCalculator /></div>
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
            { name: "Capital Gains Loss Carryforward", slug: "capital-gains-loss-carryforward-calculator" },
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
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
