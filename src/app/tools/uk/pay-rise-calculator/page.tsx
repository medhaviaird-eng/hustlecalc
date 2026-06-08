import type { Metadata } from "next";
import { NI_BANDS } from "@/lib/uk-tax-data";
import { UkPayRiseCalculator } from "@/components/calculators/UkPayRiseCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Pay Rise Calculator — GrindStack",
  description:
    "See exactly how much a pay rise adds to your monthly take-home after income tax and NI. Includes threshold-crossing warnings (higher rate, PA taper).",
};

const faqItems = [
  {
    question: "How is a pay rise taxed in the UK?",
    answer:
      `A pay rise is taxed through PAYE (Pay As You Earn) at your marginal rate. Basic-rate earners pay 20% income tax and ${(NI_BANDS.rate * 100).toFixed(0)}% employee NICs on the extra income. If your raise pushes you into the 40% or 45% higher rate band, only the portion above the threshold is taxed at the higher rate.`,
  },
  {
    question: "Will a pay rise automatically push me into a higher tax bracket?",
    answer:
      "Not necessarily. The 40% higher-rate threshold is £125,570 for 2026-27, and the 45% additional-rate threshold is also £125,570. Only income above these thresholds is taxed at the higher rates. A small raise may not cross these thresholds at all.",
  },
  {
    question: "What is the Personal Allowance taper, and how does it affect my pay rise?",
    answer:
      "If your adjusted net income exceeds £100,000, your Personal Allowance shrinks by £1 for every £2 earned above the threshold. This effectively creates a 60% marginal tax rate between £100,000 and £125,140. A pay rise in this range can result in significantly less net gain than expected.",
  },
  {
    question: "Do I need to update my tax code after a pay rise?",
    answer:
      "Your employer updates your tax code automatically once HMRC notifies them of a change. If your pay rise significantly changes your tax situation — for example, moving you to a higher rate — HMRC may issue a new tax code mid-year. You do not need to contact HMRC yourself unless something appears incorrect.",
  },
];

export default function PayRisePage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Pay Rise Calculator", description: "See exactly how much a pay rise adds to your monthly take-home after income tax and NI. Includes threshold-crossing warnings.", url: "/tools/uk/pay-rise-calculator", category: "UK Finance" }} />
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
        UK Pay Rise Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Negotiated a raise? See exactly how much lands in your bank each month — not just the headline number. Includes warnings when your raise crosses tax band thresholds.
      </p>
      <div className="mb-16">
        <UkPayRiseCalculator />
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
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Salary Calculator", slug: "salary-calculator" },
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