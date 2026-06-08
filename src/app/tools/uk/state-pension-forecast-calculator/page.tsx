import type { Metadata } from "next";
import { UkStatePensionForecastCalculator } from "@/components/calculators/UkStatePensionForecastCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK State Pension Forecast Calculator — GrindStack",
  description:
    "Estimate your future UK State Pension amount based on your current National Insurance record. See how many qualifying years you have and how much extra you could get.",
};

const faqItems = [
  {
    question: "How is my State Pension amount calculated?",
    answer:
      "The new State Pension is based on your National Insurance record. You need 35 qualifying years to get the full £230.25 per week (2026/27). Each year is roughly worth £6.58 per week. Years where you earned below the Lower Earnings Limit (roughly £6,396 per year) may not count as qualifying years.",
  },
  {
    question: "What counts as a qualifying National Insurance year?",
    answer:
      "A qualifying year is a tax year in which you paid or were credited with enough National Insurance contributions. This includes: employed earnings above the Lower Earnings Limit, self-employed profits above the Small Profits Threshold, receiving credits (e.g., Carer's Credit, Jobseeker's Allowance), or voluntary contributions.",
  },
  {
    question: "Can I top up my National Insurance record?",
    answer:
      "Yes. If you have gaps in your record from the past 6 tax years, you can make voluntary contributions to fill them. This is called 'filling holes' in your National Insurance record and can significantly increase your State Pension. Use HMRC's check-my-state-pension tool to see exactly what you need.",
  },
  {
    question: "Does the forecast include my State Pension age?",
    answer:
      "This calculator estimates your pension amount based on your current record. Your State Pension age depends on your date of birth — use our State Pension Age Calculator to find when you can claim. The full State Pension age is 66 for those born between 1954 and 1960, rising to 67 for those born between 1960 and 1977.",
  },
];

export default function StatePensionForecastCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK State Pension Forecast Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Estimate your State Pension amount based on your National Insurance record. See how many qualifying years you have, how much you could get, and what filling gaps could add.
      </p>
      <div className="mb-16"><UkStatePensionForecastCalculator /></div>
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Frequently Asked Questions</h2>
        <div className="flex flex-col gap-6">
          {faqItems.map((item, i) => (
            <div key={i} className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{item.question}</h3>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{item.answer}</p>
              {i < faqItems.length - 1 && <div className="border-t border-[var(--color-primary)]/10 mt-2" />}
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Calculators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: "State Pension Age Calculator", slug: "state-pension-age-calculator" },
            { name: "National Insurance Calculator", slug: "national-insurance-calculator" },
            { name: "Budget Calculator", slug: "budget-calculator" },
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
