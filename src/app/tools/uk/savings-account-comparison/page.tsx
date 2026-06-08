import type { Metadata } from "next";
import { UkSavingsAccountComparison } from "@/components/calculators/UkSavingsAccountComparison";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

const faqItems = [
  {
    question: "What's the difference between easy access and fixed-rate accounts?",
    answer:
      "Easy access accounts let you withdraw money anytime with no penalties, typically earning 3–4% AER. Fixed-rate accounts lock your money for 1–5 years in exchange for slightly higher rates (4–5% AER). Fixed rates are best for savings you won't need during the term.",
  },
  {
    question: "What is a notice account?",
    answer:
      "Notice accounts require you to give 30–90 days warning before withdrawing. They sit between easy access and fixed rate in both flexibility and return. The extra notice period means slightly better rates than easy access, but you still have access to your money (if you plan ahead).",
  },
  {
    question: "Do savings rates include the effects of inflation?",
    answer:
      "No — savings rates are nominal. If inflation is 3% and your savings earn 4% AER, your real return is only 1%. At current inflation levels, many easy access accounts offer slightly positive real returns. Fixed rate accounts generally offer better real return protection.",
  },
  {
    question: "How is savings interest taxed in the UK?",
    answer:
      "You earn a Personal Savings Allowance (PSA): £1,000 for basic-rate taxpayers, £500 for higher-rate, nothing for additional-rate. Interest above this threshold is taxed at your marginal rate. Most savings accounts are now non-taxable because banks automatically deduct 20% tax via the Savings Allowance.",
  },
];

export const metadata: Metadata = {
  title: "UK Savings Account Comparison — Best Savings Rates — GrindStack",
  description:
    "Compare easy access, notice, and fixed-rate savings accounts. See which UK savings account gives you the best returns on your deposit and monthly contributions.",
};

export default function UkSavingsAccountComparisonPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-8">
      <CalculatorSchemaMarkup metadata={{ name: "UK Savings Account Comparison", description: "Compare easy access, notice, and fixed-rate savings accounts. See which UK savings account gives you the best returns on your deposit and monthly contributions.", url: "/tools/uk/savings-account-comparison", category: "UK Finance" }} />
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
      <div className="mb-8">
        <p className="text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-widest mb-2">
          🇬🇧 United Kingdom
        </p>
        <h1 className="font-serif text-3xl md:text-4xl text-[var(--color-text-primary)] mb-3">
          UK Savings Account Comparison
        </h1>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl">
          Compare different UK savings accounts to find the best option for your money. See how much interest you could earn from easy access, notice accounts, fixed rates, and ISAs.
        </p>
      </div>

      <UkSavingsAccountComparison />

      <section className="max-w-2xl mt-16 mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">
          Frequently Asked Questions
        </h2>
        <div className="flex flex-col gap-6">
          {faqItems.map((item, i) => (
            <div key={i} className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{item.question}</h3>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{item.answer}</p>
              {i < faqItems.length - 1 && <div className="border-t border-[var(--color-primary)]/10 mt-2" />}
            </div>
          ))}
        </div>
      </section>

      {/* Related UK calculators */}
      <div className="mt-12 pt-8 border-t border-[var(--color-primary)]/10">
        <p className="text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-widest mb-4">
          Related Calculators
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <a
            href="/tools/uk/isa-calculator"
            className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 hover:border-[var(--color-primary)]/40 hover:shadow-card transition-all"
          >
            <h3 className="font-sans font-semibold text-sm text-[var(--color-text-primary)] group-hover:text-[var(--color-text-primary)] mb-1">
              ISA Calculator
            </h3>
            <p className="text-xs text-[var(--color-text-secondary)]">Growth projections across Cash, Stocks & Shares, and Lifetime ISA</p>
          </a>
          <a
            href="/tools/uk/savings-interest-tax-calculator"
            className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 hover:border-[var(--color-primary)]/40 hover:shadow-card transition-all"
          >
            <h3 className="font-sans font-semibold text-sm text-[var(--color-text-primary)] group-hover:text-[var(--color-text-primary)] mb-1">
              Savings Interest Tax
            </h3>
            <p className="text-xs text-[var(--color-text-secondary)]">Check if your savings interest exceeds your PSA allowance</p>
          </a>
          <a
            href="/tools/uk/emergency-fund-calculator"
            className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 hover:border-[var(--color-primary)]/40 hover:shadow-card transition-all"
          >
            <h3 className="font-sans font-semibold text-sm text-[var(--color-text-primary)] group-hover:text-[var(--color-text-primary)] mb-1">
              Emergency Fund Calculator
            </h3>
            <p className="text-xs text-[var(--color-text-secondary)]">How much to save based on your monthly burn rate</p>
          </a>
        </div>
      </div>
    </main>
  );
}
