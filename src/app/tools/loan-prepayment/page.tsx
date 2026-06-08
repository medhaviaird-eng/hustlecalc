import type { Metadata } from "next";
import Link from "next/link";
import { LoanPrepaymentCalculator } from "@/components/calculators/LoanPrepaymentCalculator";

export const metadata: Metadata = {
  title: "Loan Prepayment Calculator — GrindStack",
  description:
    "See how much time and interest you save by making extra payments on your mortgage, student loan, or car loan. Calculate your new payoff date and amortization shift.",
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Does making extra payments on a loan always save money?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, almost always. Every extra dollar goes directly to principal, reducing the balance that future interest accrues on. Even small extra payments can shave years off a loan and save thousands in interest.",
      },
    },
    {
      "@type": "Question",
      name: "Should I pay extra on my mortgage or invest the money instead?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "It depends on your loan rate versus expected investment returns. Paying off debt is a guaranteed return equal to your loan rate. If your loan rate is lower than historical investment returns (around 7% for broad market indices), investing may come out ahead — but investing carries risk. Many financial planners recommend paying off high-interest debt before investing.",
      },
    },
    {
      "@type": "Question",
      name: "What is an amortization schedule?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "An amortization schedule is a table that shows how each payment is split between principal and interest over the life of a loan. Early in the loan, most of each payment is interest. Later in the loan, most goes to principal. Extra payments shift this balance faster.",
      },
    },
    {
      "@type": "Question",
      name: "What does amortization shift mean?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Amortization shift shows how making extra payments changes the principal-to-interest split of each payment. With regular payments, most of each payment is interest early on. Extra payments go almost entirely to principal from day one, so the schedule shifts faster toward principal-heavy payments.",
      },
    },
    {
      "@type": "Question",
      name: "Should I round up my mortgage payment or make a separate extra payment?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Both work, but a separate extra payment is often clearer — it ensures the lender applies the extra directly to principal rather than prepaying next month's payment. Always label extra payments as principal-only to avoid confusion.",
      },
    },
  ],
};

export default function LoanPrepaymentPage() {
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
        <span className="text-[var(--color-primary)]">Loan Prepayment</span>
      </nav>

      {/* Category badge */}
      <div className="mb-4">
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] leading-none">
          Debt & Loans
        </span>
      </div>

      {/* Page title */}
      <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-2">
        Loan Prepayment Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See exactly how much time and interest you save by paying extra on your loan each month —
        and how that extra payment is split between principal and interest.
      </p>

      {/* Calculator */}
      <LoanPrepaymentCalculator />

      {/* Related tools */}
      <div className="mt-12 pt-8 border-t border-[var(--color-primary)]/10">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium mb-4">
          Related Tools
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/tools/debt-snowball-vs-avalanche"
            className="group flex items-center justify-between gap-3 bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div>
              <p className="font-sans font-semibold text-[var(--color-text-primary)] text-sm mb-1">
                Debt Snowball vs Avalanche
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Compare strategies for paying off multiple debts faster.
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
                Find out if a lower rate justifies the closing costs.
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
