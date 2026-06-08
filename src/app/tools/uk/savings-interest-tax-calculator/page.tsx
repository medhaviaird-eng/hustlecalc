import type { Metadata } from "next";
import { ISA_LIMITS } from "@/lib/uk-tax-data";
import { UkSavingsInterestTaxCalculator } from "@/components/calculators/UkSavingsInterestTaxCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Savings Interest Tax Calculator — GrindStack",
  description: "Check if your savings interest exceeds your Personal Savings Allowance. See exactly how much tax you owe on non-ISA savings.",
};

const faqItems = [
  {
    question: "What is the Personal Savings Allowance and how much is it?",
    answer: "The Personal Savings Allowance (PSA) lets you earn a certain amount of savings interest each year without paying tax. Basic-rate taxpayers (20% Income Tax) can earn up to £1,000 interest tax-free. Higher-rate taxpayers (40% Income Tax) get a £500 allowance. Additional-rate taxpayers (45% Income Tax) no longer receive a PSA. Most UK savers are basic-rate taxpayers, meaning up to £1,000 of annual interest is typically tax-free.",
  },
  {
    question: "Do I need to inform HMRC if my savings interest exceeds the Personal Savings Allowance?",
    answer: "Not directly — HMRC is automatically notified of interest paid by banks and building societies via the Interest Paid Net of Tax scheme. If your interest exceeds your PSA and you are a higher or additional-rate taxpayer, HMRC may adjust your tax code to collect the amount owed. You can also report it through Self Assessment if you complete a return.",
  },
  {
    question: "Can I avoid savings tax by moving money into an ISA?",
    answer: `Yes — moving savings into an ISA shelters all future interest from Income Tax. The PSA is separate from ISAs, so even if your interest exceeds £1,000, you can protect your savings by using your ISA allowance. The 2026-27 ISA allowance is £${ISA_LIMITS.stocksAndShares.toLocaleString()} per person, and any interest earned within an ISA is completely tax-free regardless of your marginal rate.`,
  },
  {
    question: "How is savings interest taxed if I am a basic-rate taxpayer earning above the PSA?",
    answer: "If you are a basic-rate taxpayer and your interest exceeds £1,000, the excess is taxed at 20% via your tax code. This means basic-rate savings tax is at 20% on the amount above the allowance. The bank or building society deducts notional 20% tax before credit, and you declare it through Self Assessment or have it collected via PAYE if you are employed.",
  },
];

export default function SavingsTaxCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Savings Interest Tax Calculator", description: "Check if your savings interest exceeds your Personal Savings Allowance and calculate how much tax you owe on non-ISA savings.", url: "/tools/uk/savings-interest-tax-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Savings Interest Tax Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See how much of your savings interest is tax-free under the Personal Savings Allowance, and how much tax you owe on the rest.
      </p>
      <div className="mb-16"><UkSavingsInterestTaxCalculator /></div>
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
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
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