import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Special Tools — GrindStack",
  description:
    "Unique calculators including the Life Energy Calculator, Windfall Impact, FIRE Health Insurance, and the FIRE Readiness Quiz.",
};

const tools = [
  { name: "Life Energy Calculator", slug: "life-energy" },
  { name: "Windfall Impact", slug: "windfall-impact" },
  { name: "FIRE Health Insurance", slug: "fire-health-insurance" },
  { name: "FIRE Readiness Quiz", slug: "fire-readiness-quiz" },
];

export default function SpecialPage() {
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
        Special Tools
      </h1>

      {/* Intro paragraph */}
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Not every financial decision fits into a neat category. These tools tackle the trickier,
        more personal questions — like how much of your life a purchase costs, what to do with
        a lump sum, or whether you&apos;re truly ready to pull the FIRE trigger.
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
              Special Tools
            </span>
          </Link>
        ))}
      </div>

      {/* Back to all tools CTA */}
      <div className="bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-6 flex items-center justify-between gap-4">
        <div>
          <p className="font-sans font-semibold text-[var(--color-primary)] text-sm mb-1">
            Looking for something else?
          </p>
          <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
            Browse all 26 GrindStack calculators organized by category.
          </p>
        </div>
        <Link
          href="/tools"
          className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-[var(--color-primary)] text-white text-sm font-semibold no-underline transition-colors hover:bg-[var(--color-primary)]/90"
        >
          All Calculators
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
                name: "What is the Life Energy Calculator?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "The Life Energy Calculator converts any purchase or expense into the hours of your working life it costs — giving you a visceral, honest sense of whether it's worth it.",
                },
              },
              {
                "@type": "Question",
                name: "How do I know if I'm ready for FIRE?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "The FIRE Readiness Quiz evaluates your savings rate, financial cushion, healthcare plan, and mental preparedness to help you assess whether you're truly ready to pursue financial independence.",
                },
              },
            ],
          }),
        }}
      />
    </main>
  );
}
