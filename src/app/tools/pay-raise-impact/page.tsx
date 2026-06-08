import type { Metadata } from "next";
import Link from "next/link";
import { PayRaiseImpactCalculator } from "@/components/calculators/PayRaiseImpactCalculator";

export const metadata: Metadata = {
  title: "Pay Raise Impact Calculator — See Your Real Take-Home After Taxes",
  description:
    "Find out how much of your pay raise actually reaches your bank account. Calculate your actual monthly take-home after federal and state taxes, see your new marginal bracket, and understand what your raise really buys.",
};

const faqItems = [
  {
    question: "Why is my take-home raise smaller than I expected?",
    answer:
      "Your raise is taxed at your marginal rate — the highest tax bracket your income touches. If a $5,000 raise pushes you from the 22% into the 24% bracket, the portion in the 24% bracket is taxed at 24%, plus state income tax on that same income. The IRS doesn't let you 'average' your tax rate across your whole income — only the top dollars are taxed at the top rate, but that rate applies to the entire raise in many cases.",
  },
  {
    question: "What is a marginal tax bracket?",
    answer:
      "The US uses progressive taxation: income is taxed in layers at increasing rates. The first ~$11,600 for single filers is taxed at 10%, the next chunk at 12%, then 22%, and so on. Your marginal bracket is the rate applied to your last dollar — and it only applies to income above the bracket threshold, not your entire salary. This calculator shows exactly which bracket your raise lands in.",
  },
  {
    question: "Does a raise always mean more take-home pay?",
    answer:
      "Almost always yes, but not always by the amount you'd think. The main exceptions are: (1) income phaseouts for Roth contributions, tax credits, or ACA subsidies where a raise can trigger a sudden reduction in benefits; (2) if you're near a bracket boundary where the extra tax on the raise exceeds the raise itself (extremely rare in the US tax system but theoretically possible with certain benefit phaseouts). In most cases, a raise adds to take-home, just less than the nominal amount.",
  },
  {
    question: "How does state income tax affect my raise?",
    answer:
      "State income tax is applied on top of federal tax to your raise income, and most states use their own marginal brackets. Some states (like Texas, Florida, Washington) have no state income tax — in those states, your raise is worth more after tax. Others (like California, New York, New Jersey) have high marginal rates that can eat 6-10% of your raise. This calculator lets you set your exact state rate to see your real take-home.",
  },
];

const relatedTools = [
  {
    name: "Freelance Tax Calculator",
    slug: "income",
    description: "Estimate quarterly self-employment tax and income tax for gig workers",
  },
  {
    name: "Real Hourly Rate Calculator",
    slug: "real-hourly-rate",
    description: "See what you're really earning per hour after all deductions and time investment",
  },
];

export default function PayRaiseImpactPage() {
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
          Income &amp; Freelance
        </span>
      </div>

      {/* Page header */}
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        Pay Raise Impact Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Your employer announces a $5,000 raise. Your bank account thinks it's much less. This
        calculator shows the real monthly take-home from any raise, your new marginal tax bracket,
        and what your raise actually buys in everyday terms.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <PayRaiseImpactCalculator />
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
