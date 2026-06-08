import type { Metadata } from "next";
import Link from "next/link";
import { PslfCalculator } from "@/components/calculators/PslfCalculator";

export const metadata: Metadata = {
  title: "PSLF Calculator — Compare PSLF vs SAVE vs Standard Repayment",
  description:
    "Compare Public Service Loan Forgiveness (PSLF), the SAVE plan, and Standard 10-year repayment. See exactly which strategy minimizes your student loan total cost, accounting for the tax treatment of forgiveness.",
};

const faqItems = [
  {
    question: "What is PSLF and how does it work?",
    answer:
      "PSLF (Public Service Loan Forgiveness) forgives the remaining federal student loan balance after 120 qualifying payments (10 years) while working full-time for a qualifying employer (government or certain non-profits). The forgiven amount is not taxed as income — that's a major advantage over income-driven plans like SAVE.",
  },
  {
    question: "What's the difference between SAVE and PSLF?",
    answer:
      "SAVE is an income-driven repayment plan where your payment is based on 10% of your discretionary income (income above 225% of the Federal Poverty Level). Undergrad loans are forgiven after 20 years, grad loans after 25 years — but the forgiven amount is taxed as ordinary income. PSLF uses a qualifying income-driven plan (like SAVE) but forgives remaining balances after 10 years tax-free. If you're in a qualifying job, PSLF is almost always better.",
  },
  {
    question: "Who qualifies for PSLF?",
    answer:
      "PSLF requires: (1) full-time employment at a federal, state, local, or tribal government organization, or a 501(c)(3) non-profit, (2) direct federal loans (consolidation may be required), (3) repayment under a qualifying income-driven plan, and (4) 120 separate qualifying payments. Part-time work, non-qualifying employers, and non-direct loans are disqualifying. Use the Federal Student Aid PSLF Help Tool to verify your employer qualifies.",
  },
  {
    question: "Why are some calculators wrong about PSLF?",
    answer:
      "Most free PSLF calculators simplify the math too aggressively — they skip the income-driven payment calculation, ignore how FPL thresholds scale with family size, and don't account for the fact that SAVE forgiveness is taxed while PSLF forgiveness is not. This calculator uses the 225% FPL threshold and estimates a 22% tax on non-PSLF forgiveness, giving you a more realistic picture of net cost.",
  },
];

const relatedTools = [
  {
    name: "Student Loan Payoff",
    slug: "student-loan-payoff",
    description: "See how extra payments cut years off your loans",
  },
  {
    name: "Income-Driven Payment",
    slug: "income-driven-payment",
    description: "Estimate your monthly IDR payment under SAVE, PAYE, or IBR",
  },
  {
    name: "Refinance vs. PAYE",
    slug: "refinance-vs-paye",
    description: "Weigh refinancing against income-driven plans",
  },
  {
    name: "Salary to Hourly",
    slug: "salary-hourly-converter",
    description: "Understand the income figure driving your loan payments",
  },
];

export default function PslfCalculatorPage() {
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
        PSLF Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Compare PSLF, the SAVE income-driven plan, and Standard 10-year repayment side-by-side.
        Most tools get the tax treatment wrong — this one accounts for the fact that SAVE
        forgiveness is taxed as income while PSLF forgiveness is tax-free.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <PslfCalculator />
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