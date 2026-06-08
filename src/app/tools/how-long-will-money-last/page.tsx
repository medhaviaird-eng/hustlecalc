import type { Metadata } from "next";
import Link from "next/link";
import { HowLongWillMoneyLast } from "@/components/calculators/HowLongWillMoneyLast";
import { generateFAQSchema } from "@/lib/schemas";

export const metadata: Metadata = {
  title: "How Long Will My Money Last Calculator — Retirement Withdrawal Planner | GrindStack",
  description:
    "Model how long your retirement portfolio will last given your savings, withdrawal rate, investment returns, and inflation. Includes safe withdrawal analysis and year-by-year depletion table.",
  keywords: [
    "how long will my money last calculator",
    "retirement withdrawal calculator",
    "portfolio depletion calculator",
    "safe withdrawal rate",
    "4% rule retirement",
    "retirement planning calculator",
  ],
  openGraph: {
    title: "How Long Will My Money Last — Retirement Planner",
    description:
      "See exactly when your retirement savings run out — or confirm they'll last a lifetime. Model withdrawal rates, returns, and inflation side-by-side.",
    type: "website",
  },
};

const faqItems = [
  {
    question: "How does the calculator model inflation-adjusted withdrawals?",
    answer:
      "Each year, the withdrawal amount increases with inflation so your purchasing power stays constant in real terms. For example, at 3% inflation, a $40,000 first-year withdrawal becomes $41,200 in year 2, $42,436 in year 3, and so on. Your portfolio balance is grown by the real return rate (nominal return minus inflation) and reduced by each year's withdrawal.",
  },
  {
    question: "What is the real return rate and why does it matter?",
    answer:
      "The real return is your nominal investment return minus inflation. If your portfolio returns 7% and inflation is 3%, your real return is approximately 4%. This is the rate at which your purchasing power grows after accounting for rising prices. Using real return in the depletion calculation gives a more accurate picture of how long your money will truly last.",
  },
  {
    question: "What is the 4% safe withdrawal rule?",
    answer:
      "The 4% rule, popularized by the Trinity Study, suggests that withdrawing 4% of your portfolio in year one — then adjusting that amount for inflation each year — gives you a high probability of not outliving your money over a 30-year retirement. For a $500,000 portfolio, that's $20,000/year. This calculator shows the 4% baseline and lets you compare it against your actual planned withdrawal.",
  },
  {
    question: "What are the main limitations of this calculator?",
    answer:
      "This tool uses simplified, constant-rate assumptions and does not model taxes, Social Security benefits, pensions, healthcare costs, housing decisions, sequence-of-returns risk (bad returns early in retirement), or changing spending patterns. It should be used for illustrative planning only. For a comprehensive retirement plan, consult a certified financial planner (CFP) who can model your specific situation.",
  },
];

export default function HowLongWillMoneyLastPage() {
  const faqSchema = generateFAQSchema(faqItems);

  return (
    <main className="max-w-[960px] mx-auto px-6 py-12">
      {/* Breadcrumb */}
      <nav className="mb-4" aria-label="Breadcrumb">
        <ol className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
          <li>
            <Link href="/" className="hover:text-[var(--color-primary)]">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/tools/fire" className="hover:text-[var(--color-primary)]">
              FIRE &amp; Retirement
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-[var(--color-primary)] font-medium" aria-current="page">
            How Long Will My Money Last
          </li>
        </ol>
      </nav>

      {/* Category badge */}
      <div className="mb-4">
        <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] uppercase tracking-widest">
          FIRE &amp; Retirement
        </span>
      </div>

      {/* Page title */}
      <div className="mb-2">
        <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-2">
          How Long Will My Money Last
        </h1>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl">
          Model how many years your retirement portfolio will last given your savings, withdrawal
          rate, expected investment returns, and inflation. Includes a year-by-year depletion table,
          risk assessment, and the 4% safe withdrawal baseline.
        </p>
      </div>

      {/* Disclaimer note */}
      <div className="mt-3 mb-6 bg-warning/10 border border-warning/30 rounded-[8px] px-4 py-3 flex items-start gap-2">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0 mt-0.5 text-[var(--color-warning)]" aria-hidden="true">
          <path d="M8 1.5L14.5 12.5H1.5L8 1.5Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M8 6v3.5M8 11v.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        </svg>
        <p className="text-xs text-[var(--color-warning)] leading-relaxed">
          <strong>Planning estimate only — not financial advice.</strong> This calculator uses
          simplified assumptions (constant returns, fixed withdrawals) and does not account for
          taxes, Social Security, pensions, or healthcare costs. Consult a financial advisor for
          a comprehensive retirement plan.
        </p>
      </div>

      {/* Calculator */}
      <div className="mt-8">
        <HowLongWillMoneyLast />
      </div>

      {/* FAQ section */}
      <section className="mt-12" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">
          Frequently Asked Questions
        </h2>
        <div className="space-y-4">
          {faqItems.map((item) => (
            <details
              key={item.question}
              className="group bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5"
            >
              <summary className="flex items-start justify-between gap-4 cursor-pointer list-none font-semibold text-[var(--color-text-primary)] text-base">
                {item.question}
                <span
                  className="flex-shrink-0 mt-0.5 text-[var(--color-primary)] transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                  >
                    <path
                      d="M4 6l4 4 4-4"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </summary>
              <div className="mt-3 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </section>

      {/* Related tools */}
      <section className="mt-12" aria-labelledby="related-heading">
        <h2 id="related-heading" className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">
          Related Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/tools/life-expectancy"
            className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div className="flex items-start justify-between gap-3 mb-1.5">
              <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)]">
                Life Expectancy Calculator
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
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              Estimate your life expectancy based on health, BMI, and family history. Use the
              result as your life expectancy input here.
            </p>
          </Link>

          <Link
            href="/tools/fire-calculator"
            className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div className="flex items-start justify-between gap-3 mb-1.5">
              <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)]">
                FIRE Calculator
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
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              Find your FIRE number, years to financial independence, and a personalised
              portfolio recommendation.
            </p>
          </Link>
        </div>
      </section>

      {/* FAQ schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: faqSchema }}
      />
    </main>
  );
}
