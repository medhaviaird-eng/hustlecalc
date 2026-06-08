import type { Metadata } from "next";
import Link from "next/link";
import { FireCalculator } from "@/components/calculators/FireCalculator";
import { generateFAQSchema } from "@/lib/schemas";

export const metadata: Metadata = {
  title: "FIRE Calculator — Find Your Financial Independence Number | GrindStack",
  description:
    "Calculate your FIRE number, years to financial independence, and recommended portfolio using the 4% rule. Free FIRE calculator with 30-year portfolio projections.",
  keywords: [
    "FIRE calculator",
    "financial independence calculator",
    "FIRE number",
    "4% rule",
    "early retirement calculator",
    "coast FIRE",
  ],
  openGraph: {
    title: "FIRE Calculator — Find Your FI Number",
    description:
      "Calculate your path to financial independence in seconds. See your FIRE number, years to FI, and a personalised portfolio recommendation.",
    type: "website",
  },
};

const faqItems = [
  {
    question: "What is a FIRE number and how is it calculated?",
    answer:
      "Your FIRE number is the amount of savings you need to be financially independent. It's calculated as your annual expenses multiplied by 25 — based on the 4% safe withdrawal rate rule. Once your portfolio reaches this number, you can theoretically withdraw 4% per year indefinitely without running out of money.",
  },
  {
    question: "How many years does it take to reach FIRE?",
    answer:
      "Years to FIRE depends on your savings rate, current investments, and investment returns. Using a 7% annual return assumption, someone saving 30-40% of their income typically reaches FIRE in 15-20 years. The FIRE Calculator above simulates this year-by-year so you can see exactly when you'll cross your FIRE number.",
  },
  {
    question: "Does FIRE mean I have to stop working entirely?",
    answer:
      "Not at all. Many people pursue 'Barista FIRE' or 'Coast FIRE', where they have enough to cover basics but continue working in some capacity. Financial independence gives you options — you can reduce hours, pivot to meaningful work, start a business, or retire fully. FIRE is about having the freedom to choose.",
  },
  {
    question: "What is a good savings rate for FIRE?",
    answer:
      "A savings rate of 20-30% is a solid starting point for most people. A 50%+ savings rate dramatically accelerates your timeline. The FIRE Calculator assesses your savings rate and provides a signal — anything below 20% is worth examining for ways to increase it, whether through reducing expenses or increasing income.",
  },
];

export default function FireCalculatorPage() {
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
            FIRE Calculator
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
          FIRE Calculator
        </h1>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl">
          Find your financial independence number, model your path, and get a personalised
          portfolio recommendation based on your age, income, and savings rate.
        </p>
      </div>

      {/* Calculator */}
      <div className="mt-8">
        <FireCalculator />
      </div>

      {/* FAQ section */}
      <section className="mt-12" aria-labelledby="faq-heading">
        <h2
          id="faq-heading"
          className="font-serif text-2xl text-[var(--color-text-primary)] mb-6"
        >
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
                  className="flex-shrink-0 mt-0.5 text-[var(--color-primary)]"
                  aria-hidden="true"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="transition-transform duration-200 group-open:rotate-180"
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
              <p className="mt-3 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* FAQ schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: generateFAQSchema(faqItems),
        }}
      />

      {/* Related tools */}
      <section className="mt-12" aria-labelledby="related-heading">
        <h2
          id="related-heading"
          className="font-serif text-2xl text-[var(--color-text-primary)] mb-6"
        >
          Related Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              name: "Coast FIRE Calculator",
              href: "/tools/coast-fire",
              desc: "See how much you need to invest now to coast to a normal retirement.",
            },
            {
              name: "Real Hourly Rate",
              href: "/tools/real-hourly-rate",
              desc: "Calculate what you actually earn per hour — including taxes and hidden costs.",
            },
            {
              name: "Investment Risk Profiler",
              href: "/tools/investment-risk-profiler",
              desc: "Discover your investor personality and get a tailored portfolio model.",
            },
          ].map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
            >
              <h3 className="font-semibold text-base text-[var(--color-text-primary)] mb-1">
                {tool.name}
              </h3>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{tool.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}