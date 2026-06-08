import type { Metadata } from "next";
import { UkCarFinanceCalculator } from "@/components/calculators/UkCarFinanceCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Car Finance Calculator — GrindStack",
  description: "Compare HP, PCP, and leasing for any car. See the true total cost, monthly payments, and what happens at the end of the term.",
};

export default function CarFinancePage() {
  const faqItems = [
    {
      question: "What is the difference between Hire Purchase (HP) and PCP?",
      answer:
        "HP means you own the car outright at the end of the term once all payments are made. PCP keeps ownership with the lender — you pay monthly instalments plus a balloon payment if you want to keep the car, or you can return or exchange it.",
    },
    {
      question: "Can I settle my car finance agreement early?",
      answer:
        "Yes. Under the Consumer Credit Act, you have the right to settle HP and PCP agreements early. A statutory rebate of charges is calculated based on how much is outstanding, though early settlement fees (typically around 28 days' interest) may apply.",
    },
    {
      question: "Is the interest on car finance tax deductible?",
      answer:
        "Generally no for personal use — car finance interest is not tax deductible for individuals. However, if the car is used for business purposes (as a company car), portions of the finance costs may qualify as allowable deductions against your business income.",
    },
    {
      question: "What happens if I exceed the annual mileage limit on a PCP?",
      answer:
        "Most PCP agreements include a mileage allowance (typically 10,000–30,000 miles per year). Exceeding this incurs an excess mileage charge, usually between 6p and 15p per mile. These charges are applied when you return the car at the end of the term.",
    },
  ];

  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Car Finance Calculator", description: "Compare HP, PCP, and leasing for any car. See the true total cost, monthly payments, and end-of-term outcomes.", url: "/tools/uk/car-finance-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Car Finance Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Compare Hire Purchase, PCP, and leasing side-by-side. See exactly what each option costs over the full term and what happens when it's done.
      </p>
      <div className="mb-16"><UkCarFinanceCalculator /></div>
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
            { name: "Salary Calculator", slug: "salary-calculator" },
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