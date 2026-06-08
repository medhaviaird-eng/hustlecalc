import type { Metadata } from "next";
import { UkDebtPayoffPriorityCalculator } from "@/components/calculators/UkDebtPayoffPriorityCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Debt Payoff Priority Calculator — GrindStack",
  description: "Compare snowball vs avalanche vs debt consolidation strategies. Find the best way to pay off multiple UK debts and minimize total interest paid.",
};

export default function DebtPayoffPriorityCalculatorPage() {
  const faqItems = [
    {
      question: "What is the difference between snowball, avalanche, and consolidation?",
      answer: "The Snowball method targets the smallest balance first for quick wins. Avalanche targets the highest interest rate first to save the most money. Consolidation takes out a new loan to pay off all debts, simplifying payments into one. Our calculator compares all three approaches.",
    },
    {
      question: "Which debt payoff strategy saves the most money?",
      answer: "The Avalanche method typically saves the most money mathematically because it targets high-interest debt first. However, the Snowball method often has better adherence rates because quick wins keep people motivated. The best strategy is the one you will stick with.",
    },
    {
      question: "Is debt consolidation worth it in the UK?",
      answer: "Debt consolidation can be worthwhile if you can get a lower interest rate than your current weighted average. However, watch out for arrangement fees (typically 1-3%), extended repayment terms that mean paying more overall, and the temptation to run up debts again. It is best for those with stable income and strong discipline.",
    },
    {
      question: "What debts should I prioritize in the UK?",
      answer: "Priority debts with legal consequences should be addressed first: HMRC tax debts, council tax, Child Maintenance, and debts with County Court Judgments (CCJs). After that, focus on high-interest consumer debt like credit cards before lower-rate debts like student loans or mortgages.",
    },
    {
      question: "Should I use my savings to pay off debt?",
      answer: "Generally, only if you have an emergency fund already in place (3-6 months of expenses). It rarely makes sense to deplete all savings. Consider whether your savings are earning more than the interest rate on your debt — if your savings earn 5% but your debt costs 20%, paying debt is effectively a guaranteed 15% return.",
    },
  ];

  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Debt Payoff Priority Calculator", description: "Determine the optimal order to pay off your UK debts to save the most interest and reach freedom faster.", url: "/tools/uk/debt-payoff-priority-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Debt Payoff Priority Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Compare snowball, avalanche, and debt consolidation strategies to find your fastest route to debt freedom. See exactly how much interest each approach will cost.
      </p>
      <div className="mb-16"><UkDebtPayoffPriorityCalculator /></div>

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
            { name: "Budget Calculator", slug: "budget-calculator" },
            { name: "Emergency Fund Calculator", slug: "emergency-fund-calculator" },
            { name: "Loan Calculator", slug: "loan-calculator" },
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
