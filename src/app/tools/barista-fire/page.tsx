import type { Metadata } from "next";
import Link from "next/link";
import { BaristaFireCalculator } from "@/components/calculators/BaristaFireCalculator";

export const metadata: Metadata = {
  title: "Barista FIRE Calculator — Work Less, Still Retire Early",
  description:
    "Calculate how much less you need to retire with Barista FIRE. Model how part-time income reduces your FIRE number and lets you reach financial independence faster.",
};

const faqItems = [
  {
    question: "What is Barista FIRE?",
    answer:
      "Barista FIRE is a hybrid approach where you save aggressively enough that your investments cover most of your retirement expenses, then supplement with part-time work. This lets you reduce your workload while still achieving financial independence — the 'Barista' part comes from working just enough to cover day-to-day costs while your investments do the rest.",
  },
  {
    question: "How does part-time income reduce your FIRE number?",
    answer:
      "If you earn $20,000/year in part-time work, you only need your investments to cover $40,000/year instead of $60,000/year. Using the 4% rule, that drops your FIRE number from $1,500,000 to $1,000,000 — a $500,000 reduction. The calculator shows exactly how much your target FI number shrinks based on your expected part-time income.",
  },
  {
    question: "What are the risks of Barista FIRE?",
    answer:
      "The main risks are: reduced part-time income if your skills become obsolete or health declines, sequence-of-returns risk if you retire into a down market, and lifestyle inflation that erodes your part-time income advantage. The calculator models multiple scenarios so you can stress-test your plan. Consider keeping expenses well below your worst-case part-time income scenario.",
  },
  {
    question: "Is Barista FIRE the same as Coast FIRE?",
    answer:
      "No — Coast FIRE means you have enough invested that compound growth alone (with no further contributions) reaches your full FI number by retirement. Barista FIRE adds part-time income as a buffer, allowing you to stop full-time work earlier but potentially needing to work part-time indefinitely. Coast FIRE is more conservative; Barista FIRE requires ongoing part-time income to sustain the plan.",
  },
];

const relatedTools = [
  {
    name: "FIRE Calculator",
    slug: "fire-calculator",
    description: "Find your full FIRE number and years to financial independence",
  },
  {
    name: "Coast FIRE",
    slug: "coast-fire",
    description: "How much do you need invested now so compound growth does the rest",
  },
];

export default function BaristaFirePage() {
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
          FIRE &amp; Retirement
        </span>
      </div>

      {/* Page header */}
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        Barista FIRE Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Barista FIRE is a flexible approach to early retirement: save enough that your investments
        cover most expenses, then top up with part-time work. Calculate how much your FIRE number
        drops when you factor in part-time income and see how quickly you can get there.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <BaristaFireCalculator />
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