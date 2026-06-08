import type { Metadata } from "next";
import { CHILDCARE_VOUCHER_LIMITS, TAX_FREE_CHILDCARE } from "@/lib/uk-tax-data";
import { UkChildcareCostCalculator } from "@/components/calculators/UkChildcareCostCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Childcare Cost Calculator — GrindStack",
  description:
    "Calculate the real cost of UK childcare with 15/30 free hours, Tax-Free Childcare (20%), and employer vouchers. Compare nursery, childminder, and au pair costs by region.",
};

const faqItems = [
  {
    question: "What's the difference between 15 and 30 free hours?",
    answer:
      "All children aged 3-4 in England qualify for 15 free hours per week with a registered provider. The 30-hour extension is income-based — both parents must each earn at least the National Living Wage over 16 hours per week (averaged). The 30 hours apply during term-time only; many providers charge a 'top-up' during holidays.",
  },
  {
    question: "Do 15 and 30 free hours apply outside England?",
    answer:
      "Scotland offers 16-17 hours per week for 3-4 year olds (the Scottish Childcare scheme). Wales offers 30 hours per week for 3-4 year olds. Northern Ireland offers 12.5 hours per week. This calculator uses England rates — adjust for your nation.",
  },
  {
    question: "How does Tax-Free Childcare interact with free hours?",
    answer:
      `They stack. Tax-Free Childcare tops up ${(TAX_FREE_CHILDCARE.bonusRate * 100).toFixed(0)}% of qualifying childcare costs up to £${TAX_FREE_CHILDCARE.maxAnnualCostPerChild.toLocaleString()} per child per year. If free hours cover 15 hours of a 40-hour week, you only pay for the remaining 25 hours — the ${(TAX_FREE_CHILDCARE.bonusRate * 100).toFixed(0)}% top-up then reduces that paid portion further.`,
  },
  {
    question: "Are childcare vouchers better than Tax-Free Childcare?",
    answer:
      `Tax-Free Childcare is generally more generous (${(TAX_FREE_CHILDCARE.bonusRate * 100).toFixed(0)}% of up to £${TAX_FREE_CHILDCARE.maxAnnualCostPerChild.toLocaleString()}/child = £${Math.round(TAX_FREE_CHILDCARE.maxAnnualCostPerChild * TAX_FREE_CHILDCARE.bonusRate).toLocaleString()}/year) vs. employer vouchers capped at £${CHILDCARE_VOUCHER_LIMITS.basic}/week (£${(CHILDCARE_VOUCHER_LIMITS.basic * 52).toLocaleString()}/year but with income tax and NI savings). However, employer vouchers escape both income tax and NI entirely, making them better for higher-rate taxpayers. You can usually only use one scheme per child.`,
  },
  {
    question: "What is the average nursery cost in the UK?",
    answer:
      "According to the Family and Childcare Trust / Coram Babychain, average nursery costs are approximately £290/week in London and £140/week in the rest of England for a full-time place for a under-two. Part-time rates are usually charged at a higher hourly rate.",
  },
  {
    question: "Can I use Tax-Free Childcare and free hours for the same child?",
    answer:
      "Yes. Free hours reduce the number of billable hours, and Tax-Free Childcare then gives 20% back on the remaining hours. Both schemes can be used simultaneously. Employer childcare vouchers, however, typically cannot be combined with Tax-Free Childcare.",
  },
];

export default function ChildcareCostCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Childcare Cost Calculator", description: "Calculate real cost of UK childcare with 15/30 free hours, Tax-Free Childcare (20%), and employer vouchers. Compare nursery, childminder, and au pair costs.", url: "/tools/uk/childcare-cost-calculator", category: "UK Finance" }} />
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
        UK Childcare Cost Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Find the true cost of childcare near you. Enter your nursery rate and see how 15 or 30 free hours, Tax-Free Childcare (20%), and employer vouchers reduce what you pay - all with 2026-27 rates.
      </p>

      <div className="mb-16">
        <UkChildcareCostCalculator />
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
            { name: "UK Maternity Pay Calculator", slug: "maternity-pay-calculator" },
            { name: "UK Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "UK Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "Child Benefit Calculator", slug: "child-benefit-calculator" },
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
