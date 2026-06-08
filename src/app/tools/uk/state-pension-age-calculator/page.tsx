import type { Metadata } from "next";
import { UkStatePensionAgeCalculator } from "@/components/calculators/UkStatePensionAgeCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK State Pension Age Calculator — GrindStack",
  description:
    "Find out when you will reach State Pension age based on your date of birth. See your expected State Pension date and how much you will receive per week.",
};

const faqItems = [
  {
    question: "What is the current UK State Pension age?",
    answer:
      "The State Pension age is 66 for those born between 6 October 1954 and 5 April 1960. It rises to 67 for those born between 6 April 1960 and 5 April 1977. The government has announced plans to raise it to 68 between 2044 and 2046, affecting those born after 1977.",
  },
  {
    question: "How much is the full UK State Pension?",
    answer:
      "The full new State Pension is £230.25 per week (2026/27 rate). This is the amount you receive if you have 35 complete National Insurance years. You receive less if you have fewer qualifying years and can get a small amount with as few as 10 years.",
  },
  {
    question: "Can I check my National Insurance record?",
    answer:
      "Yes — log in to your personal tax account on GOV.UK to see your National Insurance record and forecast. This shows how many qualifying years you have and your expected State Pension amount. The link is available at gov.uk/check-national-insurance-record.",
  },
  {
    question: "Does deferring my State Pension increase the amount?",
    answer:
      "Yes. If you delay taking your State Pension, it increases by approximately 1% for every 9 weeks you defer (about 5.5% per year). This is known as 'deferral' and can provide a higher lifelong income. You can also take it early from age 55 if you have a protected right to do so.",
  },
];

export default function StatePensionAgeCalculatorPage() {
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
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK State Pension Age Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Enter your date of birth to find your State Pension age and the date you can start claiming. Also shows your estimated weekly State Pension amount.
      </p>
      <div className="mb-16"><UkStatePensionAgeCalculator /></div>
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
            { name: "State Pension Forecast", slug: "state-pension-forecast-calculator" },
            { name: "National Insurance Calculator", slug: "national-insurance-calculator" },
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
