import type { Metadata } from "next";
import { UK_INCOME_TAX_BANDS, STATE_PENSION, ISA_LIMITS } from "@/lib/uk-tax-data";
import { UkFireCalculator } from "@/components/calculators/UkFireCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK FIRE Calculator — GrindStack",
  description:
    "Plan your path to UK financial independence. Projects your FIRE number using UK state pension, ISA bridge strategies, and UK tax-efficient withdrawal sequencing.",
};

const faqItems = [
  {
    question: "What is the UK State Pension age and how much is it?",
    answer:
      `The State Pension age is 66 for those born between 1954 and 1960, rising to 67 for those born between 1960 and 1977, and 68 for those born after 1977. The full New State Pension is £${STATE_PENSION.fullNewStatePension} per week (£${(STATE_PENSION.fullNewStatePension * 52).toLocaleString()}/year) in 2026-27. You need ${STATE_PENSION.qualifyingYearsForFull} qualifying years of National Insurance contributions to receive the full amount.`,
  },
  {
    question: "When can I access my UK private pension?",
    answer:
      "The normal minimum pension age (NMPA) is currently 55, rising to 57 from April 2028. At retirement, you can take 25% of your pension pot as a tax-free lump sum. The remaining 75% is subject to income tax as a pension income.",
  },
  {
    question: "Why use ISAs in the FIRE bridge period?",
    answer:
      `ISAs are completely flexible - you can withdraw at any time without penalty and any gains are tax-free. Your pension, however, is locked until age 55/57. Using ISAs as a 'bridge' to cover expenses before pension access is a key UK FIRE strategy. The annual ISA allowance is £${ISA_LIMITS.stocksAndShares.toLocaleString()} (2026-27).`,
  },
  {
    question: "What is a realistic safe withdrawal rate for UK FIRE?",
    answer:
      "The classic 4% rule is a reasonable starting point, but UK investors should account for inflation (historically ~3% in the UK), sequence-of-returns risk, and the fact that most of your pension will be taxed as income. Many UK FIRE practitioners use 3.5-4% to be conservative. Your ISA and pension withdrawal sequence also matters for tax efficiency.",
  },
  {
    question: "How does the UK personal allowance affect FIRE planning?",
    answer:
      `The personal allowance of £${UK_INCOME_TAX_BANDS.personalAllowance.toLocaleString()} is lost if your income exceeds £100,000 (reduced by £1 for every £2 over £100,000). Pension contributions can reduce your taxable income and restore your personal allowance - a powerful tool for high earners. ISA withdrawals do not affect your personal allowance as they are tax-free.`,
  },
  {
    question: "What is the 25% tax-free pension lump sum?",
    answer:
      "When you access a defined contribution pension pot, the first 25% is tax-free. For a £500,000 pension pot, £125,000 is tax-free. The remaining £375,000 is taxable income. Strategic timing of when to take your pension (partially or fully) can help manage tax bands in retirement.",
  },
];

export default function FireCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK FIRE Calculator", description: "Plan your path to UK financial independence. Projects your FIRE number using UK state pension, ISA bridge strategies, and UK tax-efficient withdrawal sequencing.", url: "/tools/uk/fire-calculator", category: "UK Finance" }} />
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
        UK FIRE Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Plan your path to financial independence in the UK. Calculate your FIRE number, see your savings milestones, and understand how UK state pension and ISA bridge strategies fit into your plan.
      </p>

      <div className="mb-16">
        <UkFireCalculator />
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
            { name: "Pension Salary Sacrifice Calculator", slug: "pension-salary-sacrifice-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "ISA Calculator", slug: "isa-calculator" },
            { name: "State Pension Age Calculator", slug: "state-pension-calculator" },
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
