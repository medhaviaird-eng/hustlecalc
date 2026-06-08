import type { Metadata } from "next";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";
import { UkWeddingBudgetCalculator } from "@/components/calculators/UkWeddingBudgetCalculator";

export const metadata: Metadata = {
  title: "UK Wedding Budget Calculator — GrindStack",
  description: "Estimate your wedding costs based on UK region and guest count. See a detailed breakdown by category, compare costs across regions, and find ways to reduce expenses.",
};

const faqItems = [
  {
    question: "How much does the average wedding cost in the UK?",
    answer:
      "The average wedding cost in the UK in 2024-25 is approximately £20,600 for the core wedding day (excluding honeymoon). Costs vary significantly by region — London averages around £35,000 for a medium-sized wedding, while Northern Ireland averages closer to £18,000 for the same size event.",
  },
  {
    question: "What percentage of my wedding budget should go to the venue?",
    answer:
      "The venue and catering typically accounts for around 42% of your total wedding budget — the single largest expense. This includes the venue hire fee, catering (canapes, wedding breakfast, and evening food), and bar service. Look for all-inclusive venues to potentially reduce this cost.",
  },
  {
    question: "When should I start saving for my wedding?",
    answer:
      "Most couples save for 1-2 years for their wedding. Using this calculator, you can see how much you need to save monthly to reach your target. Starting 2 years ahead gives you more manageable monthly contributions and more time to shop around for suppliers.",
  },
  {
    question: "How can I reduce my wedding costs?",
    answer:
      "Key ways to reduce costs include: choosing a weekday or Sunday wedding (20-30% cheaper), having a winter wedding (January-March is typically 30-40% cheaper), limiting your daytime guest list but having a larger evening reception, choosing an all-inclusive venue, and booking suppliers early for early-bird discounts.",
  },
  {
    question: "Does wedding cost vary significantly by UK region?",
    answer:
      "Yes, dramatically. London is the most expensive region, with average costs roughly double those of Northern Ireland or Wales for the same size wedding. The North of England and Midlands offer good value with competitive supplier pricing. Scotland falls in the middle.",
  },
];

export default function WeddingBudgetPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Wedding Budget Calculator", description: "Plan and budget your UK wedding costs including venue, catering, photography, and hidden costs.", url: "/tools/uk/wedding-budget-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Wedding Budget Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Estimate your wedding costs based on UK region and guest count. See a detailed breakdown by category, compare costs across all regions, and get tips to bring your budget down.
      </p>
      <div className="mb-16"><UkWeddingBudgetCalculator /></div>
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
            { name: "Budget Calculator", slug: "budget-calculator" },
            { name: "Emergency Fund Calculator", slug: "emergency-fund-calculator" },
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
