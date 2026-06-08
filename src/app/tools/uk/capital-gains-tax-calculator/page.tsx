import type { Metadata } from "next";
import { UkCapitalGainsTaxCalculator } from "@/components/calculators/UkCapitalGainsTaxCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";
import { CGT_RATES } from "@/lib/uk-tax-data";

export const metadata: Metadata = {
  title: "UK Capital Gains Tax Calculator — GrindStack",
  description: `Calculate your UK CGT on shares, property, or crypto. Shows the £${CGT_RATES.annualExemption.toLocaleString()} annual exemption, rates by asset type, and net proceeds after tax.`,
};

export default function CapitalGainsPage() {
  const faqItems = [
    {
      question: "What is the annual Capital Gains Tax exempt allowance in the UK?",
      answer:
        `The annual exempt amount for individuals is £${CGT_RATES.annualExemption.toLocaleString()} for the 2026-27 tax year. Any gains up to this threshold are taxed at 0%. Married couples can each use their own allowance, effectively doubling the tax-free gain to £${(CGT_RATES.annualExemption * 2).toLocaleString()}.`,
    },
    {
      question: "Do I pay CGT on shares held inside an ISA or pension?",
      answer:
        "No. Investments held within an ISA or pension wrapper are exempt from CGT entirely. You can sell and reinvest within these wrappers without triggering a CGT liability, making them highly tax-efficient vehicles for growing wealth.",
    },
    {
      question: "What CGT rate applies when selling a UK residential property?",
      answer:
        "Residential property attracts a higher CGT rate: 18% for basic-rate taxpayers and 24% for higher/additional-rate taxpayers. This is because a 'slice' of the gain is added to your income to determine which rate applies, unlike quoted securities which sit at 10% and 20%.",
    },
    {
      question: "Can I deduct losses from my CGT bill?",
      answer:
        "Yes. Capital losses can be offset against capital gains in the same tax year, reducing your CGT liability. Any unused losses can be carried forward indefinitely to offset future gains, though they must be reported to HMRC first.",
    },
  ];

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
      <CalculatorSchemaMarkup metadata={{ name: "UK Capital Gains Tax Calculator", description: `Calculate your UK CGT on shares, property, or crypto. Shows the £${CGT_RATES.annualExemption.toLocaleString()} annual exemption, rates by asset type, and net proceeds after tax.`, url: "/tools/uk/capital-gains-tax-calculator", category: "UK Tax" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Capital Gains Tax Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        {`Calculate exactly how much CGT you owe on any asset. Shows the £${CGT_RATES.annualExemption.toLocaleString()} annual exemption, how rates differ between shares and property, and your net proceeds after tax.`}
      </p>
      <div className="mb-16"><UkCapitalGainsTaxCalculator /></div>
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
