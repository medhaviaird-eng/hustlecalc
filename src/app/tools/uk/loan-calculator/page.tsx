import type { Metadata } from "next";
import { UkLoanCalculator } from "@/components/calculators/UkLoanCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Loan Calculator — GrindStack",
  description: "Calculate your UK monthly loan payment, total interest, and total cost. Supports any loan amount, rate, and term.",
};

const faqItems = [
  {
    question: "How is the monthly payment on a loan calculated?",
    answer:
      "Monthly payments are calculated using an amortisation formula: M = P × [r(1+r)^n] / [(1+r)^n – 1], where P is the principal, r is the monthly interest rate, and n is the number of payments. Early payments are weighted toward interest; later payments reduce the principal faster.",
  },
  {
    question: "What is the difference between a fixed-rate and variable-rate loan?",
    answer:
      "A fixed-rate loan keeps the same interest rate — and therefore the same monthly payment — for the entire term, giving you certainty. A variable-rate (or tracker) loan can change at any time based on the Bank of England base rate, meaning your payments could go up or down during the loan term.",
  },
  {
    question: "How can I reduce the total interest I pay on a loan?",
    answer:
      "Three strategies have the biggest impact: making overpayments to reduce the principal faster, choosing a shorter loan term (which increases monthly payments but cuts total interest significantly), and comparing lenders carefully — even a 0.5% difference in APR on a large loan can save thousands of pounds over a typical 5-year term.",
  },
  {
    question: "Should I use a loan to pay off credit card debt?",
    answer:
      "A personal loan to consolidate credit card debt can be worthwhile if the loan's interest rate is lower than your card's APR, and you have the discipline not to run up the cards again. However, moving unsecured debt to a secured loan (if applicable) puts your assets at risk, so weigh the rate saving against the increased risk carefully.",
  },
];

export default function LoanCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Loan Calculator", description: "Calculate UK monthly loan payment, total interest, and total cost. Supports any loan amount, rate, and term.", url: "/tools/uk/loan-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Loan Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See your exact monthly payment, total interest, and the true cost of any loan. Includes a full amortization table so you can see exactly how much of each payment goes to principal vs interest.
      </p>
      <div className="mb-16"><UkLoanCalculator /></div>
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
            { name: "Loan Affordability Calculator", slug: "affordability-calculator" },
            { name: "Credit Card Payoff Calculator", slug: "credit-card-payoff-calculator" },
            { name: "Mortgage Affordability Calculator", slug: "mortgage-affordability-calculator" },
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