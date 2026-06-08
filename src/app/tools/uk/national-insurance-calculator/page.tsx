import type { Metadata } from "next";
import { UkNationalInsuranceCalculator } from "@/components/calculators/UkNationalInsuranceCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK National Insurance Calculator — GrindStack",
  description:
    "Calculate your UK National Insurance contributions. See exactly how much NI you pay and what's included in the 6% and 2% bands (2026-27).",
};

const faqItems = [
  {
    question: "What are the current UK National Insurance rates for employees?",
    answer: "For 2026-27, employees pay 0% on earnings below £12,570 (the Primary Threshold), 6% on earnings between £12,570 and £51,810, and 2% on earnings above £51,810. These are Class 1 NI contributions and are deducted automatically via PAYE.",
  },
  {
    question: "Does National Insurance affect my State Pension entitlement?",
    answer: "Yes. You need 35 qualifying years of NI contributions to receive the full new State Pension (£230.25 per week in 2026-27). A year with no NI contributions is a 'gap year' that can be filled by making voluntary contributions, though the rules and rates for filling gaps have changed over time.",
  },
  {
    question: "Are employer pension contributions treated as NI-free?",
    answer: "Employer pension contributions paid under net pay arrangements reduce your NIable earnings, lowering your NI bill. Under relief at source arrangements (such as workplace pensions), you get basic-rate tax relief on contributions but NI is still charged on the full salary before the contribution is applied.",
  },
  {
    question: "How do salary sacrifice schemes reduce National Insurance?",
    answer: "Salary sacrifice replaces a portion of your cash salary with a non-cash benefit (such as a company car or additional pension contributions). Because NI is calculated on cash earnings, sacrificing salary reduces your NI bill. HMRC sets a minimum salary below which NI cannot be sacrificed, protecting minimum wage protections.",
  },
];

export default function NICalculatorPage() {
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
      <CalculatorSchemaMarkup metadata={{ name: "UK National Insurance Calculator", description: "Calculate your UK National Insurance contributions. See exactly how much NI you pay and what's included in the 8% and 2% bands.", url: "/tools/uk/national-insurance-calculator", category: "UK Tax" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK National Insurance Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See exactly how much National Insurance you pay on your salary. 2026-27 rates: no NI below £12,570, 6% up to £51,810, then 2% above that.
      </p>
      <div className="mb-16">
        <UkNationalInsuranceCalculator />
      </div>
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Frequently Asked Questions</h2>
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
