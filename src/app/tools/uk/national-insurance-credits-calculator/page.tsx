import type { Metadata } from "next";
import { CLASS2_NI_RATES } from "@/lib/uk-tax-data";
import { UkNationalInsuranceCreditsCalculator } from "@/components/calculators/UkNationalInsuranceCreditsCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK National Insurance Credits Calculator — GrindStack",
  description:
    "Check your NI record for gaps and see how to fill them. Calculate the cost of voluntary NI contributions to protect your State Pension.",
};

const faqItems = [
  {
    question: "What are NI credits and why do I need them?",
    answer: "NI credits add qualifying years to your National Insurance record. They are awarded automatically if you are receiving certain benefits (like Child Benefit, Jobseeker's Allowance, or Carer's Allowance). Each qualifying year counts toward your State Pension - you need 35 years for the full new State Pension.",
  },
  {
    question: "How do I check my NI record for gaps?",
    answer: "You can view your full NI record and see exactly which years are missing at gov.uk/check-national-insurance-record. This will show you all your contributing years and highlight any gaps that might affect your State Pension.",
  },
  {
    question: "Can I fill gaps in my NI record?",
    answer: "Yes, you can make voluntary Class 3 NI contributions to fill gap years. This is particularly valuable if you are within a few years of State Pension age and can afford to fill the gaps. However, there are time limits - you can usually only fill gaps from the past 6 years.",
  },
  {
    question: "How much does it cost to fill NI gaps?",
    answer: `Class 3 voluntary NI contributions cost £${CLASS2_NI_RATES.weeklyRate} per week for 2026-27 (£${(CLASS2_NI_RATES.weeklyRate * 52).toFixed(2)} per year). You can pay weekly or annual rates. The exact amount depends on the tax year rates when the gaps occurred.`,
  },
  {
    question: "Is it worth filling NI gaps?",
    answer: "It depends on your circumstances. If you are close to State Pension age and only need a few more years to reach 35, filling gaps can be very worthwhile. Each additional qualifying year adds roughly £230.25/35 = £6.58 per week to your State Pension. Calculate whether the cost of filling gaps is recovered by the increased pension over your retirement.",
  },
];

export default function NICreditsCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK National Insurance Credits Calculator", description: "Check your NI record for gaps and see how to fill them. Calculate the cost of voluntary NI contributions to protect your State Pension.", url: "/tools/uk/national-insurance-credits-calculator", category: "UK Finance" }} />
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
        UK National Insurance Credits Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Check your NI record for gaps and see how to fill them. Calculate the cost of voluntary NI contributions to protect your State Pension entitlement.
      </p>
      <div className="mb-16">
        <UkNationalInsuranceCreditsCalculator />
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
            { name: "National Insurance Calculator", slug: "national-insurance-calculator" },
            { name: "State Pension Age Calculator", slug: "state-pension-age-calculator" },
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
