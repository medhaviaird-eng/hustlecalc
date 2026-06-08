// src/app/tools/uk/bonus-calculator/page.tsx
import type { Metadata } from "next";
import { NI_BANDS, EMPLOYER_NI_BANDS } from "@/lib/uk-tax-data";
import { UkBonusCalculator } from "@/components/calculators/UkBonusCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Bonus Tax Calculator — GrindStack",
  description:
    "See exactly how much of your bonus lands in your pocket after income tax and National Insurance. Includes employer NI cost.",
};

export default function BonusCalculatorPage() {
  const faqItems = [
    {
      question: "Is a bonus taxed at the same rate as my salary?",
      answer: "Yes. In the UK, bonuses are treated as regular income and taxed at your marginal rate. If your bonus pushes you into a higher tax band, the portion above the threshold is taxed at the higher rate. There is no special lower rate for bonuses, contrary to a common misconception.",
    },
    {
      question: "Do I pay National Insurance on my bonus?",
      answer: `Yes. Bonuses count as earnings for National Insurance purposes. They attract NI at ${(NI_BANDS.rate * 100).toFixed(0)}% (employee) up to the upper earnings limit and ${(NI_BANDS.upperRate * 100).toFixed(0)}% (employee) above that, and ${(EMPLOYER_NI_BANDS.rate * 100).toFixed(1)}% employer NI on top. This is why the 'cost to employer' figure is often significantly higher than the 'net to employee' figure.`,
    },
    {
      question: "When is bonus tax applied — at payout or over the year?",
      answer: "The PAYE system applies the tax to your bonus at the point of payment via your payroll. HMRC operates a 'week 1/month 1' basis for bonuses, meaning the bonus is taxed based on your current employment without averaging across the full tax year. This can result in a higher marginal deduction if it's your only job.",
    },
    {
      question: "Does employer bonus count as a tax-deductible expense for the company?",
      answer: "Yes. For the employer, bonus payments are a deductible business expense, reducing the company's taxable profit. This is one reason companies often prefer to pay performance bonuses rather than salary increases — the company gets tax relief while the employee still pays income tax and NI.",
    },
  ];

  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Bonus Tax Calculator", description: "See exactly how much of your bonus lands in your pocket after income tax and National Insurance. Includes employer NI cost.", url: "/tools/uk/bonus-calculator", category: "UK Finance" }} />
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
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK Bonus Tax Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Bonuses are taxed at your marginal rate — see exactly what hits your bank account and what your employer actually pays.
      </p>
      <div className="mb-16">
        <UkBonusCalculator />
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
            { name: "Pay Rise Calculator", slug: "pay-rise-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Overtime Calculator", slug: "overtime-calculator" },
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