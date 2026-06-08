import type { Metadata } from "next";
import { UkCreditCardPayoffCalculator } from "@/components/calculators/UkCreditCardPayoffCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Credit Card Payoff Calculator — GrindStack",
  description: "See the true cost of minimum payments vs fixed payments vs balance transfer. Shows how much interest you're really paying.",
};

export default function CreditCardPayoffPage() {
  const faqItems = [
    {
      question: "What is the minimum payment trap on UK credit cards?",
      answer: "UK card issuers must show at least 3% of the balance as the minimum payment. Paying only the minimum on a £2,000 balance at 20% APR can take over 14 years to clear and cost over £1,500 in interest. The calculator illustrates exactly how much more you pay compared to a fixed repayment.",
    },
    {
      question: "Should I do a balance transfer to clear UK credit card debt?",
      answer: "A 0% balance transfer card can save hundreds in interest, but check the transfer fee (typically 1–3%) and the promotional period length. Our calculator lets you compare the total cost of minimum payments vs a balance transfer to see which is cheaper.",
    },
    {
      question: "How does paying more than the minimum affect my credit score in the UK?",
      answer: "Consistently paying more than the minimum demonstrates good financial management to credit reference agencies. Your credit utilisation ratio (how much of your available limit you use) is a major factor — keeping it below 30% is generally recommended.",
    },
    {
      question: "Is there a UK government scheme to help with credit card debt?",
      answer: "The UK government offers free debt advice through MoneyHelper (moneyhelper.org.uk) and Citizens Advice. A Debt Relief Order (DRO) or Individual Voluntary Arrangement (IVA) may be suitable for larger debts, though these have significant implications for your credit rating.",
    },
  ];

  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Credit Card Payoff Calculator", description: "See the true cost of minimum payments vs fixed payments vs balance transfer. Shows how much interest you're really paying.", url: "/tools/uk/credit-card-payoff-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Credit Card Payoff Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See exactly how much your credit card is really costing you. Compare minimum payments, fixed payments, and balance transfers to find the fastest and cheapest way to clear your balance.
      </p>
      <div className="mb-16"><UkCreditCardPayoffCalculator /></div>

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
            { name: "Loan Calculator", slug: "loan-calculator" },
            { name: "Debt Calculator", slug: "debt-calculator" },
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
