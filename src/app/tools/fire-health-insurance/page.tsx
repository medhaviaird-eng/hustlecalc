import type { Metadata } from "next";
import Link from "next/link";
import { FireHealthInsuranceCalculator } from "@/components/calculators/FireHealthInsuranceCalculator";

export const metadata: Metadata = {
  title: "FIRE Health Insurance Cost Calculator — ACA Subsidies & FIRE-Adjusted FI Number",
  description:
    "Estimate your annual health insurance cost in early retirement, including potential ACA subsidies. See how health insurance adjusts your FIRE number target and why it's the #1 overlooked expense in early retirement planning.",
};

const faqItems = [
  {
    question: "Why is health insurance often the biggest hidden FIRE expense?",
    answer:
      "In traditional retirement at 65, Medicare provides subsidized health coverage. But if you retire early — say at 40 — you need to cover health insurance yourself. A family Silver plan can cost $800–1,500/month ($10,000–$18,000/year) without subsidies. Most FIRE calculators ignore this, leading to a FI number that's $250,000–$500,000 too low. This calculator shows the true cost and adjusts your target accordingly.",
  },
  {
    question: "How do ACA subsidies work in early retirement?",
    answer:
      "ACA subsidies are available if your household income is 100–400% of the Federal Poverty Level and you don't have affordable employer coverage. In 2024, a family of 2 needs income under ~$80,800 to qualify for subsidies on Healthcare.gov. After that, subsidies phase out gradually. Freelancers and early retirees with lower income often qualify for significant subsidies that can reduce costs to $100–300/month.",
  },
  {
    question: "Should I factor health insurance into my FIRE number?",
    answer:
      "Yes — absolutely. The common FIRE calculation of expenses × 25 assumes your expenses are fully covered by investment withdrawals. But health insurance is a major expense that typically ends at 65 when Medicare kicks in. Add your estimated annual health cost × 25 to your base FI number to get a realistic target. This calculator shows both your base FI number and your health-adjusted FI number.",
  },
  {
    question: "Is this calculator giving me actual insurance quotes?",
    answer:
      "No — this calculator provides estimates based on average ACA marketplace premiums by age, family size, coverage tier, and state. Actual quotes vary significantly based on your specific plan, tobacco status, and income verification. Use this for FIRE planning estimates, then get real quotes from Healthcare.gov or a licensed broker before making any retirement decisions.",
  },
];

const relatedTools = [
  {
    name: "FIRE Calculator",
    slug: "fire-calculator",
    description: "Calculate your base FIRE number using the 4% rule",
  },
  {
    name: "Emergency Fund Guide",
    slug: "emergency-fund-guide",
    description: "How much cash buffer do you need before reaching FIRE?",
  },
  {
    name: "401k Match Maximizer",
    slug: "401k-match-maximizer",
    description: "Don't leave free money on the table before you FIRE",
  },
  {
    name: "How Long Will Money Last",
    slug: "how-long-will-money-last",
    description: "Stress-test your portfolio against your life expectancy",
  },
];

export default function FireHealthInsuranceCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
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

      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          FIRE &amp; Retirement
        </span>
      </div>

      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        FIRE Health Insurance Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-4">
        Health insurance is the #1 overlooked expense in early retirement planning. Most FIRE
        calculators assume your expenses stay constant through retirement — but Medicare doesn't
        kick in until 65. This calculator shows what health insurance actually costs and how much
        higher your FI target needs to be to cover it.
      </p>

      {/* Disclaimer */}
      <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/30 rounded-card p-4 mb-10 max-w-2xl">
        <p className="text-[var(--color-warning)] text-sm leading-relaxed">
          <strong>Disclaimer:</strong> Estimates only. Actual ACA premiums and subsidies vary by
          plan, income verification, state, and individual circumstances. Get real quotes from
          Healthcare.gov or a licensed insurance broker before making retirement decisions.
        </p>
      </div>

      <div className="mb-16">
        <FireHealthInsuranceCalculator />
      </div>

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
