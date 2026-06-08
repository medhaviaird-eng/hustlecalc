import type { Metadata } from "next";
import Link from "next/link";
import { CostOfLivingCalculator } from "@/components/calculators/CostOfLivingCalculator";

export const metadata: Metadata = {
  title: "Cost of Living Calculator — Compare Cities & See Equivalent Income",
  description:
    "Compare the cost of living between two US cities. Input your current income and city, then see exactly what salary you'd need to maintain the same purchasing power in any other city.",
};

const faqItems = [
  {
    question: "How is the cost of living comparison calculated?",
    answer:
      "We use a composite cost index for each city relative to a baseline (Chicago at 100). The ratio between the target and current city indices gives a cost multiplier. Your equivalent income is your current income multiplied by this ratio. We then apply a lifestyle adjustment — frugal spending costs about 85% of the moderate baseline, while luxury spending runs about 150%.",
  },
  {
    question: "What do the category breakdowns represent?",
    answer:
      "The five categories — housing, food, transportation, healthcare, and entertainment — reflect typical household budget allocations. Each category has its own cost sensitivity relative to the overall city index. Housing tends to be the most variable (NYC housing is much more expensive than NYC groceries), while healthcare costs vary less dramatically between cities.",
  },
  {
    question: "Are these cost indices accurate for my specific situation?",
    answer:
      "These are broad averages for urban areas within each metro. Your actual experience may vary based on neighborhood, housing type, commute, and personal spending patterns. The calculator is best used as a general guide — a starting point for understanding relative costs rather than a precise prediction. Always research specific neighborhoods and housing markets before relocating.",
  },
  {
    question: "Why does a city with a lower cost index sometimes still feel expensive?",
    answer:
      "Cost indices measure average spending, not the full range of experiences. A city with a 95 index still has expensive neighborhoods, premium services, and lifestyle options. The index represents a hypothetical moderate lifestyle in a typical urban neighborhood. If you choose a high-end apartment in an expensive neighborhood, you'll pay above-index prices regardless of the city's average.",
  },
];

const relatedTools = [
  {
    name: "Roth vs Traditional IRA",
    slug: "roth-vs-traditional",
    description: "Compare Roth vs Traditional IRA after-tax values and breakeven tax rates",
  },
  {
    name: "401(k) Match Maximizer",
    slug: "401k-match-maximizer",
    description: "See exactly how much to contribute to capture your full employer match",
  },
  {
    name: "FIRE Calculator",
    slug: "fire-calculator",
    description: "Find your FIRE number and see how long until financial independence",
  },
  {
    name: "Salary → Hourly",
    slug: "salary-hourly-converter",
    description: "Convert any salary offer to an hourly rate for easy comparison",
  },
];

export default function CostOfLivingPage() {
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
        Cost of Living Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Compare the cost of living between 20 US cities. Enter your current income and
        city, then see exactly what salary you'd need to maintain the same purchasing
        power anywhere else.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <CostOfLivingCalculator />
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
                  className="flex-shrink-0 mt-0.5 text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] transition-colors"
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
