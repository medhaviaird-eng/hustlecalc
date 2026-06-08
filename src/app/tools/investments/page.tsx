import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Investments & Risk — GrindStack",
  description:
    "Profile your investment risk, benchmark your net worth, compare Roth vs Traditional accounts, and maximize your 401k match.",
};

const tools = [
  { name: "Investment Risk Profiler", slug: "investment-risk-profiler" },
  { name: "Net Worth Benchmark", slug: "net-worth-benchmark" },
  { name: "Roth vs Traditional", slug: "roth-vs-traditional" },
  { name: "401k Match Maximizer", slug: "401k-match-maximizer" },
  { name: "Cost of Living", slug: "cost-of-living" },
];

export default function InvestmentsPage() {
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
        Investments &amp; Risk
      </h1>

      {/* Intro paragraph */}
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Good investing is boring — but that doesn&apos;t mean it should be confusing. These tools help
        you understand your risk tolerance, benchmark your progress, optimize your tax strategy,
        and make the most of your employer&apos;s retirement benefits.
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
              Investments &amp; Risk
            </span>
          </Link>
        ))}
      </div>

      {/* Related guide CTA */}
      <div className="bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-6 flex items-center justify-between gap-4">
        <div>
          <p className="font-sans font-semibold text-[var(--color-primary)] text-sm mb-1">
            Read the Investing Guide
          </p>
          <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
            A practical guide to building a diversified portfolio, understanding risk, and
            maximizing tax-advantaged accounts.
          </p>
        </div>
        <Link
          href="/guides/investing"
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
                name: "Roth vs Traditional: which should I prioritize?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Roth accounts are generally better if you expect to be in a higher tax bracket in retirement or want tax-free withdrawals. Traditional accounts are better if you're in a high tax bracket now and want to reduce your current taxable income.",
                },
              },
              {
                "@type": "Question",
                name: "What is a 401k match and why is it important?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "A 401k match is when your employer contributes money to your retirement account based on your contributions — typically a percentage of your salary. It's essentially free money, usually representing a 50-100% instant return on your contribution.",
                },
              },
            ],
          }),
        }}
      />
    </main>
  );
}
