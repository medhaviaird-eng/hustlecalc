import type { Metadata } from "next";
import { SalaryHourlyConverter } from "@/components/calculators/SalaryHourlyConverter";

export const metadata: Metadata = {
  title: "Salary ↔ Hourly Rate Converter — GrindStack",
  description:
    "Convert between annual salary and hourly rate instantly. See your weekly, biweekly, and monthly equivalents, plus FICA and estimated federal tax breakdowns.",
};

const faqItems = [
  {
    question: "How do I convert an annual salary to an hourly rate?",
    answer:
      "Divide your annual salary by the number of hours you work in a year. The standard calculation uses 40 hours/week × 52 weeks = 2,080 hours. So a $65,000 salary ÷ 2,080 hours = $31.25/hr. Our calculator does this automatically and accounts for your actual hours and weeks per year.",
  },
  {
    question: "What's included in the FICA tax breakdown?",
    answer:
      "FICA (Federal Insurance Contributions Act) includes Social Security (6.2%) and Medicare (1.45%) for a total of 7.65%. Social Security has a wage base limit ($168,600 in 2024), so income above that threshold only pays Medicare. Our calculator shows both components separately.",
  },
  {
    question: "Why does my net hourly rate differ from my gross hourly rate?",
    answer:
      "Your gross hourly rate is calculated before any deductions. Your actual take-home pay is reduced by federal income tax (at your marginal bracket rate) and FICA taxes. For a $65,000 salary, the effective combined rate is typically 22–28% depending on your bracket, which significantly reduces your net hourly rate.",
  },
  {
    question: "Should I use 2,080 or my actual hours when comparing rates?",
    answer:
      "For a standard full-time comparison, use 40h/week × 52 weeks = 2,080 hours/year. However, if you're comparing a job with overtime, a part-time role, or a freelance arrangement, use your actual expected hours. The calculator lets you adjust both hours per week and weeks per year for precise comparisons.",
  },
];

const relatedTools = [
  { name: "Real Hourly Rate", slug: "real-hourly-rate" },
  { name: "Side Hustle Profit", slug: "side-hustle-profit" },
  { name: "Gig Vehicle Cost", slug: "gig-vehicle-cost" },
  { name: "1099 Tax Calculator", slug: "1099-tax-calculator" },
];

export default function SalaryHourlyConverterPage() {
  return (
    <main className="max-w-[960px] mx-auto px-6 py-12">
      {/* Category badge */}
      <div className="mb-4">
        <span className="inline-block text-xs font-medium px-2.5 py-1 rounded-full bg-[var(--color-accent)]/30 text-[var(--color-primary)]">
          Income &amp; Freelance
        </span>
      </div>

      {/* Page title */}
      <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-3">
        Salary ↔ Hourly Rate Converter
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Bidirectional conversion between salary and hourly rate — plus a full breakdown of FICA
        taxes and estimated federal income tax so you know exactly what you take home.
      </p>

      {/* Calculator */}
      <div className="bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 shadow-card p-6 md:p-8 mb-12">
        <SalaryHourlyConverter />
      </div>

      {/* Related tools */}
      <section className="mb-12">
        <h2 className="font-serif text-xl text-[var(--color-text-primary)] mb-4">Related Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {relatedTools.map((tool) => (
            <a
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="group flex items-center justify-between gap-3 bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
            >
              <span className="font-sans font-semibold text-sm text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)]">
                {tool.name}
              </span>
              <svg
                className="flex-shrink-0 text-[var(--color-text-secondary)] group-hover:text-[var(--color-primary)] transition-colors"
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2 7h10M8 3l4 4-4 4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
          ))}
        </div>
      </section>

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
    </main>
  );
}
