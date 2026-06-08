import type { Metadata } from "next";
import { CHILD_BENEFIT_RATES } from "@/lib/uk-tax-data";
import { UkChildBenefitCalculator } from "@/components/calculators/UkChildBenefitCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Child Benefit Calculator — GrindStack",
  description:
    "Calculate your UK Child Benefit amount and see if the High Income Child Benefit Tax Charge applies. Find out how much of your benefit is taxed away based on household income.",
};

const faqItems = [
  {
    question: "What is the High Income Child Benefit Tax Charge?",
    answer:
      `If you or your partner earns over £${CHILD_BENEFIT_RATES.hctcThreshold.toLocaleString()} per year, you may have to pay back some or all of your Child Benefit through a tax charge. At £${CHILD_BENEFIT_RATES.hctcThreshold.toLocaleString()}-£${CHILD_BENEFIT_RATES.hctcCutoff.toLocaleString()}, the charge increases based on your income above the threshold. Above £${CHILD_BENEFIT_RATES.hctcCutoff.toLocaleString()}, you lose all Child Benefit. You don't need to repay if neither parent exceeds £${CHILD_BENEFIT_RATES.hctcThreshold.toLocaleString()}.`,
  },
  {
    question: "How much is UK Child Benefit?",
    answer:
      `Child Benefit for the first child is £${(CHILD_BENEFIT_RATES.firstChild / 52).toFixed(2)} per week (£${CHILD_BENEFIT_RATES.firstChild.toLocaleString()}/year). Each additional child is £${(CHILD_BENEFIT_RATES.additionalChild / 52).toFixed(2)} per week (£${CHILD_BENEFIT_RATES.additionalChild.toLocaleString()}/year). Rates are uprated each April. You receive it weekly or monthly depending on how you chose to set it up.`,
  },
  {
    question: "Do I need to claim Child Benefit even if I'm taxed on it?",
    answer:
      "Yes — you should still claim Child Benefit even if you're likely to pay the High Income Tax Charge. Claiming protects your State Pension through National Insurance credits, and ensures you receive National Insurance credits for the year. If your income drops later, you'll already be registered.",
  },
  {
    question: "How do the NI credits from Child Benefit work?",
    answer:
      "Receiving Child Benefit gives you National Insurance credits that count toward your State Pension. Even if you're repaying all of it through the tax charge, the NI credits are still valuable — particularly for parents who aren't working or are working part-time.",
  },
];

export default function ChildBenefitCalculatorPage() {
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Child Benefit Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Calculate your Child Benefit amount and see how the High Income Tax Charge reduces it. Enter your household income to see the net benefit you'll receive.
      </p>
      <div className="mb-16"><UkChildBenefitCalculator /></div>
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
            { name: "Tax Code Checker", slug: "tax-code-checker" },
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
