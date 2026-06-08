import type { Metadata } from "next";
import Link from "next/link";
import { RothVsTraditionalCalculator } from "@/components/calculators/RothVsTraditional";

export const metadata: Metadata = {
  title: "Roth vs Traditional IRA Calculator — Compare After-Tax IRA Values",
  description:
    "Compare the after-tax value of Roth IRA vs Traditional IRA contributions. See your breakeven tax rate and find out which IRA wins for your specific situation.",
};

const faqItems = [
  {
    question: "What's the difference between a Traditional and Roth IRA?",
    answer:
      "The key difference is when you pay income tax. With a Traditional IRA, you contribute pre-tax dollars — you get a tax deduction now, but all withdrawals in retirement are taxed as ordinary income. With a Roth IRA, you contribute after-tax dollars — no deduction now, but qualified withdrawals in retirement are completely tax-free, including all growth.",
  },
  {
    question: "How do I know which tax rate to use for the comparison?",
    answer:
      "For your current marginal tax rate, use the combined federal and state marginal rate on your last dollars of income — typically 20–37% for federal alone depending on income. For retirement, estimate what you expect your marginal rate to be, accounting for Social Security income, required minimum distributions, and any changes to tax law. Many people expect their retirement rate to be lower than their working years rate.",
  },
  {
    question: "What is the breakeven tax rate?",
    answer:
      "The breakeven tax rate is the retirement tax rate at which Traditional and Roth produce identical after-tax results. If your expected retirement rate is below this breakeven, Traditional wins. If it's above, Roth wins. The breakeven is simply your current marginal tax rate — so if you're in the 22% bracket now and expect to be in the 15% bracket in retirement, Traditional typically wins.",
  },
  {
    question: "Are IRA contribution limits the same for both?",
    answer:
      "Yes. For 2024, the annual contribution limit is $7,000 (or $8,000 if you're age 50 or older). Both Traditional and Roth IRAs share the same limit — contributing to one reduces how much you can contribute to the other. Income limits also apply: Roth IRA contributions phase out at higher income levels, while Traditional IRA deductibility phases out if you have a workplace retirement plan.",
  },
];

const relatedTools = [
  {
    name: "401(k) Match Maximizer",
    slug: "401k-match-maximizer",
    description: "Maximize your employer 401(k) match for maximum free money",
  },
  {
    name: "FIRE Calculator",
    slug: "fire-calculator",
    description: "Find your FIRE number and track progress to financial independence",
  },
  {
    name: "Cost of Living",
    slug: "cost-of-living",
    description: "Compare cost of living between cities and see what salary you'd need",
  },
  {
    name: "Net Worth Benchmark",
    slug: "net-worth-benchmark",
    description: "See how your net worth compares to others by age and income",
  },
];

export default function RothVsTraditionalPage() {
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
          Investments &amp; Risk
        </span>
      </div>

      {/* Page header */}
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        Roth vs Traditional IRA Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Compare the true after-tax value of Roth vs Traditional IRA contributions.
        Enter your numbers to see which account type wins — and at what tax rate they
        break even.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <RothVsTraditionalCalculator />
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
