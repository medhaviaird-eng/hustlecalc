import type { Metadata } from "next";
import { UkCostOfLivingCalculator } from "@/components/calculators/UkCostOfLivingCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Cost of Living Calculator — GrindStack",
  description: "Compare purchasing power across UK regions. See how far your salary goes in London vs the North East, and what's the real cost difference.",
};

export default function CostOfLivingPage() {
  const faqItems = [
    {
      question: "How is the UK cost of living calculated between regions?",
      answer: "The calculator uses regional price indices published by the Office for National Statistics (ONS), covering housing, food, transport, and utilities. London and the South East typically score 20–40% higher than the national average, while northern regions often fall 10–20% below it.",
    },
    {
      question: "Does council tax count toward cost of living in the UK?",
      answer: "Yes. Council tax varies significantly by band and local authority — a Band D property in Westminster costs over £1,000 per year more than the same band in Blackpool. The calculator accounts for these differences when comparing regions.",
    },
    {
      question: "What salary do I need to maintain the same lifestyle moving to London?",
      answer: "As a rough guide, you would need approximately 30–40% more gross income to maintain the same purchasing power in London compared to the national average. Our calculator adjusts for this using the regional price index so you can see the real equivalent figure.",
    },
    {
      question: "Are utility bills included in the cost of living comparison?",
      answer: "Energy bills in the UK are standardised by Ofgem price caps, so regional variation is minimal. However, housing costs — rent or mortgage — show the largest regional disparity and are the primary driver of the cost-of-living gap between areas.",
    },
  ];

  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Cost of Living Calculator", description: "Compare purchasing power across UK regions. See how far your salary goes in London vs the North East, and what's the real cost difference.", url: "/tools/uk/cost-of-living-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Cost of Living Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Compare how far your salary goes in different UK regions. See the real cost of living difference between London and the regions — and what you need to earn to maintain the same purchasing power.
      </p>
      <div className="mb-16"><UkCostOfLivingCalculator /></div>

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
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "Salary Calculator", slug: "salary-calculator" },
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
