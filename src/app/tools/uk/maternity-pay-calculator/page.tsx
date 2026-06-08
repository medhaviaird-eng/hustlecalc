import type { Metadata } from "next";
import { SMP_RATES } from "@/lib/uk-tax-data";
import { UkMaternityPayCalculator } from "@/components/calculators/UkMaternityPayCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Maternity Pay Calculator — GrindStack",
  description:
    `Calculate your UK Statutory Maternity Pay (SMP): 6 weeks at 90% earnings + 33 weeks at £${SMP_RATES.flatRate.toFixed(2)}/week (2026-27). Compare self-employed SSP and freelance Maternity Allowance.`,
};

const faqItems = [
  {
    question: "Am I eligible for Statutory Maternity Pay (SMP)?",
    answer:
      "To qualify for SMP you must: (1) earn at least £{SMP_RATES.earningsThreshold}/week, (2) have worked for the same employer for at least 26 weeks by the 15th week before the due date, (3) have been continuously employed up to the start of the 15th week before the due date, and (4) provide medical evidence (MAT B1 certificate).",
  },
  {
    question: "What's the SMP rate for 2026-27?",
    answer:
      `Weeks 1-6: 90% of your average weekly earnings (AWE). Weeks 7-39: £${SMP_RATES.flatRate.toFixed(2)}/week (standard rate, 90% of AWE if that exceeds £${SMP_RATES.flatRate.toFixed(2)}). Weeks 40-52: Unpaid. Total SMP = 39 weeks. Threshold: you must earn at least £${SMP_RATES.lowerEarningsLimit.toFixed(0)}/week.`,
  },
  {
    question: "Can my employer claim back SMP?",
    answer:
      "Most employers can reclaim 92% of SMP paid. Small employers (with Class 1A NI liability under £45,000/year) can reclaim 103%. This makes SMP relatively low-cost for small businesses. Large employers still pay the 92% portion as a NI cost.",
  },
  {
    question: "I'm self-employed — what maternity support can I get?",
    answer:
      `Self-employed workers are not eligible for SMP. You may qualify for Maternity Allowance (MA) if you've paid Class 2 NICs for at least 26 weeks in the 66 weeks before the due date. MA pays up to £${SMP_RATES.flatRate.toFixed(2)}/week for 39 weeks. You can also claim Statutory Sick Pay as a comparison if ill.`,
  },
  {
    question: "How does shared parental leave work with SMP?",
    answer:
      "If you qualify for SMP, you can transfer up to 50 of your remaining 39 weeks (and any remaining SMP) to your partner via Shared Parental Leave (ShPP). Both partners must be employees (not self-employed) and meet eligibility criteria. This lets families share the leave and pay flexibly.",
  },
  {
    question: "Is SMP taxable?",
    answer:
      "Yes. SMP is treated as earnings and subject to Income Tax and National Insurance, just like salary. It is not subject to employer NICs (for reclaim purposes), but employees pay their usual NI contributions. The net SMP you receive depends on your total annual income and tax code.",
  },
];

export default function MaternityPayCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Maternity Pay Calculator", description: "Calculate Statutory Maternity Pay (SMP): 6 weeks at 90% earnings + 33 weeks at the flat rate. Compare with self-employed SSP and freelance Maternity Allowance.", url: "/tools/uk/maternity-pay-calculator", category: "UK Finance" }} />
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
        UK Maternity Pay Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Calculate exactly how much Statutory Maternity Pay you'll receive: 6 weeks at 90% of your earnings, then 33 weeks at the flat rate of £${SMP_RATES.flatRate.toFixed(2)}/week (2026-27). See employer reclaim amounts and compare SMP to Maternity Allowance for the self-employed.
      </p>

      <div className="mb-16">
        <UkMaternityPayCalculator />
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
            { name: "UK Childcare Cost Calculator", slug: "childcare-cost-calculator" },
            { name: "UK Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "UK Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "Child Benefit Calculator", slug: "child-benefit-calculator" },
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
