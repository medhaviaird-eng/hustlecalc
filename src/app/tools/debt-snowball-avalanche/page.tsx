import type { Metadata } from "next";
import Link from "next/link";
import { DebtSnowballAvalanche } from "@/components/calculators/DebtSnowballAvalanche";

export const metadata: Metadata = {
  title: "Debt Snowball vs Avalanche — GrindStack",
  description:
    "Compare the debt snowball and debt avalanche strategies side by side. See how much interest you save and how long each method takes to make you debt-free.",
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "What is the debt snowball method?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "The debt snowball method targets your smallest debt balance first, regardless of interest rate. You pay minimums on all debts and throw every extra dollar at the smallest balance. When it's paid off, you roll that payment into the next smallest. The psychological wins from quick payoffs help keep you motivated.",
      },
    },
    {
      "@type": "Question",
      name: "What is the debt avalanche method?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "The debt avalanche method targets your highest-interest debt first, regardless of balance size. You pay minimums on all debts and put extra money toward the highest-rate debt. This mathematically minimizes total interest paid, but may take longer to see your first payoff win.",
      },
    },
    {
      "@type": "Question",
      name: "Which method saves more money?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "The debt avalanche virtually always saves more money — or at minimum the same — because it targets high-interest debt first, which accrues the most cost over time. The snowball only saves more if paying off a small balance first frees up enough minimum payment to accelerate everything else significantly.",
      },
    },
    {
      "@type": "Question",
      name: "Should I use snowball or avalanche?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Use avalanche if you want to minimize total interest paid and can stay motivated without immediate wins. Use snowball if you need frequent psychological wins to stay on track — the fast early victories can build unstoppable momentum. Either is better than making minimum payments indefinitely.",
      },
    },
    {
      "@type": "Question",
      name: "What is a hybrid debt payoff approach?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "A hybrid approach pays off the debt with the highest balance first, regardless of rate. This offers a middle path: you get a visible milestone (a fully paid-off account) while still generally targeting larger balances that carry more principal exposure. Some people find this balances financial optimization with psychological reward.",
      },
    },
  ],
};

export default function DebtSnowballAvalanchePage() {
  return (
    <main className="max-w-[960px] mx-auto px-6 py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] mb-6">
        <Link href="/tools" className="hover:text-[var(--color-primary)] transition-colors">
          Tools
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/tools/debt" className="hover:text-[var(--color-primary)] transition-colors">
          Debt & Loans
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[var(--color-primary)]">Snowball vs Avalanche</span>
      </nav>

      {/* Category badge */}
      <div className="mb-4">
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] leading-none">
          Debt & Loans
        </span>
      </div>

      {/* Page title */}
      <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-2">
        Debt Snowball vs Avalanche
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Two strategies. One debt-free date. Compare the snowball and avalanche methods side by
        side to see which gets you there faster and cheaper.
      </p>

      {/* Calculator */}
      <DebtSnowballAvalanche />

      {/* Related tools */}
      <div className="mt-12 pt-8 border-t border-[var(--color-primary)]/10">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium mb-4">
          Related Tools
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/tools/loan-prepayment"
            className="group flex items-center justify-between gap-3 bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div>
              <p className="font-sans font-semibold text-[var(--color-text-primary)] text-sm mb-1">
                Loan Prepayment Calculator
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                See how much you save by paying extra on your mortgage or student loan.
              </p>
            </div>
            <svg
              className="flex-shrink-0 text-[var(--color-text-secondary)] group-hover:text-[var(--color-primary)] transition-colors"
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 7h10M8 3l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <Link
            href="/tools/refinance-breakeven"
            className="group flex items-center justify-between gap-3 bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div>
              <p className="font-sans font-semibold text-[var(--color-text-primary)] text-sm mb-1">
                Refinance Breakeven
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Find out if refinancing saves enough to cover the closing costs.
              </p>
            </div>
            <svg
              className="flex-shrink-0 text-[var(--color-text-secondary)] group-hover:text-[var(--color-primary)] transition-colors"
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 7h10M8 3l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        </div>
      </div>

      {/* FAQ schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
    </main>
  );
}
