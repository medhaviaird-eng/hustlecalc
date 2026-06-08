import type { Metadata } from "next";
import { UkDebtPayoffCalculator } from "@/components/calculators/UkDebtPayoffCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Debt Calculator — GrindStack",
  description: "Compare snowball vs avalanche debt payoff strategies. See exactly which method saves you the most in interest and time.",
};

export default function DebtCalculatorPage() {
  const faqItems = [
    {
      question: "What is the difference between snowball and avalanche debt payoff?",
      answer: "The Snowball method targets the smallest balance first, giving quick wins that build motivation. The Avalanche method targets the highest interest rate first, saving the most money overall. Our calculator compares both so you can see the total interest saved under each approach.",
    },
    {
      question: "Should I use the snowball or avalanche method in the UK?",
      answer: "Avalanche is mathematically superior — you pay less interest — but Snowball often works better in practice because early wins keep people motivated to continue. The best method is the one you will stick with.",
    },
    {
      question: "What order should I prioritise UK debts in?",
      answer: "Prioritise debts with a Fixed Termination Date (mortgages, car finance) over revolving credit. However, any debt with an County Court Judgment (CCJ) or bailiff risk should be addressed immediately. Council tax and tax debts to HMRC should also be prioritised as they carry serious legal consequences.",
    },
    {
      question: "Can a UK IVA or DRO help with multiple debts?",
      answer: "An Individual Voluntary Arrangement (IVA) writes off a portion of unsecured debt and freezes interest if you can afford monthly repayments. A Debt Relief Order (DRO) freezes debts for 12 months after which they are erased. Both appear on your credit file and affect future borrowing, but can be a lifeline for unmanageable debt.",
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
      <CalculatorSchemaMarkup metadata={{ name: "UK Debt Calculator", description: "Understand your total UK debt position including credit cards, loans, and mortgages with repayment options.", url: "/tools/uk/debt-calculator", category: "UK Finance" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Debt Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Add your debts, see which payoff strategy saves you the most. Snowball (smallest first) vs Avalanche (highest APR first).
      </p>
      <div className="mb-16"><UkDebtPayoffCalculator /></div>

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
            { name: "Credit Card Payoff Calculator", slug: "credit-card-payoff-calculator" },
            { name: "Loan Calculator", slug: "loan-calculator" },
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
