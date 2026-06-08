import type { Metadata } from "next";
import Link from "next/link";
import { RealHourlyRateCalculator } from "@/components/calculators/RealHourlyRateCalculator";

export const metadata: Metadata = {
  title: "Real Hourly Rate Calculator — See What You Actually Earn",
  description:
    "Most people inflate their true hourly earnings by ignoring taxes, commute time, and work costs. This calculator reveals your real hourly rate — the number that actually matters.",
};

const faqItems = [
  {
    question: "What is a real hourly rate?",
    answer:
      "A real hourly rate accounts for all the time and money you spend to earn income — including taxes, commute time, commute costs, and other work-related expenses. It's the number that actually reflects what you're taking home per working hour, including time you spend getting to and from work.",
  },
  {
    question: "Why is commute time included in the calculation?",
    answer:
      "Commute time is unpaid time you're spending specifically to enable your work. If you work 40 hours a week and spend 5 hours commuting, you're actually working 45 hours — but only getting paid for 40. That commute time has real value that should be factored into what you're actually earning per hour of your life spent on work.",
  },
  {
    question: "What tax rate should I use?",
    answer:
      "Use your marginal combined federal and state tax rate — the rate applied to your last dollar of income. For most US workers, this ranges from about 20% to 40% depending on income level and state. You can find this on your most recent tax return or use a salary calculator that estimates it based on your income.",
  },
  {
    question: "Why does my real hourly rate look so low?",
    answer:
      "That's the point. Most people are surprised by how much their stated hourly rate drops when you account for taxes, commute, and work costs. This isn't a reason to be discouraged — it's information. Knowing your real rate helps you make smarter decisions about job changes, negotiations, side hustles, and whether certain expenses are actually worth it.",
  },
];

const relatedTools = [
  {
    name: "Salary → Hourly",
    slug: "salary-hourly-converter",
    description: "Convert any salary to an hourly rate",
  },
  {
    name: "Side Hustle Profit",
    slug: "side-hustle-profit",
    description: "Figure out what your side gig really pays",
  },
  {
    name: "Pay Raise Impact",
    slug: "pay-raise-impact",
    description: "See exactly how a raise changes your take-home",
  },
  {
    name: "1099 Tax Calculator",
    slug: "freelance-tax-calculator",
    description: "Estimate self-employment taxes on freelance income",
  },
];

export default function RealHourlyRatePage() {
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
          Income &amp; Freelance
        </span>
      </div>

      {/* Page header */}
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        Real Hourly Rate Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Most people overstate their hourly earnings by ignoring taxes, commute time, and work
        costs. Enter your numbers below to see what you actually earn — you might be surprised.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <RealHourlyRateCalculator />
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