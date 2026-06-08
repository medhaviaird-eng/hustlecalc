import type { Metadata } from "next";
import { UkSelfEmployedTaxCalculator } from "@/components/calculators/UkSelfEmployedTaxCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Self-Employed Tax Calculator — GrindStack",
  description: "Estimate your Class 2 + Class 4 NIC and income tax as a UK self-employed person. See your quarterly payment schedule.",
};

const faqItems = [
  {
    question: "What National Insurance do self-employed people pay in the UK?",
    answer:
      "Self-employed individuals pay Class 2 NICs on profits above the Small Profits Threshold (£6,725 for 2026-27), at a rate of £3.45 per week. Class 4 NICs are also payable on profits above the lower limit (£12,570), at 6% on profits between £12,570 and £51,810, and 2% above £51,810. If your profits are below the Small Profits Threshold, you can still make voluntary Class 2 contributions to protect your state pension entitlement.",
  },
  {
    question: "When are self-assessment tax payments due for the self-employed?",
    answer:
      "The tax year runs 6 April to 5 April. If you owe more than £1,000 in income tax, you pay it in two installments: 31 January during the tax year and 31 July after it. For example, tax on 2026/27 earnings is due by 31 January 2027 and 31 July 2027. You must register for self-assessment by 5 October following the end of the tax year to avoid penalties.",
  },
  {
    question: "Can I deduct business expenses from my self-employed income?",
    answer:
      "Yes — allowable deductions reduce your taxable profit. Common allowable expenses include equipment and tools, office costs, travel (but not commuting), professional subscriptions, and marketing. You cannot deduct capital expenditure directly; instead you claim Capital Allowances on assets like computers or company vehicles. Personal expenses and non-business costs are not deductible.",
  },
  {
    question: "Should I operate as a sole trader or set up a limited company?",
    answer:
      "For most self-employed people earning under around £50,000 per year, operating as a sole trader is simpler and avoids the administrative costs of running a company. Above that threshold, forming a limited company can be more tax-efficient through a combination of salary and dividends, though you will face Companies House registration, accounting requirements, and Corporation Tax obligations. We recommend consulting an accountant for your specific situation.",
  },
];

export default function SelfEmployedTaxPage() {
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
      <CalculatorSchemaMarkup metadata={{ name: "UK Self-Employed Tax Calculator", description: "Estimate your Class 2 + Class 4 NIC and income tax as a UK self-employed person. See your quarterly payment schedule.", url: "/tools/uk/self-employed-tax-calculator", category: "UK Tax" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Self-Employed Tax Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Calculate your Class 2 and Class 4 National Insurance contributions, income tax, and quarterly payment schedule as a UK self-employed person.
      </p>
      <div className="mb-16"><UkSelfEmployedTaxCalculator /></div>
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
            { name: "Sole Trader vs Limited Company Calculator", slug: "sole-trader-vs-limited-calculator" },
            { name: "Dividend Tax Calculator", slug: "dividend-tax-calculator" },
            { name: "Side Hustle Tax Calculator", slug: "side-hustle-tax-calculator" },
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