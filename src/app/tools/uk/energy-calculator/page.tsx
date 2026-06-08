import type { Metadata } from "next";
import { UkEnergyBillsCalculator } from "@/components/calculators/UkEnergyBillsCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";
import { RelatedTools } from "@/components/RelatedTools";

export const metadata: Metadata = {
  title: "UK Energy Bills Calculator — GrindStack",
  description:
    "Track how UK energy price cap changes affect your annual bills. Compare any period from 2019 to present, adjust for your usage, and see the impact on your household budget.",
};

export default function EnergyCalculatorPage() {
  const faqItems = [
    {
      question: "What is the UK energy price cap?",
      answer: "The energy price cap is set by Ofgem (the energy regulator) and limits the amount suppliers can charge per unit of energy. It adjusts quarterly (in January, April, July, and October) based on changes in wholesale energy costs. The cap covers default tariff customers on standard variable rates.",
    },
    {
      question: "Why has the price cap changed so much since 2021?",
      answer: "Global wholesale energy prices surged in 2021-2022 due to reduced gas supply (partly from the Russia-Ukraine conflict), rising demand post-pandemic, and tighter global supply chains. This drove the price cap from around £1,000/year in early 2022 to over £4,000 in early 2023. Prices have since moderated but remain above pre-2021 levels.",
    },
    {
      question: "Does the price cap apply if I'm on a fixed tariff?",
      answer: "No. The price cap only applies to default tariffs (standard variable tariffs). If you're on a fixed-rate tariff, your rates are locked in for the contract period regardless of cap changes. However, when your fixed term ends, you'll move to a default tariff and be subject to the then-current cap.",
    },
    {
      question: "How accurate is this calculator?",
      answer: "This calculator uses Ofgem's published price cap rates. Your actual bill will vary based on your specific supplier, region, meter type, and payment method. The payment method multipliers (direct debit, credit, prepayment) are approximate averages. For exact figures, check your latest bill or your supplier's website.",
    },
    {
      question: "What's the typical household consumption?",
      answer: "Ofgem defines 'typical' domestic consumption as 2,700 kWh/year for electricity and 12,000 kWh/year for gas. However, actual usage varies significantly by household size, property type, insulation, heating system, and usage patterns. Larger homes or homes with electric heating can use 3-4x the typical amounts.",
    },
  ];

  const relatedTools = [
    { name: "Take-Home Pay Calculator", slug: "uk/take-home-pay-calculator", description: "See what you're left with after all deductions" },
    { name: "Budget Calculator", slug: "uk/budget-calculator", description: "Track your monthly income vs expenses" },
    { name: "Cost of Living Calculator", slug: "uk/cost-of-living-calculator", description: "Compare living costs across UK regions" },
  ];

  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Energy Bills Calculator", description: "Track how UK energy price cap changes affect your annual bills. Compare any period from 2019 to present, adjust for your usage.", url: "/tools/uk/energy-calculator", category: "UK Finance" }} />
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
        UK Energy Bills Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Track how UK energy price cap changes affect your annual bills. Compare any period from 2019 to present, adjust for your usage, and see the impact on your household budget.
      </p>
      <div className="mb-16">
        <UkEnergyBillsCalculator />
      </div>
      <RelatedTools tools={relatedTools} />
      <section className="max-w-2xl mt-12 pt-8 border-t border-[var(--color-primary)]/10">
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
    </main>
  );
}
