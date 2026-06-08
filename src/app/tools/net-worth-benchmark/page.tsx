import type { Metadata } from "next";
import { NetWorthBenchmark } from "@/components/calculators/NetWorthBenchmark";

export const metadata: Metadata = {
  title: "Net Worth Benchmark Calculator — Where Do You Stand?",
  description:
    "Calculate your net worth and see how you compare to peers your age. Enter your assets and liabilities to discover your percentile rank and wealth multiplier.",
};

const faqItems = [
  {
    question: "What is net worth and how is it calculated?",
    answer:
      "Net worth is the total value of everything you own (assets) minus everything you owe (liabilities). For this calculator, assets include investments, home equity, and cash; liabilities include mortgage balance and other debts like car loans, student loans, and credit cards.",
  },
  {
    question: "How are the age benchmarks determined?",
    answer:
      "The benchmarks are based on aggregated survey data from consumer financial surveys (FDIC, Survey of Consumer Finances) and fintech platforms. They represent approximate 25th percentile, median, and 75th percentile net worth for each age group, and are updated periodically to reflect current economic conditions.",
  },
  {
    question: "Why does net worth matter more than income?",
    answer:
      "Income determines your cash flow — but net worth is a more complete picture of your financial position. Two people earning the same salary can have very different net worths depending on their savings rate, debt levels, and asset choices. Net worth measures actual accumulated wealth, not just earning power.",
  },
  {
    question: "Should I include my home in net worth calculations?",
    answer:
      "Yes, home equity (the market value of your home minus the remaining mortgage) is a legitimate part of your net worth. However, it's less liquid than stocks or cash, so some financial planners separate 'liquid net worth' (excluding home equity) when planning for early retirement or financial independence.",
  },
  {
    question: "How can I improve my net worth percentile?",
    answer:
      "Increase your savings rate, invest consistently in low-cost index funds, pay down high-interest debt, and avoid lifestyle inflation as your income grows. The single most powerful lever is consistently investing a high percentage of your income — time in the market beats timing the market.",
  },
];

const relatedTools = [
  {
    name: "Investment Risk Profiler",
    slug: "investment-risk-profiler",
    description: "Find your ideal portfolio allocation based on your profile",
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

export default function NetWorthBenchmarkPage() {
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
        Net Worth Benchmark Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Enter your assets and liabilities to calculate your net worth, discover how you compare
        to peers your age, and learn where you stand.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <NetWorthBenchmark />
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