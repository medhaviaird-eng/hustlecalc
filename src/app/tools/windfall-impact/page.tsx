import type { Metadata } from "next";
import Link from "next/link";
import { WindfallImpactCalculator } from "@/components/calculators/WindfallImpactCalculator";

export const metadata: Metadata = {
  title: "Windfall Impact Calculator — See How a One-Time Windfall Accelerates Your Path to FIRE",
  description:
    "Enter any one-time windfall amount — inheritance, bonus, sale proceeds — and instantly see how many years it shaves off your path to financial independence.",
};

const faqItems = [
  {
    question: "How does a windfall accelerate financial independence?",
    answer:
      "A windfall increases your investable portfolio immediately. Since investment returns compound over time, a larger starting balance grows disproportionately more than the same amount added gradually through savings. Even a modest $25,000 windfall can shave years off your FIRE timeline.",
  },
  {
    question: "Should I invest my windfall or pay off debt first?",
    answer:
      "If you have high-interest debt (credit cards, personal loans above 8–10%), paying it off first is often the better move — it's a guaranteed 'return' equal to the interest rate. For lower-interest debt (mortgage, student loans below 6%), investing typically wins over the long run since the market historically returns more. Use the calculator with 'Pay off debt first' selected to model your specific numbers.",
  },
  {
    question: "What happens if I keep the windfall as a cash emergency fund?",
    answer:
      "Keeping a windfall as cash preserves liquidity and security, but comes with an opportunity cost. Cash typically earns 4–5% in a high-yield savings account, while the stock market historically averages 7–10% annually. The calculator shows this trade-off explicitly — 'Keep as cash' will almost always result in a longer FI timeline compared to investing.",
  },
  {
    question: "Is the 25x annual expenses FIRE number always accurate?",
    answer:
      "The 25x rule (4% withdrawal rate) is a widely-used starting point based on historical stock and bond returns over 30-year periods. It assumes a roughly 60/40 portfolio and a 30-year retirement. Your actual number may be higher if you plan for a longer retirement, want more spending flexibility, or want to leave an inheritance. It may be lower if you have other income sources (rental property, pension) or plan to work part-time in retirement.",
  },
];

const relatedTools = [
  {
    name: "FIRE Calculator",
    slug: "fire-calculator",
    description: "Find your FIRE number and timeline with detailed projections",
  },
  {
    name: "Fat FIRE Calculator",
    slug: "fat-fire",
    description: "Target a more affluent retirement with a higher annual budget",
  },
  {
    name: "Coast FIRE Calculator",
    slug: "coast-fire",
    description: "Calculate how much you need invested now to coast to FI at normal retirement age",
  },
  {
    name: "Investment Risk Profiler",
    slug: "investment-risk-profiler",
    description: "Understand your risk tolerance and optimal asset allocation",
  },
];

export default function WindfallImpactPage() {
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
          Special Tools
        </span>
      </div>

      {/* Page header */}
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        Windfall Impact Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Got an inheritance, bonus, or sale proceeds? Instantly see how that one-time cash
        shaves years off your path to financial independence — and compare strategies for
        what to do with it.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <WindfallImpactCalculator />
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