import type { Metadata } from "next";
import { UkMortgageOverpaymentCalculator } from "@/components/calculators/UkMortgageOverpaymentCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Mortgage Overpayment Calculator — GrindStack",
  description: "See how much interest you can save by making overpayments on your UK mortgage. Compare payoff timelines and total costs with and without overpayments.",
};

const faqItems = [
  {
    question: "How much can I overpay my UK mortgage without charges?",
    answer: "Most UK residential mortgage lenders allow you to overpay up to 10% of your outstanding mortgage balance per year without incurring early repayment charges (ERCs). This limit resets annually. Amounts over this threshold may incur penalties — typically 1–5% of the overpayment amount. Check your mortgage offer document or contact your lender to confirm your specific limit.",
  },
  {
    question: "Does overpaying my mortgage affect my credit score?",
    answer: "No — making mortgage overpayments does not appear on your credit report as a negative factor. Your credit score is not directly impacted by overpaying. However, if you overpay so much that your account shows a zero balance early, some lenders may note this in a way that affects future affordability checks when you apply for new credit.",
  },
  {
    question: "Should I overpay my mortgage or invest the money instead?",
    answer: "This depends on your mortgage rate versus expected investment returns. If your mortgage rate is 4–5%, overpaying gives a guaranteed \"return\" of that rate. Historically, stock market investments have returned more over long periods, but with more risk. A common approach is to overpay enough to capture any employer pension match first, then consider overpaying versus investing based on your mortgage rate, risk tolerance, and financial goals.",
  },
  {
    question: "Is it better to make monthly overpayments or a lump sum?",
    answer: "Both reduce your mortgage balance and total interest paid. A lump sum immediately reduces the principal, so interest is calculated on a lower balance from the next month. Monthly overpayments have a compounding effect over time. For maximum impact, a combination of both is ideal — for example, using annual bonuses for lump sum overpayments while maintaining regular monthly overpayments.",
  },
  {
    question: "Does overpaying affect my term or my monthly payment?",
    answer: "With most UK mortgages, you can choose between reducing your monthly payment or reducing your mortgage term when you overpay. Check with your lender — some mortgages automatically reduce the term, while others reduce the monthly payment. With a flexible or offset mortgage, you typically have more control over how overpayments are applied.",
  },
];

export default function MortgageOverpaymentPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Mortgage Overpayment Calculator", description: "See how much interest you can save by making overpayments on your UK mortgage. Compare payoff timelines and total costs.", url: "/tools/uk/mortgage-overpayment-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Mortgage Overpayment Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See how much interest you can save by overpaying your mortgage. Enter your outstanding balance, interest rate, and overpayment amounts to compare your original payoff timeline against your accelerated timeline.
      </p>
      <div className="mb-16"><UkMortgageOverpaymentCalculator /></div>
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Frequently Asked Questions</h2>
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
            { name: "Mortgage Affordability Calculator", slug: "mortgage-affordability-calculator" },
            { name: "Buy vs. Rent Calculator", slug: "buy-vs-rent-calculator" },
            { name: "Loan Calculator", slug: "loan-calculator" },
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
