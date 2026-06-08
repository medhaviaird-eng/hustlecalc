import type { Metadata } from "next";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";
import { UkTaxCreditChecker } from "@/components/calculators/UkTaxCreditChecker";

export const metadata: Metadata = {
  title: "UK Tax Credit Checker — GrindStack",
  description:
    "Check your potential eligibility for UK Working Tax Credit and Child Tax Credit. Estimate your entitlement based on income, hours worked, and family circumstances.",
};

const faqItems = [
  {
    question: "What is Working Tax Credit?",
    answer:
      "Working Tax Credit is a UK government payment to working people on low incomes. It includes elements for basic work, hours worked (30+), lone parents, and disabled workers. It's being replaced by Universal Credit but existing claimants can still claim.",
  },
  {
    question: "What is Child Tax Credit?",
    answer:
      "Child Tax Credit is a UK benefit for families with children. It includes a family element for the first child and child elements for each child. It's being phased out in favour of Universal Credit but existing claims continue.",
  },
  {
    question: "How is tax credit calculated?",
    answer:
      "Tax credits are calculated based on your income, hours worked, number of children, and circumstances (disability, childcare costs). Your entitlement is reduced by 41p for every pound earned above the income threshold (£6,495 for 2026-27).",
  },
  {
    question: "Am I eligible for childcare support?",
    answer:
      "Working Tax Credit can cover up to 70% of eligible childcare costs if you work 30+ hours per week. The maximum eligible costs are £12,000/year for two or more children. This is being incorporated into Universal Credit.",
  },
];

export default function TaxCreditCheckerPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Tax Credit Checker", description: "Check your eligibility for UK Working Tax Credit and Child Tax Credit including income thresholds.", url: "/tools/uk/tax-credit-checker", category: "UK Finance" }} />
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
        UK Tax Credit Checker
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Estimate your potential eligibility for Working Tax Credit and Child Tax Credit. Enter your income, working hours, and family details to see an approximate entitlement.
      </p>

      <div className="mb-16">
        <UkTaxCreditChecker />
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
            { name: "Child Benefit Tax Calculator", slug: "child-benefit-tax-calculator" },
            { name: "Childcare Cost Calculator", slug: "childcare-cost-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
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