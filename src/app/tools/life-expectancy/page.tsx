import type { Metadata } from "next";
import Link from "next/link";
import { LifeExpectancyCalculator } from "@/components/calculators/LifeExpectancyCalculator";
import { generateFAQSchema } from "@/lib/schemas";

export const metadata: Metadata = {
  title: "Life Expectancy Calculator — Estimate How Long You'll Live | GrindStack",
  description:
    "Estimate your life expectancy based on family history, health, BMI, and exercise habits. Uses simplified actuarial factors for retirement and FIRE planning. Free tool.",
  keywords: [
    "life expectancy calculator",
    "how long will I live",
    "longevity calculator",
    "retirement planning",
    "FIRE life expectancy",
    "health factors retirement",
  ],
  openGraph: {
    title: "Life Expectancy Calculator — Plan Your Retirement",
    description:
      "Get a personalized estimate of your life expectancy based on health factors, family history, BMI, and lifestyle. Essential for FIRE and retirement planning.",
    type: "website",
  },
};

const faqItems = [
  {
    question: "How accurate is this life expectancy estimate?",
    answer:
      "This calculator uses population-level actuarial averages and simplified health adjustments. It provides a rough planning estimate only — not a medical prediction. Individual longevity depends on many factors this tool cannot capture, including genetics, specific medical conditions, healthcare access, and lifestyle quality. Treat the output as a starting point for retirement planning, not a definitive forecast.",
  },
  {
    question: "Why does biological sex affect the estimate?",
    answer:
      "On average, women outlive men by approximately 5 years in the United States according to CDC life tables. This is reflected in the base life expectancy values. Note that this refers to sex assigned at birth — longevity research is still developing regarding transgender and intersex individuals. The estimate may be less accurate for intersex individuals due to limited data.",
  },
  {
    question: "How does BMI affect longevity in this calculator?",
    answer:
      "BMI adjustments are based on epidemiological research linking BMI to mortality risk. The calculator applies a neutral adjustment for the healthy BMI range (18.5–24.9), a −2 year adjustment for overweight (25–29.9), −4 years for obese (30+), and −1 year for underweight (<18.5). These are population averages and may not apply to individuals with high muscle mass or other factors.",
  },
  {
    question: "Should I use this estimate for retirement and FIRE planning?",
    answer:
      "Many FIRE planners recommend planning to age 90 or 95 — essentially a conservative upper bound — rather than relying on a point estimate. Consider running scenarios at both your central estimate and a higher age to stress-test your retirement plan. This is especially important for early retirees who may need their portfolio to last 40+ years.",
  },
];

export default function LifeExpectancyPage() {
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
            Life Expectancy Calculator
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
          Life Expectancy Calculator
        </h1>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl">
          Estimate how long you might live based on your health, family history, BMI, and
          exercise habits. Essential input for FIRE and retirement planning — knowing your
          expected lifespan helps you size your portfolio correctly.
        </p>
      </div>

      {/* Disclaimer note */}
      <div className="mt-3 mb-6 bg-warning/10 border border-warning/30 rounded-[8px] px-4 py-3 flex items-start gap-2">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0 mt-0.5 text-[var(--color-warning)]" aria-hidden="true">
          <path d="M8 1.5L14.5 12.5H1.5L8 1.5Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M8 6v3.5M8 11v.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        </svg>
        <p className="text-xs text-[var(--color-warning)] leading-relaxed">
          <strong>Estimates only — not medical advice.</strong> This tool uses simplified
          actuarial factors and cannot predict individual longevity. Do not make health or
          financial decisions based solely on this output. Consult a qualified professional.
        </p>
      </div>

      {/* Calculator */}
      <div className="mt-8">
        <LifeExpectancyCalculator />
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
            href="/tools/how-long-will-money-last"
            className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div className="flex items-start justify-between gap-3 mb-1.5">
              <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)]">
                How Long Will My Money Last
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
              See how long your portfolio lasts in retirement based on withdrawal rate, returns,
              and inflation.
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
