// src/app/tools/uk/pension-salary-sacrifice-calculator/page.tsx
import type { Metadata } from "next";
import { UkPensionSacrificeCalculator } from "@/components/calculators/UkPensionSacrificeCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Pension Salary Sacrifice Calculator — GrindStack",
  description:
    "Compare relief-at-source vs salary sacrifice pension contributions. See the real cost to you, what you save in tax and NI, and whether salary sacrifice beats relief at source.",
};

const faqItems = [
  {
    question: "What is salary sacrifice and how does it reduce my tax bill?",
    answer:
      "Salary sacrifice means you give up part of your gross salary in exchange for a pension contribution. Because the contribution comes off your gross income, you pay less income tax and employee National Insurance. Your employer also usually pays lower employer NICs on the sacrificed amount, which they may pass back to you as a higher employer contribution.",
  },
  {
    question: "What is the difference between relief-at-source and salary sacrifice?",
    answer:
      "With relief-at-source pension contributions, you pay net income and claim basic-rate tax relief through HMRC — either automatically or via self-assessment. With salary sacrifice, contributions are taken from your gross salary before tax, so higher and additional-rate taxpayers get automatic relief at their marginal rate without needing to claim it back.",
  },
  {
    question: "Are there downsides to salary sacrifice I should be aware of?",
    answer:
      "Yes. Sacrificing salary reduces your gross pay, which can lower your eligibility for mortgage applications, statutory maternity/paternity pay, and state benefit entitlements that are based on gross earnings. There is also a minimum income requirement — your take-home pay after sacrifice must not fall below the National Minimum Wage or National Living Wage.",
  },
  {
    question: "What is the annual pension contribution limit and can I carry it forward?",
    answer:
      "The annual allowance for pension contributions is £60,000 for 2026-27 (tapering for high earners above £260,000). Unused allowance from the previous three tax years can be carried forward, but you must have had earnings in those years to do so. Excess contributions above the annual allowance incur a tax charge.",
  },
];

export default function PensionSacrificePage() {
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
      <CalculatorSchemaMarkup metadata={{ name: "UK Pension Salary Sacrifice Calculator", description: "Compare relief-at-source vs salary sacrifice pension contributions. See the real cost to you, what you save in tax and NI, and whether salary sacrifice beats relief at source.", url: "/tools/uk/pension-salary-sacrifice-calculator", category: "UK Finance" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        Pension Salary Sacrifice Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Confused about whether to salary sacrifice into your pension? See exactly what it costs you, what you save in tax and NI, and whether salary sacrifice beats relief at source.
      </p>
      <div className="mb-16">
        <UkPensionSacrificeCalculator />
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
            { name: "ISA Calculator", slug: "isa-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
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