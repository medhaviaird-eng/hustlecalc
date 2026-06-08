import type { Metadata } from "next";
import { UkSalaryHourlyCalculator } from "@/components/calculators/UkSalaryHourlyCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Salary Calculator — Real Hourly Rate — GrindStack",
  description:
    "Convert any UK annual salary into an hourly rate, monthly take-home, and weekly pay. Includes National Insurance and income tax deductions.",
};

const faqItems = [
  {
    question: "What's the average UK salary I should compare against?",
    answer:
      "The UK median annual salary is around £39,000 (2026). London salaries average £55,000 but the cost of living is significantly higher. Use our Salary Calculator to see your exact hourly rate and compare against the UK average for your experience level and region.",
  },
  {
    question: "Does my salary include pension contributions?",
    answer:
      "No — your gross annual salary is before pension, tax, NI, or any other deductions. If you're salary-sacrificing into a pension, the amount you sacrifice reduces your gross taxable pay, which could increase your net hourly rate by cutting your tax and NI bill.",
  },
  {
    question: "How does employer pension contribution affect my hourly rate?",
    answer:
      "If your employer matches pension contributions, the total compensation package is higher than it appears. A £35,000 salary with 5% employer match is actually worth £36,750. Factor in all benefits — healthcare, bonuses, equity — when comparing job offers.",
  },
  {
    question: "What hours should I use if I'm salaried but work overtime regularly?",
    answer:
      "If you regularly work unpaid overtime, your true hourly rate is much lower than the headline salary suggests. Set your actual hours in the calculator to see your real rate. For example, a £35,000 salary at 37.5 hrs/week is £17.68/hr — but at 50 hrs/week it's £13.26/hr before tax.",
  },
];

export default function SalaryCalculatorPage() {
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

      <CalculatorSchemaMarkup metadata={{ name: "UK Salary Calculator", description: "Convert any UK annual salary into an hourly rate, monthly take-home, and weekly pay. Includes National Insurance and income tax deductions.", url: "/tools/uk/salary-calculator", category: "UK Tax" }} />

      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK Salary Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See your exact hourly rate, monthly take-home, and weekly pay from any gross annual salary. Includes UK income tax and National Insurance deductions.
      </p>
      <div className="mb-16">
        <UkSalaryHourlyCalculator />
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
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Calculators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "National Insurance Calculator", slug: "national-insurance-calculator" },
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
