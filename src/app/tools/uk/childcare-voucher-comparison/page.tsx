import type { Metadata } from "next";
import { CHILDCARE_VOUCHER_LIMITS } from "@/lib/uk-tax-data";
import { UkChildcareVoucherComparison } from "@/components/calculators/UkChildcareVoucherComparison";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

const faqItems = [
  {
    question: "What are employer childcare vouchers?",
    answer:
      `Your employer deducts vouchers from your gross salary before tax and National Insurance. Basic-rate taxpayers can receive up to £${CHILDCARE_VOUCHER_LIMITS.basic}/week tax-free. Higher and additional-rate taxpayers have lower exemptions (£${CHILDCARE_VOUCHER_LIMITS.higher}/week and £${CHILDCARE_VOUCHER_LIMITS.additional}/week respectively). Your employer also saves employer NI on the voucher amount.`,
  },
  {
    question: "What is Tax-Free Childcare?",
    answer:
      "The government adds 20% to whatever you pay for registered childcare, on costs up to £10,000 per child per year. For a child in full-time nursery at £12,000/year, you receive a £2,000 top-up. You must open a Tax-Free Childcare account and deposit childcare costs yourself — your employer does not administer it.",
  },
  {
    question: "Can I use both schemes at the same time?",
    answer:
      "No — you cannot use both schemes for the same childcare costs in the same period. However, you can use vouchers for one child and Tax-Free Childcare for another, or use vouchers for part of the year and TFC for another part. The combined strategy: use vouchers to cover as much cost as possible within your exemption, then use TFC on whatever costs remain.",
  },
  {
    question: "Which scheme saves me more?",
    answer:
      "For most basic-rate taxpayers with young children in full-time nursery, Tax-Free Childcare wins — a £2,000/year top-up beats the ~£572 annual tax saving on max vouchers. Higher-rate parents with part-time childcare needs may find vouchers competitive. The gap widens with childcare costs and shrinks with part-time hours.",
  },
];

export const metadata: Metadata = {
  title: "UK Childcare Voucher Comparison — GrindStack",
  description:
    "Compare employer childcare vouchers vs. Tax-Free Childcare to find which saves you more. Includes combined scheme optimisation and multi-year projections.",
};

export default function ChildcareVoucherComparisonPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Childcare Voucher Comparison", description: "Compare employer childcare vouchers vs. Tax-Free Childcare to find which saves you more. Includes combined scheme optimisation and multi-year projections.", url: "/tools/uk/childcare-voucher-comparison", category: "UK Finance" }} />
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
        Childcare Voucher Comparison
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Employer childcare vouchers and Tax-Free Childcare cannot both cover the same
        childcare costs. This calculator shows exactly which saves you more — and whether
        combining both is worth it.
      </p>

      <div className="mb-16">
        <UkChildcareVoucherComparison />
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
              {i < faqItems.length - 1 && <div className="border-t border-[var(--color-primary)]/10 mt-2" />}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Calculators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: "Childcare Cost Calculator", slug: "childcare-cost-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Budget Calculator", slug: "budget-calculator" },
            { name: "Child Benefit Tax Calculator", slug: "child-benefit-tax-calculator" },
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
