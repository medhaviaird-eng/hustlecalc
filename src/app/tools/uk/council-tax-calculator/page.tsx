import type { Metadata } from "next";
import { UkCouncilTaxCalculator } from "@/components/calculators/UkCouncilTaxCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Council Tax Calculator — GrindStack",
  description: "Estimate your council tax bill by band. Shows annual, monthly, and weekly costs with the 25% single person discount.",
};

export default function CouncilTaxPage() {
  const faqItems = [
    {
      question: "How are UK properties assigned to Council Tax bands?",
      answer:
        "Council Tax bands A to H are based on the assessed value of your property as of 1 April 1991 in England and 1 April 2003 in Wales. Bands range from Band A (lowest value, up to £40,000) to Band H (over £320,000). Scotland uses bands A to H with different thresholds.",
    },
    {
      question: "Am I entitled to the 25% single person discount?",
      answer:
        "If only one adult aged 18 or over lives in your property, you are entitled to a 25% reduction on your Council Tax bill. Adults with severe mental impairment and full-time students are not counted, which can also qualify the household for the discount.",
    },
    {
      question: "Can I challenge my Council Tax band if I think it is too high?",
      answer:
        "Yes. You can appeal to the Valuation Tribunal for England (or the corresponding body in Scotland and Wales) if you believe your property is in the wrong band. You will need to provide evidence such as comparable sales in 1991. The check is free and does not affect your current bill during the process.",
    },
    {
      question: "What happens if I cannot pay my Council Tax?",
      answer:
        "If you struggle to pay, contact your council immediately — they have a duty to help you set up an affordable payment plan. Failure to pay can result in a Magisterial court summons, attachment to benefits, or bailiff action. Individuals on a low income may qualify for Council Tax Reduction.",
    },
  ];

  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Council Tax Calculator", description: "Estimate your council tax bill by band. Shows annual, monthly, and weekly costs with the 25% single person discount.", url: "/tools/uk/council-tax-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Council Tax Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Estimate your council tax bill by band. Shows all bands for comparison and the 25% single occupier discount.
      </p>
      <div className="mb-16"><UkCouncilTaxCalculator /></div>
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
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "Salary Calculator", slug: "salary-calculator" },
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
