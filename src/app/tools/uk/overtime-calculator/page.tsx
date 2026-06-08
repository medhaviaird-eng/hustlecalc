import type { Metadata } from "next";
import { NI_BANDS, EMPLOYER_NI_BANDS } from "@/lib/uk-tax-data";
import { UkOvertimeCalculator } from "@/components/calculators/UkOvertimeCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Overtime Calculator — GrindStack",
  description:
    "Calculate your annual overtime income in the UK. Supports time-and-a-half, double-time, and bank holiday rates. Shows gross income, net after tax, and employer cost.",
};

export default function OvertimeCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Overtime Calculator", description: "Calculate annual overtime income in the UK. Supports time-and-a-half, double-time, and bank holiday rates.", url: "/tools/uk/overtime-calculator", category: "UK Finance" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK Overtime Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See exactly how much overtime is worth each year — and what lands in your pocket after tax and NI. Supports time-and-a-half, double-time, and UK bank holiday rates.
      </p>
      <div className="mb-16">
        <UkOvertimeCalculator />
      </div>

      {/* FAQ */}
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Frequently Asked Questions</h2>
        <div className="flex flex-col gap-4">
          {[
            {
              q: "How many bank holidays are there in the UK?",
              a: "England and Wales have 8 bank holidays per year. Scotland has 9, and Northern Ireland has 10. This calculator defaults to England & Wales rates.",
            },
            {
              q: "What is time-and-a-half in the UK?",
              a: "Time-and-a-half means your overtime pay is 1.5× your normal hourly rate. This is the standard overtime rate for most UK workers, though some employment contracts specify double-time for weekends or bank holidays.",
            },
            {
              q: "Do I pay more tax on overtime?",
              a: "Yes — overtime is added to your regular salary and taxed at your marginal rate (20%, 40%, or 45%). If it pushes you into a higher tax band, that portion is taxed at the higher rate. This calculator accounts for that by showing your net overtime income.",
            },
            {
              q: "What National Insurance do I pay on overtime?",
              a: `Overtime is subject to Class 1 Employee National Insurance. You pay ${(NI_BANDS.rate * 100).toFixed(0)}% on earnings between the Primary Threshold (£${NI_BANDS.primaryThreshold.toLocaleString()}) and the Upper Earnings Limit (£${NI_BANDS.upperEarningsLimit.toLocaleString()}), and ${(NI_BANDS.upperRate * 100).toFixed(0)}% above that. Employer NI also applies at ${(EMPLOYER_NI_BANDS.rate * 100).toFixed(1)}% on earnings above £${EMPLOYER_NI_BANDS.secondaryThreshold.toLocaleString()}.`,
            },
            {
              q: "Can my employer refuse to pay overtime?",
              a: "There is no legal right to overtime pay in the UK unless your contract guarantees it. However, many employers offer voluntary overtime with pay rates defined in the employment contract. Always check your contract terms.",
            },
            {
              q: "Is overtime included in holiday pay?",
              a: "Since April 2020, UK law requires employers to include regular overtime (and commission) when calculating holiday pay under the Working Time Regulations. This covers the basic 5.6 weeks' annual leave.",
            },
          ].map(({ q, a }) => (
            <div
              key={q}
              className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-5 flex flex-col gap-2"
            >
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
            { name: "Salary Calculator", slug: "salary-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Pay Rise Calculator", slug: "pay-rise-calculator" },
            { name: "Bonus Calculator", slug: "bonus-calculator" },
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

      {/* JSON-Ld */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              {
                "@type": "Question",
                name: "How many bank holidays are there in the UK?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "England and Wales have 8 bank holidays per year. Scotland has 9 and Northern Ireland has 10.",
                },
              },
              {
                "@type": "Question",
                name: "Do I pay more tax on overtime?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Overtime is taxed at your marginal rate — if it pushes you into a higher band, that portion is taxed at 40% or 45% instead of 20%.",
                },
              },
              {
                "@type": "Question",
                name: "Can my employer refuse to pay overtime?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "There is no legal right to overtime pay in the UK unless your contract guarantees it. Voluntary overtime rates should be specified in your employment contract.",
                },
              },
              {
                "@type": "Question",
                name: "Is overtime included in holiday pay?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Yes — since April 2020, regular overtime and commission must be included when calculating holiday pay under the Working Time Regulations.",
                },
              },
            ],
          }),
        }}
      />
    </main>
  );
}