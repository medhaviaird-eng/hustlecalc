import type { Metadata } from "next";
import Link from "next/link";
import { FireReadinessQuiz } from "@/components/calculators/FireReadinessQuiz";

export const metadata: Metadata = {
  title: "FIRE Readiness Assessment Quiz — Discover Your FI Type",
  description:
    "Answer 8 quick questions to discover whether you're a Fat FI, Lean FI, Barista FI, Coast FI, or Pre-FI type — and get a personalized plan for your financial independence journey.",
};

const faqItems = [
  {
    question: "What do the different FI types mean?",
    answer:
      "FI types classify where you are on the financial independence spectrum. 'Pre-FI' means you're in early stages with foundational work ahead. 'Coast FI' means you could stop saving today and still reach traditional retirement age comfortably through compounding alone. 'Barista FI' means your investments cover essential expenses — you just need light income to cover the gap. 'Lean FI' and 'Fat FI' represent progressively more affluent versions of full financial independence, with different annual spending budgets in retirement.",
  },
  {
    question: "How accurate is this quiz?",
    answer:
      "The quiz gives a directional classification based on your self-reported financial health across savings rate, emergency fund, debt, income stability, investment knowledge, health coverage, timeline, and motivation. It's a useful starting point for reflection, not a comprehensive financial plan. For precise FIRE projections, use the FIRE Calculator or Fat FIRE Calculator with your actual numbers.",
  },
  {
    question: "Can I change my FI type classification?",
    answer:
      "Absolutely — your FI type is not fixed. Increasing your savings rate, paying off debt, building an emergency fund, or landing a higher income job can move you from Pre-FI to Coast FI to Lean FI over time. The quiz is designed to show you where you are and give you the specific next steps to advance. Retake the quiz after making significant financial changes to see your updated classification.",
  },
  {
    question: "Does this quiz store my answers?",
    answer:
      "No — all quiz data stays in your browser session. Your answers are never sent to any server. The only thing shared is the result type and score if you use the share button (via a URL parameter), which contains only your aggregate score and type, not individual answers. No personal financial data is transmitted.",
  },
];

const relatedTools = [
  {
    name: "FIRE Calculator",
    slug: "fire-calculator",
    description: "Get your exact FIRE number and a year-by-year path to financial independence",
  },
  {
    name: "Fat FIRE Calculator",
    slug: "fat-fire",
    description: "Model a more affluent version of FIRE with a higher spending budget",
  },
  {
    name: "Coast FIRE Calculator",
    slug: "coast-fire",
    description: "Calculate how much you need invested now to coast to FI at normal retirement age",
  },
  {
    name: "Windfall Impact Calculator",
    slug: "windfall-impact",
    description: "See how a one-time windfall shaves years off your path to financial independence",
  },
];

export default function FireReadinessQuizPage() {
  return (
    <main className="max-w-[800px] mx-auto px-6 py-12">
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
        FIRE Readiness Assessment
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        8 questions. 2 minutes. Discover whether you&apos;re a Fat FI, Lean FI, Barista FI,
        Coast FI, or Pre-FI — and get personalized next steps to move forward.
      </p>

      {/* Quiz */}
      <div className="mb-16">
        <FireReadinessQuiz />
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