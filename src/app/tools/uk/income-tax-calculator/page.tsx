import type { Metadata } from "next";
import { UkIncomeTaxCalculator } from "@/components/calculators/UkIncomeTaxCalculator";
import { CalculatorSchemaMarkup } from "@/components/structured-data/CalculatorSchemaMarkup";

export const metadata: Metadata = {
  title: "UK Income Tax Calculator — GrindStack",
  description:
    "Calculate your UK income tax by band. See exactly what you pay in basic, higher, and additional rate tax. Supports England, Scotland, Wales, and Northern Ireland.",
};

const faqItems = [
  {
    question: "What are the current UK income tax bands in England and Wales?",
    answer:
      "For the 2024-25 tax year, the bands are: Personal Allowance up to £12,570 (0%), Basic Rate £12,571–£37,700 (20%), Higher Rate £37,701–£125,140 (40%), and Additional Rate above £125,140 (45%). These thresholds have been largely frozen until April 2028, meaning more people are gradually pulled into higher bands.",
  },
  {
    question: "How does income tax differ in Scotland compared to the rest of the UK?",
    answer:
      "Scotland sets its own income tax rates and bands via the Scottish Parliament. For 2024-25, Scottish rates include a Starter Rate (19% on £12,571–£14,876), a Basic Rate (20%), an Intermediate Rate (21%), a Higher Rate (42% on earnings between £43,663 and £75,000), and a Top Rate (47% above £125,140. Unlike the rest of the UK, Scotland has no additional 45% rate.",
  },
  {
    question: "What is the personal allowance and how does the tapering rule work?",
    answer:
      "The personal allowance is the amount of income you can earn tax-free (£12,570 in 2024-25). It reduces by £1 for every £2 of income above £100,000, disappearing entirely above £125,140. This makes the effective marginal tax rate 60% in the £100,000–£125,140 range — the highest in the UK tax system.",
  },
  {
    question: "Does National Insurance contribute to my income tax calculation?",
    answer:
      "National Insurance Contributions (NICs) are a separate levy, not part of income tax. They are calculated on top of your gross income and fund state benefits. Employees pay 8% on earnings between £12,571 and £50,270, then 2% above that. This calculator focuses on income tax specifically; use our Take-Home Pay Calculator to see both NICs and tax combined.",
  },
];

export default function IncomeTaxCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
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
      <CalculatorSchemaMarkup
        metadata={{
          name: "UK Income Tax Calculator",
          description: "Calculate your UK income tax by band. See exactly what you pay in basic, higher, and additional rate tax.",
          url: "/tools/uk/income-tax-calculator",
          category: "UK Tax",
        }}
      />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Income Tax Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See exactly how much income tax you pay on your salary. Band-by-band breakdown for England & Wales, Scotland, and Northern Ireland — 2024-25 rates.
      </p>
      <div className="mb-16">
        <UkIncomeTaxCalculator />
      </div>
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-primary mb-6">
          Frequently Asked Questions
        </h2>
        <div className="flex flex-col gap-6">
          {faqItems.map((item, i) => (
            <div key={i} className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-primary">{item.question}</h3>
              <p className="text-sm text-secondary leading-relaxed">{item.answer}</p>
              {i < faqItems.length - 1 && (
                <div className="border-t border-primary/10 mt-2" />
              )}
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="font-serif text-2xl text-primary mb-6">Related Calculators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "National Insurance Calculator", slug: "national-insurance-calculator" },
            { name: "Salary Calculator", slug: "salary-calculator" },
          ].map((tool) => (
            <a
              key={tool.slug}
              href={`/tools/uk/${tool.slug}`}
              className="group block bg-surface rounded-card border border-primary/20 p-5 no-underline transition-all duration-200 hover:border-primary/40 hover:shadow-card"
            >
              <h3 className="font-sans font-semibold text-base text-primary leading-snug mb-1">
                {tool.name}
              </h3>
              <p className="text-xs text-secondary">→ Explore</p>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}