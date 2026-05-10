import type { Metadata } from "next";
import { UkInflationCalculator } from "@/components/calculators/UkInflationCalculator";
import { CalculatorSchemaMarkup } from "@/components/structured-data/CalculatorSchemaMarkup";

const faqItems = [
  {
    question: "What inflation rate should I use?",
    answer:
      "The UK CPI inflation rate was 2.6% in early 2025. For long-term planning, many financial advisors use 3–4% as a conservative estimate. The Bank of England targets 2%. If you're planning retirement over 20–30 years, 3% is a reasonable baseline.",
  },
  {
    question: "How does inflation erode purchasing power?",
    answer:
      "At 3% annual inflation, something costing £100 today will cost £134 in 10 years and £180 in 20 years. This means the same amount of money buys significantly less over time. £10,000 today represents only £5,560 of today's purchasing power in 20 years at 3% inflation.",
  },
  {
    question: "Does this calculator account for wage inflation?",
    answer:
      "This calculator shows the nominal amount needed to maintain purchasing power. If your income rises with inflation (as most salaries do through pay rises), your real purchasing power may stay constant even as nominal amounts grow.",
  },
  {
    question: "How can I protect my savings from inflation?",
    answer:
      "State pensions and most cash savings lose purchasing power in real terms. Assets that typically outpace inflation include equities (through dividends and growth), index-linked gilts, physical assets like property, and premium bonds. ISAs offer tax-free growth which can help.",
  },
];

export const metadata: Metadata = {
  title: "UK Inflation Calculator — Purchasing Power & Inflation Impact — GrindStack",
  description:
    "Understand how inflation erodes your purchasing power over time. See what your money will be worth in 5, 10, or 20 years, and learn how to protect your savings.",
};

export default function UkInflationCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-8">
      <CalculatorSchemaMarkup metadata={{ name: "UK Inflation Calculator", description: "Calculate the future cost of today's money and see how inflation erodes purchasing power over time using UK CPI rates.", url: "/tools/uk/inflation-calculator", category: "UK Finance" }} />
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
        <p className="text-xs font-medium text-secondary uppercase tracking-widest mb-2">
          🇬🇧 United Kingdom
        </p>
        <h1 className="font-serif text-3xl md:text-4xl text-primary mb-3">
          UK Inflation Calculator
        </h1>
        <p className="text-secondary text-base leading-relaxed max-w-2xl">
          See how inflation affects your purchasing power over time. Understand what your savings will be worth in the future and how UK price increases impact your lifestyle.
        </p>
      </div>

      <UkInflationCalculator />

      <section className="max-w-2xl mt-16 mb-16">
        <h2 className="font-serif text-2xl text-primary mb-6">
          Frequently Asked Questions
        </h2>
        <div className="flex flex-col gap-6">
          {faqItems.map((item, i) => (
            <div key={i} className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-primary">{item.question}</h3>
              <p className="text-sm text-secondary leading-relaxed">{item.answer}</p>
              {i < faqItems.length - 1 && <div className="border-t border-primary/10 mt-2" />}
            </div>
          ))}
        </div>
      </section>

      {/* Related UK calculators */}
      <div className="mt-12 pt-8 border-t border-primary/10">
        <p className="text-xs font-medium text-secondary uppercase tracking-widest mb-4">
          Related Calculators
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <a
            href="/tools/uk/isa-calculator"
            className="group block bg-surface rounded-card border border-primary/20 p-4 hover:border-primary/40 hover:shadow-card transition-all"
          >
            <h3 className="font-sans font-semibold text-sm text-primary group-hover:text-primary mb-1">
              ISA Calculator
            </h3>
            <p className="text-xs text-secondary">Growth projections across Cash, Stocks & Shares, and Lifetime ISA</p>
          </a>
          <a
            href="/tools/uk/savings-interest-tax-calculator"
            className="group block bg-surface rounded-card border border-primary/20 p-4 hover:border-primary/40 hover:shadow-card transition-all"
          >
            <h3 className="font-sans font-semibold text-sm text-primary group-hover:text-primary mb-1">
              Savings Interest Tax
            </h3>
            <p className="text-xs text-secondary">Check if your savings interest exceeds your PSA allowance</p>
          </a>
          <a
            href="/tools/uk/salary-calculator"
            className="group block bg-surface rounded-card border border-primary/20 p-4 hover:border-primary/40 hover:shadow-card transition-all"
          >
            <h3 className="font-sans font-semibold text-sm text-primary group-hover:text-primary mb-1">
              Salary Calculator
            </h3>
            <p className="text-xs text-secondary">See your exact monthly take-home from any gross salary</p>
          </a>
        </div>
      </div>
    </main>
  );
}
