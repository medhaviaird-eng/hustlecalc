import type { Metadata } from "next";
import { UkBuyVsRentCalculator } from "@/components/calculators/UkBuyVsRentCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "Buy vs. Rent Calculator (UK) — GrindStack",
  description:
    "Compare the true 10-year cost of buying vs. renting in the UK. Accounts for mortgage interest, stamp duty, maintenance, property appreciation, and the opportunity cost of your deposit.",
};

export default function BuyVsRentPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Buy vs Rent Calculator", description: "Compare the true 10-year cost of buying vs. renting in the UK. Accounts for mortgage interest, stamp duty, maintenance, property appreciation, and deposit opportunity cost.", url: "/tools/uk/buy-vs-rent-calculator", category: "UK Finance" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        Buy vs. Rent Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Compare the true 10-year cost of buying a home versus renting. Includes mortgage payments, stamp duty, maintenance, property appreciation, and the opportunity cost of your deposit.
      </p>
      <div className="mb-16">
        <UkBuyVsRentCalculator />
      </div>

      {/* FAQ */}
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Frequently Asked Questions</h2>
        <div className="flex flex-col gap-4">
          {[
            {
              q: "What does 'buying wins' mean?",
              a: "It means buying is cheaper than renting over a 10-year period, accounting for all costs. However, this doesn't consider the equity you build — just the pure cash outflow comparison.",
            },
            {
              q: "What is the opportunity cost of the deposit?",
              a: "If you buy, your deposit is tied up in the property. If you rented and invested that money elsewhere, you'd earn investment returns on it. This calculator factors that in so you're comparing like with like.",
            },
            {
              q: "What stamp duty rates are used?",
              a: "The calculator uses standard SDLT rates for England & Wales (2026-27). First-time buyers buying under £625,000 pay no SDLT, but this isn't assumed here since the calculator is general-purpose.",
            },
            {
              q: "How is break-even rent calculated?",
              a: "It's the monthly rent at which the total cost of renting (with inflation) equals the total cost of buying over 10 years. If your actual rent is below this, renting is cheaper per pound.",
            },
            {
              q: "Does the calculator account for selling costs?",
              a: "Not yet — estate agent fees (typically 1–3%), solicitor costs, and capital gains tax on any profit are important factors in the break-even calculation and will be added in a future update.",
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
            { name: "Mortgage Affordability", slug: "mortgage-affordability-calculator" },
            { name: "Rent Affordability", slug: "rent-affordability-calculator" },
            { name: "Airbnb Calculator", slug: "airbnb-calculator" },
            { name: "Landlord Profit Calculator", slug: "landlord-profit-calculator" },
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
                name: "What does 'buying wins' mean in the calculator?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Buying is cheaper than renting over 10 years when all costs are included — mortgage, stamp duty, maintenance, and opportunity cost of deposit. It doesn't account for equity built.",
                },
              },
              {
                "@type": "Question",
                name: "What is the opportunity cost of the deposit?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "The deposit, if invested instead of used for a property purchase, would earn investment returns. This is factored in so the comparison is like-for-like.",
                },
              },
              {
                "@type": "Question",
                name: "What stamp duty rates are used?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Standard SDLT rates for England & Wales (2026-27) are used. First-time buyer relief is not assumed by default.",
                },
              },
              {
                "@type": "Question",
                name: "How is the break-even rent calculated?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Break-even rent is the monthly rent at which total 10-year renting costs equal total 10-year buying costs, including inflation.",
                },
              },
            ],
          }),
        }}
      />
    </main>
  );
}
