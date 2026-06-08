import type { Metadata } from "next";
import Link from "next/link";
import { RefinanceBreakevenCalculator } from "@/components/calculators/RefinanceBreakevenCalculator";

export const metadata: Metadata = {
  title: "Refinance Breakeven Calculator — See If Refinancing Saves You Money",
  description:
    "Calculate whether refinancing your mortgage makes financial sense. Shows your breakeven point, monthly savings, and total 30-year cost comparison.",
};

const faqItems = [
  {
    question: "What is a refinance breakeven point?",
    answer:
      "Your breakeven point is the number of months it takes for your monthly savings to equal the closing costs you paid to refinance. If you plan to stay in your home longer than the breakeven period, refinancing saves you money. If you move before breakeven, you lose money on the deal.",
  },
  {
    question: "How is the breakeven calculation done?",
    answer:
      "The calculator divides your total closing costs by your monthly savings. If your monthly payment goes up after refinancing (because you're choosing a longer term or the rate isn't low enough), the breakeven is undefined and refinancing is not recommended with those terms.",
  },
  {
    question: "What closing costs should I expect?",
    answer:
      "Closing costs on a refinance typically range from 1% to 2% of your loan balance. For a $300,000 loan, that's $3,000 to $6,000 in closing costs. This includes lender fees, title insurance, appraisal, and other third-party charges. Always get a Loan Estimate from your lender for the exact numbers.",
  },
  {
    question: "Does a lower monthly payment always mean a better deal?",
    answer:
      "Not necessarily. Stretching your loan term to lower your payment can actually cost you more over time, even with a lower rate. The 30-year comparison card shows the total cost of your current loan versus the new loan so you can see the full picture — not just the monthly payment.",
  },
];

const relatedTools = [
  {
    name: "HELOC Calculator",
    slug: "heloc-calculator",
    description: "Calculate HELOC payments, costs, and borrowing capacity",
  },
  {
    name: "Loan Prepayment",
    slug: "loan-prepayment",
    description: "See how extra payments cut your loan term and interest",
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

export default function RefinanceBreakevenPage() {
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
        Refinance Breakeven Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Refinancing can save you thousands — but only if you plan to stay in your home long enough
        to recoup the closing costs. Enter your numbers to see if it makes sense for you.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <RefinanceBreakevenCalculator />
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
