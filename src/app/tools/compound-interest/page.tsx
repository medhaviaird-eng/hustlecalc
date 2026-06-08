import type { Metadata } from "next";
import Link from "next/link";
import { CompoundInterestCalculator } from "@/components/calculators/CompoundInterestCalculator";

export const metadata: Metadata = {
  title: "Compound Interest Calculator — See Your Money Grow",
  description:
    "Calculate compound interest with monthly contributions, different compounding frequencies, and reinvestment options. Watch your initial investment and regular contributions grow over time.",
};

const faqItems = [
  {
    question: "What is compound interest?",
    answer:
      "Compound interest is interest earned on both your initial investment (principal) and the interest that accumulates over time. Unlike simple interest, where you only earn interest on the principal, compound interest allows your money to grow exponentially as each period's interest becomes part of the next period's calculation.",
  },
  {
    question: "Why does compounding frequency matter?",
    answer:
      "The more frequently interest compounds, the more your money grows. Monthly compounding (12x per year) will generate slightly more returns than quarterly (4x) or annual (1x) compounding because interest begins earning its own interest sooner. The difference is most noticeable with larger balances and longer time horizons.",
  },
  {
    question: "What is the Rule of 72?",
    answer:
      "The Rule of 72 is a quick way to estimate how long it takes for an investment to double. Simply divide 72 by your annual interest rate. For example, at 7% annual return, your money doubles approximately every 10.3 years (72 ÷ 7 = 10.3). This is especially powerful with long time horizons where doubling multiple times can generate substantial wealth.",
  },
  {
    question: "Should I reinvest my earnings?",
    answer:
      "For retirement accounts and long-term investment goals, reinvesting earnings is almost always the better choice. This allows compound growth to work in your favor. However, for income-focused strategies or short-term goals, you might prefer to take earnings as cash flow instead.",
  },
  {
    question: "What is a realistic expected return?",
    answer:
      "Historical stock market returns have averaged about 7-10% annually after inflation. A conservative estimate for long-term planning is 6-8%. Remember that returns vary and past performance doesn't guarantee future results. Diversification and regular contributions are more reliable wealth-building strategies than chasing high returns.",
  },
];

const relatedTools = [
  {
    name: "FIRE Calculator",
    slug: "fire-calculator",
    description: "Plan for financial independence and early retirement",
  },
  {
    name: "Investment Risk Profiler",
    slug: "investment-risk-profiler",
    description: "Find your optimal asset allocation",
  },
  {
    name: "Net Worth Benchmark",
    slug: "net-worth-benchmark",
    description: "See how your wealth compares by age",
  },
  {
    name: "Coast FIRE",
    slug: "coast-fire",
    description: "Calculate when you can stop saving and coast to retirement",
  },
];

export default function CompoundInterestPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      {/* FAQ schema */}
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

      {/* Category badge */}
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          Investing &amp; Retirement
        </span>
      </div>

      {/* Page header */}
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        Compound Interest Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See how your money grows over time with compound interest. Add monthly contributions,
        adjust compounding frequency, and choose whether to reinvest earnings to maximize your growth.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <CompoundInterestCalculator />
      </div>

      {/* FAQ Section */}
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

      {/* Related Tools */}
      <section>
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {relatedTools.map((tool) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
            >
              <div className="flex items-start justify-between gap-3 mb-1.5">
                <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)] leading-snug">
                  {tool.name}
                </h3>
                <svg
                  className="flex-shrink-0 mt-0.5 text-[var(--color-text-secondary)] group-hover:text-[var(--color-primary)] transition-colors"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 8h10M9 4l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">{tool.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}