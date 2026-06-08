import type { Metadata } from "next";
import { MARRIAGE_ALLOWANCE, UK_INCOME_TAX_BANDS, CHILD_BENEFIT_RATES } from "@/lib/uk-tax-data";
import { UkMarriageAllowanceCalculator } from "@/components/calculators/UkMarriageAllowanceCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Marriage Allowance Calculator — GrindStack",
  description: `Check if you qualify for Marriage Allowance - transferring £${MARRIAGE_ALLOWANCE.transferAmount.toLocaleString()} of your PA to your spouse. Shows whether you're eligible and the annual tax saving.`,
};

const faqItems = [
  {
    question: "Who can claim Marriage Allowance in the UK?",
    answer: `You can claim if you are married or in a civil partnership, one partner is a basic-rate taxpayer (20%) and the other is a non-taxpayer or starting-rate taxpayer. The non- or lower earner must have income below the Personal Allowance threshold (£${UK_INCOME_TAX_BANDS.personalAllowance.toLocaleString()} in 2026-27), and the higher earner must not be a higher or additional-rate taxpayer.`,
  },
  {
    question: "How much tax does Marriage Allowance save?",
    answer: `Transferring £${MARRIAGE_ALLOWANCE.transferAmount.toLocaleString()} of Personal Allowance saves the higher earner £${MARRIAGE_ALLOWANCE.maxTaxSaving.toLocaleString()} per year at the basic rate. That's £${(MARRIAGE_ALLOWANCE.maxTaxSaving / 12).toFixed(0)} per month. You cannot back-claim for years before 2015-16, but you can back-claim for the four previous tax years when you first apply, potentially receiving up to £${(MARRIAGE_ALLOWANCE.maxTaxSaving * 4).toLocaleString()} in a lump sum.`,
  },
  {
    question: "Does Marriage Allowance affect Child Benefit?",
    answer: `Marriage Allowance does not directly reduce Child Benefit. However, if your income is near the Child Benefit tax charge threshold (£${CHILD_BENEFIT_RATES.hctcThreshold.toLocaleString()} for 2026-27), moving income between spouses could change which partner is the highest earner and affect the size of any Child Benefit charge.`,
  },
  {
    question: "What happens if my spouse is a higher-rate taxpayer?",
    answer: "You are not eligible for Marriage Allowance if the higher earner pays 40% or 45% income tax. However, you may still benefit from the Marriage Allowance if you transfer the allowance to them and their total income falls within the basic-rate band after the transfer. The calculator shows your exact eligibility based on your combined income.",
  },
];

export default function MarriageAllowancePage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Marriage Allowance Calculator", description: `Check if you qualify for Marriage Allowance - transferring £${MARRIAGE_ALLOWANCE.transferAmount.toLocaleString()} of your Personal Allowance to your spouse. Shows eligibility and annual tax saving.`, url: "/tools/uk/marriage-allowance-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Marriage Allowance Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        {`Check if your household qualifies for Marriage Allowance. Lower earner transfers £${MARRIAGE_ALLOWANCE.transferAmount.toLocaleString()} of PA to higher earner - saves £${MARRIAGE_ALLOWANCE.maxTaxSaving.toLocaleString()}/year.`}
      </p>
      <div className="mb-16"><UkMarriageAllowanceCalculator /></div>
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
            { name: "Child Benefit Tax Calculator", slug: "child-benefit-tax-calculator" },
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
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
