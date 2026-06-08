import type { Metadata } from "next";
import Link from "next/link";
import { HelocCalculator } from "@/components/calculators/HelocCalculator";

export const metadata: Metadata = {
  title: "HELOC Calculator — Home Equity Line of Credit Payments & Capacity",
  description:
    "Calculate HELOC borrowing capacity, monthly payments during the draw and repayment periods, and total interest costs.",
};

const faqItems = [
  {
    question: "What is a HELOC?",
    answer:
      "A Home Equity Line of Credit (HELOC) is a revolving line of credit secured by your home. Unlike a traditional loan, a HELOC typically has two phases: a draw period where you can borrow and only pay interest, and a repayment period where you pay both principal and interest on the outstanding balance.",
  },
  {
    question: "How is HELOC borrowing capacity calculated?",
    answer:
      "Most lenders use a maximum Combined Loan-To-Value (CLTV) ratio of 85%. This means you can borrow up to 85% of your home's appraised value, minus whatever you still owe on your existing mortgage. For example, a $450,000 home with a $280,000 mortgage leaves $102,500 in maximum borrowing capacity.",
  },
  {
    question: "What is the difference between the draw period and repayment period?",
    answer:
      "During the draw period (typically 5–10 years), you only pay interest on the amount you've drawn — similar to a credit card backed by your home equity. During the repayment period (typically 10–20 years), your full balance is amortized and you pay principal and interest each month. The repayment period payment is typically significantly higher than the draw period payment.",
  },
  {
    question: "HELOC vs cash-out refinance: which is better?",
    answer:
      "A HELOC offers flexibility — you draw what you need and only pay interest on what you've used, and you can typically repay and re-borrow during the draw period. A cash-out refinance replaces your existing mortgage with a new, larger one at a fixed rate. Cash-out refis offer rate certainty but less flexibility. Use the comparison in the calculator to see how they stack up for your situation.",
  },
];

const relatedTools = [
  {
    name: "Refinance Breakeven",
    slug: "refinance-breakeven",
    description: "Calculate whether refinancing your mortgage saves money",
  },
  {
    name: "Loan Prepayment",
    slug: "loan-prepayment",
    description: "See how extra payments reduce your loan term and interest",
  },
  {
    name: "Debt Snowball vs Avalanche",
    slug: "debt-snowball-vs-avalanche",
    description: "Compare debt payoff strategies and find the fastest path to zero",
  },
  {
    name: "PSLF Forgiveness",
    slug: "pslf",
    description: "Estimate PSLF loan forgiveness for public sector workers",
  },
];

export default function HelocCalculatorPage() {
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
          Debt &amp; Loans
        </span>
      </div>

      {/* Page header */}
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        HELOC Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Understand how much home equity you can access, what your payments look like during the draw
        and repayment periods, and how a HELOC compares to a cash-out refinance.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <HelocCalculator />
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
