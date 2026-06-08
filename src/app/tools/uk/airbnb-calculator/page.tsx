import type { Metadata } from "next";
import { UkAirbnbCalculator } from "@/components/calculators/UkAirbnbCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "Airbnb Calculator (UK) — GrindStack",
  description:
    "Calculate whether short-letting your property via Airbnb makes financial sense. Compare gross and net yield against long-let rent, with FHL vs. standard trading tax treatment explained.",
};

export default function AirbnbCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Airbnb Calculator", description: "Calculate whether short-letting your property via Airbnb makes financial sense. Compare gross and net yield against long-let rent.", url: "/tools/uk/airbnb-calculator", category: "UK Finance" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        Airbnb Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Is short-letting worth it? See your net income after management fees, cleaning, voids, and fixed costs — and how it compares to a traditional Assured Shorthold Tenancy (AST).
      </p>
      <div className="mb-16">
        <UkAirbnbCalculator />
      </div>

      {/* FAQ */}
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Frequently Asked Questions</h2>
        <div className="flex flex-col gap-4">
          {[
            {
              q: "What is a Furnished Holiday Let (FHL)?",
              a: "FHL is a special tax status for properties let furnished and available for short-term guests. It qualifies for different tax treatment — including capital allowances on furniture and equipment — but mortgage interest relief has been restricted since April 2020.",
            },
            {
              q: "What is the main advantage of FHL over a standard AST?",
              a: "FHL qualifies for plant & machinery capital allowances, which can reduce your tax bill. It also allows losses to be offset against other income. However, the property must meet availability and letting pattern tests.",
            },
            {
              q: "How do occupancy rates vary by UK city?",
              a: "London typically sees 65–70% occupancy at realistic market rates. Edinburgh benefits hugely from the August festival (70–75%). Historic cities like Bath and Oxford command premium short-let rates but slightly lower occupancy.",
            },
            {
              q: "What costs does the calculator include?",
              a: "Management fees (typically 15–22%), cleaning between guests, council tax, insurance, and maintenance. Void nights are implicitly captured via the occupancy rate setting — days not booked generate no income.",
            },
            {
              q: "Do I need planning permission for short-letting?",
              a: "Since 2023, many London boroughs and other local authorities require planning permission for short-term lets exceeding 90 nights per year. You must register with your local authority in Scotland. Always check before listing.",
            },
          ].map(({ q, a }) => (
            <div key={q} className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-5 flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">{q}</h3>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Related calculators */}
      <section>
        <h2 className="font-serif text-xl text-[var(--color-text-primary)] mb-4">Related Calculators</h2>
        <div className="flex flex-wrap gap-3">
          {[
            { name: "Landlord Profit Calculator", slug: "landlord-profit-calculator" },
            { name: "Buy vs. Rent Calculator", slug: "buy-vs-rent-calculator" },
            { name: "Capital Gains Tax Calculator", slug: "capital-gains-tax-calculator" },
            { name: "Self-Employed Tax Calculator", slug: "self-employed-tax-calculator" },
          ].map(({ name, slug }) => (
            <a
              key={slug}
              href={`/tools/uk/${slug}`}
              className="text-sm px-4 py-2 rounded-full border border-[var(--color-primary)]/30 bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-primary)] hover:text-white transition-colors"
            >
              {name}
            </a>
          ))}
        </div>
      </section>

      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              {
                "@type": "Question",
                name: "What is a Furnished Holiday Let (FHL)?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "FHL is a special UK tax status for furnished short-term lets. It qualifies for plant and machinery capital allowances and allows loss offset against other income, but mortgage interest relief is restricted.",
                },
              },
              {
                "@type": "Question",
                name: "What is the main advantage of FHL over a standard AST?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "FHL allows capital allowances on furniture and equipment, reducing tax. The property must meet availability and letting pattern tests to qualify.",
                },
              },
              {
                "@type": "Question",
                name: "How do occupancy rates vary by UK city?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "London typically sees 65-70% occupancy. Edinburgh peaks at 70-75% during the festival. Bath and Oxford command premium rates with 60-68% occupancy.",
                },
              },
              {
                "@type": "Question",
                name: "Do I need planning permission for short-letting?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Many UK councils require planning permission for short lets over 90 nights per year. You must register with your local authority in Scotland. Always check before listing.",
                },
              },
            ],
          }),
        }}
      />
    </main>
  );
}
