import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Income & Freelance — GrindStack",
  description:
    "Understand your real income with hourly rate calculators, side hustle analysis, 1099 tax tools, and more.",
};

const tools = [
  { name: "Real Hourly Rate", slug: "real-hourly-rate" },
  { name: "Side Hustle Profit", slug: "side-hustle-profit" },
  { name: "Gig Vehicle Cost", slug: "gig-vehicle-cost" },
  { name: "Salary → Hourly", slug: "salary-hourly-converter" },
  { name: "Pay Raise Impact", slug: "pay-raise-impact" },
  { name: "1099 Tax Calculator", slug: "freelance-tax-calculator" },
];

export default function IncomePage() {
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
        Income &amp; Freelance
      </h1>

      {/* Intro paragraph */}
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Most people overstate their income by ignoring taxes, benefits, commute time, and the true
        cost of self-employment. These tools reveal your real numbers — the ones that actually
        drive your financial decisions and show you exactly where you stand.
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
              Income &amp; Freelance
            </span>
          </Link>
        ))}
      </div>

      {/* Related guide CTA */}
      <div className="bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-6 flex items-center justify-between gap-4">
        <div>
          <p className="font-sans font-semibold text-[var(--color-primary)] text-sm mb-1">
            Read the Income Guide
          </p>
          <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
            Understand your true earning power and how to negotiate, optimize, and grow your
            income strategically.
          </p>
        </div>
        <Link
          href="/guides/income"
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
                name: "What is a real hourly rate?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "A real hourly rate accounts for all the time and costs associated with earning income — including unpaid overtime, commute time, benefits, and taxes — giving you a true picture of what you're earning per working hour.",
                },
              },
              {
                "@type": "Question",
                name: "Should freelancers track their side hustle profit separately?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Yes. Separating side hustle revenue and expenses lets you understand whether it's actually worth your time and energy, separate from your primary income.",
                },
              },
            ],
          }),
        }}
      />
    </main>
  );
}
