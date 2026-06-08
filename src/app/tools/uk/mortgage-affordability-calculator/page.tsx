import type { Metadata } from "next";
import { UkMortgageAffordabilityCalculator } from "@/components/calculators/UkMortgageAffordabilityCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Mortgage Affordability Calculator — GrindStack",
  description: "See how much mortgage you can get based on UK income multiples. Shows max borrowing, monthly payment, and income spent percentage.",
};

const faqItems = [
  {
    question: "What income multiple do UK mortgage lenders use?",
    answer: "Most high-street lenders use a multiple of 4–4.5× your annual income for a single applicant. For joint applications, lenders typically cap combined borrowing at 3–3.5× the joint income, though some specialist lenders offer up to 5× for high earners with strong credit profiles.",
  },
  {
    question: "Do student loans affect how much I can borrow?",
    answer: "Yes. Most lenders treat student loan repayments as a monthly liability when stress-testing affordability. A £400/month student loan repayment reduces the amount you can borrow compared to an applicant with no existing debts. The exact impact varies by lender.",
  },
  {
    question: "How does the Bank of England interest rate affect affordability?",
    answer: "Mortgage affordability checks use a stressed rate — typically 3% above the lender's standard variable rate or a fixed rate, whichever is higher. When interest rates rise, the amount you can borrow decreases because lenders must prove you could afford repayments at the stressed rate. Use a rent affordability calculator if you're unsure whether renting or buying suits your budget.",
  },
  {
    question: "What deposit size gives the best mortgage deal?",
    answer: "A 15% deposit opens most standard residential mortgages; 25% unlocks significantly better rates; 40%+ attracts the most competitive deals and can reduce or eliminate lender mortgage insurance. The larger the deposit, the lower the loan-to-value (LTV) ratio and the better your chances of approval at a higher income multiple.",
  },
];

export default function MortgageAffordabilityPage() {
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
      <CalculatorSchemaMarkup metadata={{ name: "UK Mortgage Affordability Calculator", description: "See how much mortgage you can get based on UK income multiples. Shows max borrowing, monthly payment, and income spent percentage.", url: "/tools/uk/mortgage-affordability-calculator", category: "UK Property" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Mortgage Affordability Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See how much you can borrow using UK mortgage income multiples. Enter your salary (and partner's), deposit, and rate to see your max mortgage, monthly payment, and what percentage of income goes to mortgage costs.
      </p>
      <div className="mb-16"><UkMortgageAffordabilityCalculator /></div>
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
            { name: "Rent Affordability Calculator", slug: "rent-affordability-calculator" },
            { name: "Loan Calculator", slug: "loan-calculator" },
            { name: "Buy vs Rent Calculator", slug: "buy-vs-rent-calculator" },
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