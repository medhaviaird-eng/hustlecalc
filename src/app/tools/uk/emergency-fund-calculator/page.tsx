import type { Metadata } from "next";
import { UkEmergencyFundCalculator } from "@/components/calculators/UkEmergencyFundCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Emergency Fund Calculator — GrindStack",
  description: "See how much you need saved for a financial cushion, how long your current savings would last, and how long it takes to build your target fund.",
};

const faqItems = [
  {
    question: "How much should I save in an emergency fund?",
    answer:
      "A common rule of thumb is three to six months' worth of essential living expenses. If you have a stable job and single income, three months is a starting point. If you are self-employed, have dependants, or work in a volatile industry, aim for six months or more.",
  },
  {
    question: "What expenses should I include when calculating my emergency fund target?",
    answer:
      "Include only essential, fixed costs: rent or mortgage payments, utility bills, groceries, transport to work, insurance, and minimum debt repayments. Exclude discretionary spending such as subscriptions, dining out, and entertainment, as these can be reduced during a crisis.",
  },
  {
    question: "Where should I keep my emergency fund savings?",
    answer:
      "Your emergency fund should be held in an easily accessible, low-risk account — such as a standard savings account or instant-access cash ISA — so you can withdraw funds quickly without penalty. It should not be invested in stocks, shares, or long-term products where your capital is at risk.",
  },
  {
    question: "Should I build an emergency fund before paying off debt?",
    answer:
      "Financial experts generally recommend building a small starter fund (one month's expenses) before aggressively paying off debt, to avoid going into further debt if an emergency arises while you are focused on repayments. After that, you can balance clearing high-interest debt with continuing to grow your fund.",
  },
];

export default function EmergencyFundPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Emergency Fund Calculator", description: "See how much you need saved for a financial cushion, how long your current savings would last, and how long it takes to build your target fund.", url: "/tools/uk/emergency-fund-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Emergency Fund Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See how much you need saved, how long your current savings would last, and how long it takes to build your target emergency fund at your current savings rate.
      </p>
      <div className="mb-16"><UkEmergencyFundCalculator /></div>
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
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Budget Calculator", slug: "budget-calculator" },
            { name: "Cost of Living Calculator", slug: "cost-of-living-calculator" },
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