import type { Metadata } from "next";
import Link from "next/link";
import { FatFireCalculator } from "@/components/calculators/FatFireCalculator";

export const metadata: Metadata = {
  title: "Fat FIRE Calculator — Target a More Affluent Early Retirement",
  description:
    "Calculate your Fat FIRE number based on a higher desired lifestyle, track your current progress, and model the savings rate and timeline to reach a more affluent early retirement.",
};

const faqItems = [
  {
    question: "What is Fat FIRE?",
    answer:
      "Fat FIRE is a more ambitious take on financial independence that targets a higher annual spending level in retirement — typically $80,000–$150,000+/year. Rather than retiring on the bare minimum, Fat FIRE means retiring with the income to maintain a comfortable, affluent lifestyle. The name distinguishes it from 'lean FIRE' (~$40,000/year) and standard FIRE (~$60,000/year).",
  },
  {
    question: "How is the Fat FIRE number calculated?",
    answer:
      "Fat FIRE uses the same 4% rule as standard FIRE: multiply your desired annual spending in retirement by 25. So if you want $100,000/year in retirement, your Fat FIRE number is $2,500,000. The difference from standard FIRE is the lifestyle threshold — the 'fat' descriptor refers to a more generous spending budget, not a different withdrawal strategy.",
  },
  {
    question: "How is Fat FIRE different from regular FIRE?",
    answer:
      "Standard FIRE typically targets annual expenses of $40,000–$60,000, resulting in a FIRE number of $1,000,000–$1,500,000. Fat FIRE targets a more affluent lifestyle — often $80,000–$150,000+/year — which means a FIRE number of $2,000,000–$4,000,000+. The trade-off is a longer timeline to reach financial independence, requiring a higher savings rate or higher income.",
  },
  {
    question: "Is Fat FIRE realistic for most people?",
    answer:
      "Fat FIRE is most achievable for high-income earners or those willing to make significant lifestyle adjustments. A household earning $150,000/year with $50,000 in annual expenses saves $100,000/year and could reach $2,500,000 in about 14 years at 7% returns. For median earners, it requires more aggressive saving or accepting a longer timeline. The calculator shows you exactly what's needed based on your numbers.",
  },
];

const relatedTools = [
  {
    name: "FIRE Calculator",
    slug: "fire-calculator",
    description: "Find your standard FIRE number and path to financial independence",
  },
  {
    name: "Coast FIRE",
    slug: "coast-fire",
    description: "Calculate how much you need invested now to coast to FI",
  },
];

export default function FatFirePage() {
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
          FIRE &amp; Retirement
        </span>
      </div>

      {/* Page header */}
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        Fat FIRE Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Fat FIRE targets a more affluent retirement — one where your investments support a generous
        lifestyle rather than just the basics. Enter your desired annual spending, current savings,
        and income to calculate your Fat FIRE number and how long it will take to get there.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <FatFireCalculator />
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