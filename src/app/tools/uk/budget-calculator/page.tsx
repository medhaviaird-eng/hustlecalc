import type { Metadata } from "next";
import { UkBudgetCalculator } from "@/components/calculators/UkBudgetCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Budget Calculator — GrindStack",
  description: "Apply the 50/30/20 rule to your UK income. See how your spending breaks down into needs, wants, and savings — and whether you're on track.",
};

const faqItems = [
  {
    question: "Is the 50/30/20 rule suitable for the UK given different living costs?",
    answer: "The 50/30/20 rule is a US-origin framework, so it requires some adjustment for UK budgets. Housing costs in particular tend to be higher in the UK relative to income than in the US. The 50/30/20 split works as a useful starting point, but many UK financial advisers suggest a 50/20/30 split (needs / savings / discretionary) given higher housing and childcare costs.",
  },
  {
    question: "What counts as 'needs' in the UK context?",
    answer: "'Needs' includes essential living costs such as rent or mortgage payments, utility bills (gas, electricity, water), council tax, groceries, transport to work, minimum debt repayments, and health insurance or NHS contributions. It does not include streaming subscriptions, gym memberships, or dining out — those fall into 'wants'.",
  },
  {
    question: "How do I account for irregular expenses like car MOT or annual insurance?",
    answer: "Irregular but predictable costs should be budgeted for monthly by dividing the annual cost by 12 and setting aside that amount each month. For example, if your car insurance costs £600 a year, set aside £50/month in a separate savings pot. This prevents irregular bills from derailing your monthly budget.",
  },
  {
    question: "Should I include pension contributions in my savings figure?",
    answer: "Yes — your total savings and long-term financial security contributions should include workplace and personal pension contributions. These are deducted from your salary before tax in most cases, so the real net cost to you is lower than the contribution amount. Counting them in your 'savings' allocation gives a more accurate picture of your financial progress.",
  },
];

export default function BudgetCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Budget Calculator", description: "Apply the 50/30/20 rule to your UK income. See how your spending breaks down into needs, wants, and savings.", url: "/tools/uk/budget-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Budget Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Apply the 50/30/20 rule to your monthly income. See how your spending breaks down into needs, wants, and savings — and get recommendations on where to adjust.
      </p>
      <div className="mb-16"><UkBudgetCalculator /></div>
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
            { name: "Emergency Fund Calculator", slug: "emergency-fund-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Cost of Living Calculator", slug: "cost-of-living-calculator" },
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