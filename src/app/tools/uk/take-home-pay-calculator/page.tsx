import type { Metadata } from "next";
import { UkTakeHomePayCalculator } from "@/components/calculators/UkTakeHomePayCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Take-Home Pay Calculator — GrindStack",
  description:
    "Calculate your exact UK monthly take-home pay. Shows income tax, National Insurance, student loan repayments, and pension contributions in one place.",
};

const faqItems = [
  {
    question: "Why does my take-home pay not match what HMRC calculates?",
    answer:
      "This calculator uses 2026-27 tax bands and assumes a full tax year. If you started mid-year, have multiple jobs, or have a tax code with a suffix (BR, D0, NT, etc.), your deductions will differ. Use our Emergency Tax Calculator for mid-year jobs.",
  },
  {
    question: "What's the difference between Plan 1 and Plan 2 student loans?",
    answer:
      "Plan 1 applies to students who started university before 2012 in England or NI, plus all Scottish and EU students. The repayment threshold is £22,015/year. Plan 2 applies to most English students who started from 2012 onward, with a £25,000 threshold. Both are repaid at 9% above the threshold and written off after 30 years.",
  },
  {
    question: "Does pension contribution affect take-home pay?",
    answer:
      "If you're on relief-at-source (most workplace pensions), you pay tax and NI on your full salary but the pension provider claims basic rate relief and adds it to your pot. If you're salary-sacrificing, both you and your employer pay less NI.",
  },
  {
    question: "What country should I select?",
    answer:
      "England and Wales share the same tax bands. Scotland has its own bands (Starter 19%, Basic 20%, Intermediate 21%, Higher 42%). Northern Ireland uses the same rates as England and Wales.",
  },
];

export default function TakeHomePayPage() {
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

      <CalculatorSchemaMarkup metadata={{ name: "UK Take-Home Pay Calculator", description: "Calculate your exact UK monthly take-home pay. Shows income tax, National Insurance, student loan repayments, and pension contributions in one place.", url: "/tools/uk/take-home-pay-calculator", category: "UK Tax" }} />

      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>

      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK Take-Home Pay Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Enter your gross salary and see exactly what lands in your bank each month. Includes income tax, National Insurance, student loan repayments, and pension contributions - all using 2026-27 UK tax bands.
      </p>

      <div className="mb-16">
        <UkTakeHomePayCalculator />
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
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "National Insurance Calculator", slug: "national-insurance-calculator" },
            { name: "Student Loan Calculator", slug: "student-loan-calculator" },
            { name: "Pension Salary Sacrifice", slug: "pension-salary-sacrifice-calculator" },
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