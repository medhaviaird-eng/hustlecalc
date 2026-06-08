import type { Metadata } from "next";
import Link from "next/link";
import { LifeEnergyCalculator } from "@/components/calculators/LifeEnergyCalculator";

export const metadata: Metadata = {
  title: "Life Energy Calculator — What Does It Really Cost?",
  description:
    "Convert any purchase into hours of your life. See how many hours at your real hourly rate that new phone, vacation, or coffee really costs — then decide if it's worth it.",
};

const faqItems = [
  {
    question: "What is the Life Energy Calculator?",
    answer:
      "The Life Energy Calculator converts any price into the hours of your working life it costs. Instead of looking at $999 and thinking 'a lot,' you see it's, say, 29 hours — giving you a visceral, honest sense of whether something is actually worth it.",
  },
  {
    question: "What's my 'real hourly rate' and why should I use that instead of my salary?",
    answer:
      "Your nominal hourly rate (salary ÷ 2080) overstates what you actually earn because it ignores taxes, commute time, and work costs. Your real hourly rate is what you're left with after those costs — it's the true measure of your time's worth. Use our Real Hourly Rate Calculator to find yours.",
  },
  {
    question: "Why are the comparison numbers useful?",
    answer:
      "Seeing 'this costs 29 hours of your life' is abstract. But comparing that to what the average American spends on the same category (e.g., ~3 hours for a flagship phone) gives context. If you spend 29 hours on a phone that most people spend 3 hours on, that's a meaningful signal.",
  },
  {
    question: "Is this just about discouraging spending?",
    answer:
      "Not at all. The goal is informed decision-making. A $300 vacation might cost 9 hours of your life and be absolutely worth it — knowing that, you can enjoy it fully. The calculator just gives you the data to make that call consciously rather than reflexively.",
  },
];

const relatedTools = [
  {
    name: "Real Hourly Rate",
    slug: "real-hourly-rate",
    description: "Find your true hourly rate after taxes, commute, and work costs",
  },
  {
    name: "FIRE Calculator",
    slug: "fire-calculator",
    description: "See how long until your investments cover your lifestyle",
  },
  {
    name: "Pay Raise Impact",
    slug: "pay-raise-impact",
    description: "See exactly how a raise changes your take-home pay",
  },
  {
    name: "Side Hustle Profit",
    slug: "side-hustle-profit",
    description: "Figure out what your side gig really pays after expenses",
  },
];

export default function LifeEnergyPage() {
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
        Life Energy Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Every purchase is a slice of your life. Enter your real hourly rate and any price to see
        exactly how many hours of your working life it costs — then decide if it's worth it.
        Tip: use the dark mode toggle on the result card for better screenshots.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <LifeEnergyCalculator />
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