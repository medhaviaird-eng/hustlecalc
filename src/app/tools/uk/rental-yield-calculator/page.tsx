import type { Metadata } from "next";
import { UkRentalYieldCalculator } from "@/components/calculators/UkRentalYieldCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Rental Yield Calculator — GrindStack",
  description:
    "Calculate gross and net rental yield, cash-on-cash return, and ROI on UK buy-to-let properties. Considers void periods, mortgage costs, maintenance, and tax.",
};

const faqItems = [
  {
    question: "What is a good rental yield in the UK?",
    answer:
      "Gross rental yields vary significantly by location. Northern England and student areas typically offer 5-10% gross yields, while London and Southeast England often see 3-6%. Net yields are typically 1-3% below gross after expenses. Many investors target 6%+ gross yield for viable investments.",
  },
  {
    question: "What's the difference between gross and net yield?",
    answer:
      "Gross yield is simply annual rent divided by property value. Net yield accounts for vacancies, operating costs, and (when calculated on cash invested) mortgage costs. Net yield gives a much more accurate picture of actual returns.",
  },
  {
    question: "What is cash-on-cash return?",
    answer:
      "Cash-on-cash return measures the annual pre-tax cash flow relative to your total cash invested (deposit plus purchase costs). It's the most important metric for leveraged investors. A 10% cash-on-cash return means you earn 10p for every pound you've invested.",
  },
  {
    question: "How do void periods affect yield?",
    answer:
      "Void periods (when the property is empty) directly reduce income. Our calculator lets you input an expected void allowance in weeks. A 2-week annual vacancy is typical; high-demand areas may have fewer voids.",
  },
  {
    question: "Is rental income taxed?",
    answer:
      "Yes. Rental profit is added to your other income and taxed at your marginal rate. Mortgage interest deduction is restricted to 20% relief for basic rate taxpayers, and not fully deductible for higher/additional rate payers. Many landlords use limited companies for more favourable tax treatment.",
  },
];

export default function RentalYieldCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Rental Yield Calculator", description: "Calculate gross and net rental yield, cash-on-cash return, and ROI on UK buy-to-let properties. Considers void periods, mortgage costs, maintenance, and tax.", url: "/tools/uk/rental-yield-calculator", category: "UK Finance" }} />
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
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>

      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK Rental Yield Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Calculate gross and net rental yield, cash-on-cash return, and total ROI on buy-to-let property investments. Enter property value, rent, and costs to see your expected returns.
      </p>

      <div className="mb-16">
        <UkRentalYieldCalculator />
      </div>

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
            { name: "Landlord Profit Calculator", slug: "landlord-profit-calculator" },
            { name: "Buy vs Rent Calculator", slug: "buy-vs-rent-calculator" },
            { name: "Mortgage Overpayment Calculator", slug: "mortgage-overpayment-calculator" },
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
