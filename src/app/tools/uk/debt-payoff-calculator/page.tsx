import type { Metadata } from "next";
import { UkDebtPayoffCalculator } from "@/components/calculators/UkDebtPayoffCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Debt Payoff Calculator — GrindStack",
  description:
    "Compare the snowball and avalanche debt payoff strategies. Enter your debts with their interest rates to see how long each method takes and how much total interest you pay.",
};

const faqItems = [
  {
    question: "What is the debt snowball method?",
    answer:
      "The debt snowball method, popularized by Dave Ramsey, involves paying off your smallest debts first regardless of interest rate. You make minimum payments on all debts while putting any extra money toward the smallest balance. Once that is paid off, you roll the payment into the next smallest — creating 'momentum' that motivates you to keep going.",
  },
  {
    question: "What is the debt avalanche method?",
    answer:
      "The debt avalanche method targets the highest-interest debt first while making minimum payments on everything else. This mathematically minimises the total interest you pay over the payoff period. It is usually the most cost-effective strategy, but requires discipline to stay motivated when the highest-interest debt is not also the smallest.",
  },
  {
    question: "Which debt payoff strategy should I choose?",
    answer:
      "Both methods eliminate debt — the choice depends on your psychology. If you need quick wins to stay motivated, snowball can work better. If you are disciplined and want to minimise interest, avalanche is better. Some people use a hybrid: pay off small debts first for momentum, then switch to avalanche for the larger debts.",
  },
  {
    question: "Should I use a balance transfer card to pay off debt?",
    answer:
      "A 0% balance transfer card can be an excellent tool if you have high-interest credit card debt and can repay the full amount before the promotional period ends. Watch out for balance transfer fees (typically 2-3%) and ensure your monthly payments are enough to clear the debt before the 0% period expires. Our calculator can help you compare scenarios.",
  },
];

export default function DebtPayoffCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Debt Payoff Calculator", description: "Calculate the fastest way to become debt-free using debt snowball or avalanche methods for UK borrowers.", url: "/tools/uk/debt-payoff-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Debt Payoff Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Compare debt snowball vs debt avalanche to find the best strategy for clearing your debts. See total interest paid, payoff timeline, and the month-by-month reduction for each method.
      </p>
      <div className="mb-16"><UkDebtPayoffCalculator /></div>
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Frequently Asked Questions</h2>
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
      <section>
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Calculators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: "Budget Calculator", slug: "budget-calculator" },
            { name: "Loan Calculator", slug: "loan-calculator" },
            { name: "Credit Card Payoff Calculator", slug: "credit-card-payoff-calculator" },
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
