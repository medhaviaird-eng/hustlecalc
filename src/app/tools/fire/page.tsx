import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "FIRE & Retirement — GrindStack",
  description:
    "Calculate your path to financial independence with FIRE, Coast FIRE, Barista FIRE, Fat FIRE, life expectancy, and more.",
};

const tools = [
  { name: "FIRE Calculator", slug: "fire-calculator" },
  { name: "Coast FIRE", slug: "coast-fire" },
  { name: "Barista FIRE", slug: "barista-fire" },
  { name: "Fat FIRE", slug: "fat-fire" },
  { name: "Life Expectancy", slug: "life-expectancy" },
  { name: "How Long Will Money Last", slug: "how-long-will-money-last" },
];

export default function FIREPage() {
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
        FIRE &amp; Retirement
      </h1>

      {/* Intro paragraph */}
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Financial Independence, Retire Early (FIRE) is about accumulating enough wealth that
        investment returns cover your living expenses permanently. Whether you want to quit your
        job at 40 or coast to a comfortable retirement, these tools help you find your number
        and model your path.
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
              FIRE &amp; Retirement
            </span>
          </Link>
        ))}
      </div>

      {/* Related guide CTA */}
      <div className="bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-6 flex items-center justify-between gap-4">
        <div>
          <p className="font-sans font-semibold text-[var(--color-primary)] text-sm mb-1">
            Read the FIRE Guide
          </p>
          <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
            Everything you need to know about FIRE — the 4% rule, withdrawal strategies,
            and how to build a plan that lasts.
          </p>
        </div>
        <Link
          href="/guides/fire"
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
                name: "What is the FIRE movement?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "FIRE stands for Financial Independence, Retire Early. It's a movement centered around aggressively saving and investing to achieve financial independence as soon as possible, then optionally continuing to work by choice rather than necessity.",
                },
              },
              {
                "@type": "Question",
                name: "What is the 4% rule?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "The 4% rule suggests you can safely withdraw 4% of your portfolio annually in retirement without running out of money over a 30-year period. This means your FIRE number is 25x your annual expenses.",
                },
              },
            ],
          }),
        }}
      />
    </main>
  );
}
