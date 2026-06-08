import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Debt & Loans — GrindStack",
  description:
    "Crush your debt faster with calculators for the debt snowball, avalanche, loan prepayment, PSLF, refinancing, and HELOCs.",
};

const tools = [
  { name: "Debt Snowball vs Avalanche", slug: "debt-snowball-vs-avalanche" },
  { name: "Loan Prepayment", slug: "loan-prepayment" },
  { name: "PSLF Forgiveness", slug: "pslf" },
  { name: "Refinance Breakeven", slug: "refinance-breakeven" },
  { name: "HELOC Calculator", slug: "heloc" },
];

export default function DebtPage() {
  return (
    <main className="max-w-[960px] mx-auto px-6 py-12">
      {/* Category badge */}
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          Category
        </span>
      </div>

      {/* Page title */}
      <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-5">
        Debt &amp; Loans
      </h1>

      {/* Intro paragraph */}
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Not all debt is equal, and not all payoff strategies work the same for everyone. These tools
        help you compare methods, find your fastest path to zero, and decide whether refinancing
        makes sense for your specific situation.
      </p>

      {/* Tool grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
        {tools.map((tool) => (
          <Link
            key={tool.slug}
            href={`/tools/${tool.slug}`}
            className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <h2 className="font-sans font-semibold text-base text-[var(--color-text-primary)] leading-snug">
                {tool.name}
              </h2>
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
            <span className="inline-block text-xs font-medium px-2 py-0.5 rounded-full leading-none bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              Debt &amp; Loans
            </span>
          </Link>
        ))}
      </div>

      {/* Related guide CTA */}
      <div className="bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-6 flex items-center justify-between gap-4">
        <div>
          <p className="font-sans font-semibold text-[var(--color-primary)] text-sm mb-1">
            Read the Debt Guide
          </p>
          <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
            A strategic framework for prioritizing and eliminating debt — from credit cards to
            student loans to mortgages.
          </p>
        </div>
        <Link
          href="/guides/debt"
          className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-[var(--color-primary)] text-white text-sm font-semibold no-underline transition-colors hover:bg-[var(--color-primary)]/90"
        >
          Read Guide
        </Link>
      </div>

      {/* FAQ schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              {
                "@type": "Question",
                name: "Debt snowball vs. debt avalanche: which is better?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "The debt avalanche mathematically saves the most money by targeting high-interest debt first. The debt snowball provides faster psychological wins by eliminating the smallest balance first. Both work — choose based on your personality.",
                },
              },
              {
                "@type": "Question",
                name: "Does refinancing always save money?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Not always. Refinancing makes sense when the new rate is sufficiently lower to offset closing costs before the breakeven date. Use the refinance breakeven calculator to see if it's worth it for your situation.",
                },
              },
            ],
          }),
        }}
      />
    </main>
  );
}
