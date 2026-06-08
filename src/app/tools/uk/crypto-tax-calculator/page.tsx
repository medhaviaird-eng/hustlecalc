import type { Metadata } from "next";
import { CGT_RATES } from "@/lib/uk-tax-data";
import { UkCryptoTaxCalculator } from "@/components/calculators/UkCryptoTaxCalculator";
import { PremiumGate } from "@/components/PremiumGate";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Crypto Tax Calculator — GrindStack",
  description: `Calculate your UK CGT on crypto gains. Shows the £${CGT_RATES.annualExemption.toLocaleString()} annual exemption, FIFO cost basis, and net proceeds after tax.`,
};

export default function CryptoTaxPage() {
  const faqItems = [
    {
      question: "Do I have to pay UK tax on crypto gains?",
      answer: "Yes. In the UK, crypto assets are treated as capital gains and are subject to Capital Gains Tax (CGT) when you dispose of them — meaning sell, trade, or convert to fiat. HMRC classes crypto as a chargeable asset, not currency.",
    },
    {
      question: "What is the UK annual crypto CGT exemption?",
      answer: `The annual CGT exemption for the 2026-27 tax year is £${CGT_RATES.annualExemption.toLocaleString()} — meaning the first £${CGT_RATES.annualExemption.toLocaleString()} of net gains are tax-free. If your total gains across all assets are below this threshold, you do not owe any CGT on your crypto.`,
    },
    {
      question: "How does HMRC value crypto for CGT purposes?",
      answer: "HMRC uses the disposal proceeds minus the acquisition cost. Most calculators use the FIFO (First In, First Out) method, where the oldest units are matched against the sale price. HMRC's official guidance supports this, but you can use other Pooled Cost methods if you keep clear records.",
    },
    {
      question: "Do I need to report small crypto gains to HMRC?",
      answer: `Even if your total CGT liability is zero due to the exemption, you must report disposals on your Self Assessment tax return if your total gains exceed the annual exempt amount (£${CGT_RATES.annualExemption.toLocaleString()} for 2026-27). Failure to report when required can incur penalties.`,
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
      <CalculatorSchemaMarkup metadata={{ name: "UK Crypto Tax Calculator", description: `Calculate your UK CGT on crypto gains. Shows the £${CGT_RATES.annualExemption.toLocaleString()} annual exemption, FIFO cost basis, and net proceeds after tax.`, url: "/tools/uk/crypto-tax-calculator", category: "UK Tax" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Crypto Tax Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        {`Calculate the CGT on your crypto disposals. Shows the £${CGT_RATES.annualExemption.toLocaleString()} annual exemption, cost basis methods, and your net proceeds after HMRC takes its share.`}
      </p>
      <div className="mb-16"><PremiumGate title="UK Crypto Tax Calculator"><UkCryptoTaxCalculator /></PremiumGate></div>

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
            { name: "Capital Gains Tax Calculator", slug: "capital-gains-tax-calculator" },
            { name: "Dividend Tax Calculator", slug: "dividend-tax-calculator" },
            { name: "ISA Calculator", slug: "isa-calculator" },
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