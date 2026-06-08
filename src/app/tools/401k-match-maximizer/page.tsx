import type { Metadata } from "next";
import Link from "next/link";
import { Match401kCalculator } from "@/components/calculators/Match401kCalculator";

export const metadata: Metadata = {
  title: "401k Match Maximizer — Don't Leave Free Money on the Table",
  description:
    "Calculate exactly how much employer 401k match you're earning — and what you're missing. See the 30-year value of your employer's contribution and get a clear target contribution percentage to capture the full match.",
};

const faqItems = [
  {
    question: "What is a 401k employer match?",
    answer:
      "An employer match is free money your company adds to your 401k when you contribute. The most common formula is '50% up to 6%' — meaning your employer adds 50 cents for every dollar you contribute, up to 6% of your salary. If you earn $75,000 and contribute 6%, your employer adds $2,250/yr. That's a 50% instant return on $2,250.",
  },
  {
    question: "Why is the 401k match the most important investment priority?",
    answer:
      "A 401k employer match is essentially a guaranteed return equal to your match percentage multiplied by your match rate. A 50% up to 6% match is a guaranteed 3% return on your salary — before the stock market even enters the picture. No investment reliably beats a 50-100% instant return. That's why you should always contribute enough to capture the full match before contributing anywhere else.",
  },
  {
    question: "How is the employer match calculated?",
    answer:
      "The formula works like this: your employer matches a percentage of your contributions, but only up to a cap. For '50% up to 6%': if you contribute 6% of your $75,000 salary ($4,500), your employer adds 50% of that, which is $2,250. If you contribute less than 6% (say, 3% = $2,250), your employer adds $1,125 — leaving $1,125 of free money unclaimed.",
  },
  {
    question: "What does '30-year value' mean?",
    answer:
      "The employer match dollars contributed this year don't just sit there — they grow with the market. At a 7% annual return (roughly the S&P 500 historical average), money roughly doubles every 10 years. So $2,250 contributed today is worth about $4,800 in 10 years, $10,200 in 20 years, and $21,700 in 30 years. The match in your early career is the most valuable money you'll ever receive.",
  },
];

const relatedTools = [
  {
    name: "FIRE Calculator",
    slug: "fire",
    description: "See when you can retire early based on your savings rate",
  },
  {
    name: "Compound Growth",
    slug: "compound-growth",
    description: "Visualize how money grows over time with compound interest",
  },
  {
    name: "Savings Rate",
    slug: "savings-rate",
    description: "Calculate your savings rate and track progress to financial independence",
  },
  {
    name: "Salary to Hourly",
    slug: "salary-hourly-converter",
    description: "Understand the true value of employer benefits",
  },
];

export default function Match401kCalculatorPage() {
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
          Investments &amp; Risk
        </span>
      </div>

      {/* Page header */}
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        401k Match Maximizer
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Your employer 401k match is the highest-guaranteed return you'll ever get. Find out exactly
        how much you're capturing, what's being left on the table, and what it's worth in 30 years.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <Match401kCalculator />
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