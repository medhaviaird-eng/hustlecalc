import type { Metadata } from "next";
import { InvestmentRiskProfiler } from "@/components/calculators/InvestmentRiskProfiler";

export const metadata: Metadata = {
  title: "Investment Risk Profiler — Find Your Ideal Portfolio Allocation",
  description:
    "Answer a few questions about your age, savings, and risk comfort to get classified into a risk profile and receive a specific portfolio allocation + fund recommendations.",
};

const faqItems = [
  {
    question: "How does the Investment Risk Profiler determine my risk profile?",
    answer:
      "The profiler uses a rules-based engine that evaluates your age, savings rate, years to retirement, and how your savings compare to annual expenses. It then classifies you into one of five profiles: Aggressive, Growth, Moderate, Conservative, or Preservation.",
  },
  {
    question: "What do the risk profiles mean?",
    answer:
      "Aggressive means you're comfortable with market volatility and have a long runway — we recommend an 85% stock portfolio. Growth is for mid-career builders with moderate savings rates — 75% stocks. Moderate is the classic all-weather 60/40 split. Conservative prioritises capital preservation with 40% stocks. Preservation is for those close to or in retirement, prioritising income and stability.",
  },
  {
    question: "What are the recommended funds?",
    answer:
      "The profiler recommends low-cost, broad-market index funds that match your profile. These include VTI (total US stock market), VXUS (international stocks), BND (total bond market), and others. Each fund is linked to a NerdWallet review page where you can learn more before investing.",
  },
  {
    question: "Why is account priority important?",
    answer:
      "Tax-advantaged accounts like 401k and Roth IRA offer benefits that taxable accounts don't. Prioritising them correctly can save you tens of thousands in taxes over your lifetime. The recommended order — 401k first (capture match), then Roth IRA, then HSA, then taxable — is based on the tax advantage each offers.",
  },
  {
    question: "What does the comparison chart show?",
    answer:
      "The chart projects three scenarios over your investment timeline: a conservative 40/60 portfolio, your recommended profile, and an aggressive 85/15 portfolio. All three use a 7% annual return assumption. The chart animates into view as you scroll down, giving you a visual sense of how different allocations perform over time.",
  },
];

const relatedTools = [
  {
    name: "Net Worth Benchmark",
    slug: "net-worth-benchmark",
    description: "Compare your net worth to peers your age",
  },
  {
    name: "Roth vs Traditional",
    slug: "roth-vs-traditional",
    description: "Which account type saves you more in taxes?",
  },
  {
    name: "401k Match Maximizer",
    slug: "401k-match-maximizer",
    description: "Are you leaving employer match on the table?",
  },
  {
    name: "Coast FIRE Calculator",
    slug: "coast-fire",
    description: "How much do you need invested to coast to FIRE?",
  },
];

export default function InvestmentRiskProfilerPage() {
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
        Investment Risk Profiler
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Answer a few questions about your age, savings, and comfort with market swings to get
        classified into a risk profile — and receive a specific portfolio allocation, fund list,
        and account priority sequence.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <InvestmentRiskProfiler />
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
            <a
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
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}