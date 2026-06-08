import type { Metadata } from "next";
import Link from "next/link";
import { CoastFireCalculator } from "@/components/calculators/CoastFireCalculator";

export const metadata: Metadata = {
  title: "Coast FIRE Calculator — How Much Do You Need Invested Now?",
  description:
    "Find out how much you need invested today so that compound growth alone gets you to financial independence by your target retirement age — with no more savings required.",
};

const faqItems = [
  {
    question: "What is Coast FIRE?",
    answer:
      "Coast FIRE means you have enough invested that, with no further contributions, compound growth alone will grow your portfolio to your full FIRE number by your target retirement age. You can 'coast' — stop saving and let your investments do the heavy lifting.",
  },
  {
    question: "How is the Coast FIRE number calculated?",
    answer:
      "The coast number uses the present value formula: your FI number (25x annual expenses) divided by (1 + annual return)^years until retirement. This tells you how much needs to be invested today so compound growth alone reaches your FI number without any additional savings.",
  },
  {
    question: "What if I'm already past my Coast FIRE number?",
    answer:
      "If your current balance already exceeds your Coast FIRE number, you're coasting — you can stop adding to your investments and still retire on track. The calculator shows 0 years to reach coast and 100%+ progress. From here, every dollar you save is optional extra cushion.",
  },
  {
    question: "Should I stop saving once I hit Coast FIRE?",
    answer:
      "Not necessarily. The comparison section shows the significant difference between coasting (just let investments grow) and continuing to save. If you can keep saving, you'll retire with substantially more — potentially years earlier or with a much more comfortable buffer.",
  },
];

const relatedTools = [
  {
    name: "FIRE Calculator",
    slug: "fire-calculator",
    description: "Calculate your full FIRE number and path to financial independence",
  },
  {
    name: "Barista FIRE",
    slug: "barista-fire",
    description: "Work part-time while your investments cover the rest",
  },
  {
    name: "Fat FIRE",
    slug: "fat-fire",
    description: "Target a more affluent early retirement with higher annual expenses",
  },
  {
    name: "Life Expectancy",
    slug: "life-expectancy",
    description: "Plan for the long haul — how long will your money last in retirement",
  },
];

export default function CoastFirePage() {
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
        Coast FIRE Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        How much do you need invested right now so that, with zero additional savings, compound
        growth alone carries you to financial independence by your target retirement age?
        That's your Coast FIRE number.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <CoastFireCalculator />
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