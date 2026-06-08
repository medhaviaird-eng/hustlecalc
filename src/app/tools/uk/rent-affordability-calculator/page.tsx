import type { Metadata } from "next";
import { UkRentAffordabilityCalculator } from "@/components/calculators/UkRentAffordabilityCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Rent Affordability Calculator — GrindStack",
  description: "See how much rent is safe at your salary level. Based on the 30-33% gross income rule with real UK take-home pay calculations.",
};

const faqItems = [
  {
    question: "What percentage of income should I spend on rent in the UK?",
    answer:
      "The standard affordability guideline is to spend no more than 30-33% of your gross annual income on rent. However, many lenders and letting agents use gross income for their affordability checks. For take-home pay specifically, most financial advisors recommend keeping rent below 40% of your net monthly income to leave enough for bills, debts, and living costs.",
  },
  {
    question: "Do UK letting agents and landlords use gross or net income for affordability checks?",
    answer:
      "Most letting agents and landlords check against gross annual income — typically requiring your annual rent to be no more than 30-40 times the monthly rent (i.e. rent should not exceed 2.5-3x your monthly gross income). Some Buy-to-Let mortgage lenders may also apply their own affordability tests, but these are not your concern as a tenant.",
  },
  {
    question: "Will renting affect my ability to get a mortgage in the future?",
    answer:
      "Renting itself does not prevent you from getting a mortgage, but it does not build equity either. Mortgage lenders will look at your credit history, income stability, and any existing debts. High rent payments that leave little savings can also reduce the deposit you can accumulate, which is a key factor in mortgage affordability.",
  },
  {
    question: "What other costs should I budget for alongside rent?",
    answer:
      "Beyond rent, budget for council tax (typically £100-£200/month depending on band and area), utility bills (gas, electricity, water — averaging £150-£200/month), broadband and TV, contents insurance, and moving costs. In London and other high-demand areas, you may also face agent fees, a refundable deposit (typically 5 weeks' rent), and holding fees.",
  },
];

export default function RentAffordabilityPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Rent Affordability Calculator", description: "See how much rent is safe at your salary level. Based on the 30-33% gross income rule with real UK take-home pay calculations.", url: "/tools/uk/rent-affordability-calculator", category: "UK Finance" }} />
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
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Rent Affordability Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See how much rent you can safely afford based on your salary. Uses UK net take-home pay so you see the real picture — not just gross income numbers.
      </p>
      <div className="mb-16"><UkRentAffordabilityCalculator /></div>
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
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Calculators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: "Mortgage Affordability Calculator", slug: "mortgage-affordability-calculator" },
            { name: "Budget Calculator", slug: "budget-calculator" },
            { name: "Cost of Living Calculator", slug: "cost-of-living-calculator" },
          ].map((tool) => (
            <a
              key={tool.slug}
              href={`/tools/uk/${tool.slug}`}
              className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
            >
              <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)] leading-snug mb-1">
                {tool.name}
              </h3>
              <p className="text-xs text-[var(--color-text-secondary)]">→ Explore</p>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}