import type { Metadata } from "next";
import { UkNationalInsuranceGapCalculator } from "@/components/calculators/UkNationalInsuranceGapCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK National Insurance Gap Calculator — GrindStack",
  description: "Fill gaps in your UK National Insurance record to boost your State Pension. Calculate the cost of voluntary Class 2/3 contributions, tax relief, and your break-even period.",
};

const faqItems = [
  {
    question: "How do you qualify for the full UK State Pension?",
    answer:
      "You need 35 qualifying years of National Insurance contributions (or credits) to receive the full State Pension of £230.25/week in 2026/27. Each year you work and pay Class 1 NICs (if employed) or Class 2/3 NICs (if self-employed or making voluntary contributions) adds to your record. You can have up to 35 years — any more don't increase your pension further.",
  },
  {
    question: "What are National Insurance gaps and how do they happen?",
    answer:
      "NI gaps occur when you don't make enough qualifying contributions in a tax year. Common causes include: being low-paid (below £6,725/year in employment), taking a career break, being self-employed but not making Class 2 contributions, living or working abroad, or caring for children/claiming certain benefits that award NI credits.",
  },
  {
    question: "How much does it cost to fill an NI gap?",
    answer:
      "Class 3 voluntary NICs cost £15.85 per week (£824.20 per year) for 2026-27. Class 2 NICs are cheaper at around £3.45 per week (£179.40/year) but only available if you have self-employment profits of at least £8,580/year. You get tax relief on voluntary contributions at your marginal rate — so a basic-rate taxpayer effectively pays £659/year for Class 3.",
  },
  {
    question: "Is it worth filling NI gaps?",
    answer:
      "It depends on your break-even period. If filling gaps costs £659 net (after tax relief) and increases your pension by £230/year, you break even in under 3 years. Given a typical retirement of 20+ years, filling gaps is usually worthwhile — especially as the State Pension increases each year with inflation. However, if you're already over 60 and have fewer than 10 years left to claim, the math is tighter.",
  },
  {
    question: "How far back can you make backdated NI contributions?",
    answer:
      "You have a 6-year window to make voluntary contributions for any missing tax year. For example, in 2026/27, you can currently still make contributions for 2020-21 onwards. Earlier years may still be fillable under specific transitional rules. After the 6-year window closes, gaps become permanent and cannot be filled — which is why checking your NI record regularly is important.",
  },
];

export default function NationalInsuranceGapPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK National Insurance Gap Calculator", description: "Fill gaps in your UK National Insurance record to boost your State Pension. Calculate the cost of voluntary Class 2/3 contributions, tax relief, and your break-even period.", url: "/tools/uk/national-insurance-gap-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK National Insurance Gap Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Check your NI record, calculate how many years you need for the full State Pension, and see whether filling gaps with voluntary contributions is worth it.
      </p>
      <div className="mb-16"><UkNationalInsuranceGapCalculator /></div>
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
            { name: "State Pension Forecast", slug: "state-pension-forecast-calculator" },
            { name: "National Insurance Calculator", slug: "national-insurance-calculator" },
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
