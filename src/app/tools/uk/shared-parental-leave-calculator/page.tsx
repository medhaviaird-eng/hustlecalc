import type { Metadata } from "next";
import { SMP_RATES } from "@/lib/uk-tax-data";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";
import { UkSharedParentalLeaveCalculator } from "@/components/calculators/UkSharedParentalLeaveCalculator";

export const metadata: Metadata = {
  title: "UK Shared Parental Leave Calculator — GrindStack",
  description:
    "Model your family's total UK parental leave income: combine Statutory Maternity Pay (SMP), Statutory Paternity Pay (ShPP), and Shared Parental Leave (SPL). Compare scenarios to maximise family income.",
};

const faqItems = [
  {
    question: "What is Shared Parental Leave (SPL)?",
    answer:
      "Shared Parental Leave allows working parents to share up to 50 weeks of leave and 37 weeks of pay (SPL pay) after the birth of a child. The mother must first qualify for Statutory Maternity Pay (SMP) or Maternity Allowance (MA). She can then convert unused weeks of her paid SMP (weeks 7-39 only) into SPL that the father or partner can use. Both parents must be employees (not self-employed) to use SPL.",
  },
  {
    question: "What is Statutory Paternity Pay (ShPP)?",
    answer:
      `ShPP is paid to the father, spouse, civil partner, or partner of the mother for 2 weeks after the birth (or adoption). It pays £${SMP_RATES.flatRate.toFixed(2)}/week (2026-27) or 90% of average weekly earnings if that is lower. The father must be employed continuously for 26 weeks by the 15th week before the due date and earn at least £${SMP_RATES.lowerEarningsLimit.toFixed(0)}/week. ShPP cannot be transferred - it is the father's own entitlement.`,
  },
  {
    question: "Can both parents claim pay at the same time?",
    answer:
      "Yes. During weeks 1-6 of SMP (when the mother receives 90% pay), the father can simultaneously be on ShPP or SPL - both can be claimed at the same time. During weeks 7-39, if the mother converts some SMP into SPL, the father can take SPL at the same time as the mother's remaining SMP. Both parents can only be on paid leave simultaneously for up to 6 weeks (where one is at 90% SMP rate).",
  },
  {
    question: "How much can the father take as SPL?",
    answer:
      `The mother can share up to 50 weeks of her remaining leave as SPL. Of those 50 weeks, up to 37 weeks attract SPL pay (at the standard rate of £${SMP_RATES.flatRate.toFixed(2)}/week or 90% of the father's AWE if lower). The father can also take ShPP (2 weeks) in addition to his SPL weeks. The mother must keep a minimum of 6 weeks of SMP — she cannot share weeks 1-6 which are at the 90% rate.`,
  },
  {
    question: "What if one parent is self-employed?",
    answer:
      "Self-employed parents are not eligible for SMP, ShPP, or SPL. Only employees who meet the earnings threshold (£{SMP_RATES.earningsThreshold}/week for 8 consecutive weeks) qualify. However, a self-employed mother may qualify for Maternity Allowance (MA) if she has paid Class 2 NICs for at least 26 weeks in the 66-week period before the due date. The employed parent can still claim ShPP and SPL independently.",
  },
  {
    question: "Is SPL pay taxable?",
    answer:
      "Yes. Like SMP and ShPP, SPL pay is treated as earnings and subject to Income Tax and National Insurance. However, statutory parental pay is usually within your Personal Allowance, so most parents owe little to no additional tax on it. The net amount you receive depends on your overall annual income and tax code.",
  },
  {
    question: "Can SPL be taken in blocks rather than one continuous period?",
    answer:
      "Yes. SPL can be taken in separate blocks (up to 3 blocks) with periods of work in between, as long as you give your employer 8 weeks' notice. ShPP must be taken in one continuous block. Fathers can take ShPP and SPL in separate periods, giving families significant flexibility to stagger leave across the first year.",
  },
];

export default function SharedParentalLeaveCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Shared Parental Leave Calculator", description: "Calculate Statutory Shared Parental Pay and plan shared parental leave arrangements with your partner.", url: "/tools/uk/shared-parental-leave-calculator", category: "UK Finance" }} />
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
        UK Shared Parental Leave Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Model your family&apos;s total income during parental leave. Combine Statutory Maternity Pay (SMP), Statutory Paternity Pay (ShPP), and Shared Parental Leave (SPL) to see exactly what your household can receive - and compare SPL scenarios against SMP-only.
      </p>

      <div className="mb-16">
        <UkSharedParentalLeaveCalculator />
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
            { name: "UK Maternity Pay Calculator", slug: "maternity-pay-calculator" },
            { name: "UK Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "UK Child Benefit Calculator", slug: "child-benefit-calculator" },
            { name: "UK Childcare Cost Calculator", slug: "childcare-cost-calculator" },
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
