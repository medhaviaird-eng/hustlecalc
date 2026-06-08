import type { Metadata } from "next";
import { UkSalaryHourlyCalculator } from "@/components/calculators/UkSalaryHourlyCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Salary to Hourly Calculator — GrindStack",
  description:
    "Convert your annual salary to an hourly rate and see what that means in monthly, weekly, and daily terms. Includes optional commute cost deduction for accurate real hourly rate.",
};

const faqItems = [
  {
    question: "How is the hourly rate calculated from an annual salary?",
    answer:
      "The basic calculation divides your gross annual salary by the number of working hours per year. The standard full-time working year is 37.5 hours × 52 weeks = 1,950 hours, though some calculations use 40 hours × 52 = 2,080 hours. Our calculator lets you set your actual hours.",
  },
  {
    question: "What is a 'real' hourly rate and why does it matter?",
    answer:
      "A real hourly rate includes hidden work costs like commuting expenses, professional wardrobe, and meals bought specifically for work. These reduce the actual value of your hourly pay. Research by the Bank of England's Gertjan Vlieghe suggests many workers significantly overestimate their true hourly rate once these costs are factored in.",
  },
  {
    question: "Does the calculator account for pension and student loan contributions?",
    answer:
      "The salary to hourly conversion shows your gross hourly rate before deductions. For a more complete picture of your net hourly rate after tax, pension contributions, and student loan repayments, use our Take-Home Pay Calculator instead.",
  },
  {
    question: "How do I account for regional differences in the UK?",
    answer:
      "The same gross salary has very different real purchasing power across the UK. A £40,000 salary in London buys considerably less than the same salary in Glasgow or Manchester. While our calculator works in gross amounts, you may want to factor in cost-of-living differences when comparing job offers in different cities.",
  },
];

export default function SalaryHourlyCalculatorPage() {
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Salary to Hourly Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Convert your annual salary to an hourly rate. Includes optional commute cost deduction to give you a true picture of what your working time actually costs you.
      </p>
      <div className="mb-16"><UkSalaryHourlyCalculator /></div>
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
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Real Hourly Rate Calculator", slug: "real-hourly-rate" },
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
