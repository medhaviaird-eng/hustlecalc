import type { Metadata } from "next";
import { UkAffordabilityCalculator } from "@/components/calculators/UkAffordabilityCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Affordability Calculator — GrindStack",
  description: "See how much you can afford to borrow based on your income. Compare different income multiples and monthly payment impacts.",
};

const faqItems = [
  {
    question: "What income multiple do most UK lenders use for mortgage affordability?",
    answer: "Most UK mortgage lenders use a multiple of 4.5x your gross annual income as a starting point. Some may offer up to 5x or even 6x for high earners, but the Financial Conduct Authority requires lenders to assess affordability rigorously and ensure your monthly repayments do not exceed a sustainable portion of your income.",
  },
  {
    question: "How is the 35% debt service threshold calculated?",
    answer: "The 35% threshold refers to the proportion of your gross monthly income that should ideally go toward all secured and unsecured debt repayments combined. Lenders check this by dividing your total estimated monthly debt payments by your gross monthly income and multiplying by 100. Staying below 35% signals manageable financial commitments.",
  },
  {
    question: "Does the calculator account for existing debts like car finance or student loans?",
    answer: "A full affordability assessment by a lender will factor in all existing credit commitments including car finance, student loan repayments, credit card minimum payments, and other loans. This calculator focuses on illustrating income multiples and monthly payments for the new borrowing — for a complete picture include your other monthly debt obligations.",
  },
  {
    question: "What is the difference between a mortgage in principle and a full mortgage offer?",
    answer: "A mortgage in principle (also called an agreement in principle) is a conditional estimate from a lender based on a basic credit and income check — useful for house hunting. A full mortgage offer comes after a thorough affordability assessment, property valuation, and document verification, and is the firm commitment to lend you a specific amount at a given rate.",
  },
];

export default function AffordabilityCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Affordability Calculator", description: "See how much you can afford to borrow based on your income. Compare different income multiples and monthly payment impacts.", url: "/tools/uk/affordability-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Affordability Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See how much you can afford to borrow at different income multiples. Shows what the monthly payment would be and whether it fits within the 35% safe threshold.
      </p>
      <div className="mb-16"><UkAffordabilityCalculator /></div>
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
            { name: "Mortgage Affordability", slug: "mortgage-affordability-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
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