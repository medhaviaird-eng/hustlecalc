import type { Metadata } from "next";
import { DIVIDEND_RATES } from "@/lib/uk-tax-data";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";
import { UkDividendTaxCalculator } from "@/components/calculators/UkDividendTaxCalculator";

export const metadata: Metadata = {
  title: "UK Dividend Tax Calculator — GrindStack",
  description: `Calculate your UK dividend tax. Shows the £${DIVIDEND_RATES.allowance} allowance, rates by band (${(DIVIDEND_RATES.basicRate*100).toFixed(2)}%, ${(DIVIDEND_RATES.higherRate*100).toFixed(2)}%, ${(DIVIDEND_RATES.additionalRate*100).toFixed(2)}%), and net dividend after tax.`,
};

const faqItems = [
  {
    question: "What is the UK dividend allowance and how much is it?",
    answer:
      `The dividend allowance is the first £${DIVIDEND_RATES.allowance} of dividend income that is tax-free each tax year. Any dividends you receive above this threshold are taxed according to your marginal income tax rate.`,
  },
  {
    question: "Do I pay dividend tax on shares held in an ISA?",
    answer:
      "No. Shares and dividends held within a Stocks and Shares ISA or Cash ISA are completely exempt from UK dividend tax. This makes ISAs a tax-efficient wrapper for dividend-generating investments.",
  },
  {
    question: "How does dividend tax interact with income tax bands?",
    answer:
      "Dividends count toward your total taxable income and push you into higher bands. The dividend tax rates (8.75% basic, 33.75% higher, 39.35% additional) apply to the portion of dividends that fall within each band after your personal allowance and other income.",
  },
  {
    question: "Are directors of limited companies subject to the same dividend tax rules?",
    answer:
      `Yes. If you pay yourself via dividends as a company director, the same £${DIVIDEND_RATES.allowance} allowance and marginal rates apply. Many directors split income between salary and dividends to optimise their overall tax position, making the dividend allowance a key part of that planning.`,
  },
];

export default function DividendTaxPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Dividend Tax Calculator", description: "Calculate UK dividend tax on company dividends including the Dividend Allowance and rates for basic, higher, and additional rate taxpayers.", url: "/tools/uk/dividend-tax-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Dividend Tax Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        {`Calculate exactly how much dividend tax you owe. Shows the £${DIVIDEND_RATES.allowance} allowance, your rate by income tax band, and your net dividend after tax.`}
      </p>
      <div className="mb-16"><UkDividendTaxCalculator /></div>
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
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "Self-Employment Tax Calculator", slug: "self-employed-tax-calculator" },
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