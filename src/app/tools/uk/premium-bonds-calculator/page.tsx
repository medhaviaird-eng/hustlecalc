import type { Metadata } from "next";
import { UkPremiumBondsCalculator } from "@/components/calculators/UkPremiumBondsCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Premium Bonds Calculator — GrindStack",
  description: "Calculate your odds of winning with NS&I Premium Bonds. See the expected annual prize, monthly win probability, and how it compares to a regular savings account.",
};

const faqItems = [
  {
    question: "How do Premium Bonds actually work?",
    answer:
      "NS&I holds a monthly prize draw where each eligible £1 bond is entered. Each bond has an equal chance of winning any prize. The overall prize rate (currently ~4.00%) represents the average return across all bonds — but because prizes are random, you could win more, less, or nothing at all in any given month or year.",
  },
  {
    question: "What are my actual odds of winning with Premium Bonds?",
    answer:
      "Each £1 bond has approximately a 1-in-21,000 chance of winning a prize in any given month. With a £10,000 holding (10,000 bonds), your monthly probability of winning anything is roughly 38%. Your probability of winning the £1 million jackpot with 10,000 bonds in a single month is about 1 in 30,300. The more you hold, the higher your chances of winning something.",
  },
  {
    question: "Are Premium Bonds better than a savings account?",
    answer:
      "It depends on your priorities. Premium Bonds offer tax-free prizes (valuable for higher-rate taxpayers) but no guaranteed interest. A savings account offers a guaranteed (though taxable) return. Over the long run, with a 4.00% prize rate, Premium Bonds historically outperform many savings accounts for basic-rate taxpayers — but there are no guarantees. The key advantage is that prizes are completely tax-free, whereas savings interest counts as income.",
  },
  {
    question: "How much can you hold in Premium Bonds?",
    answer:
      "The minimum holding is £25 (one bond) and the maximum is £50,000 per person. You must be aged 16 or over to buy Premium Bonds. The limits are set by the UK government and NS&I periodically reviews them.",
  },
];

export default function PremiumBondsPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Premium Bonds Calculator", description: "Calculate your odds of winning with NS&I Premium Bonds. See expected annual prize, monthly win probability, and comparison to regular savings.", url: "/tools/uk/premium-bonds-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Premium Bonds Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Calculate your expected returns from NS&I Premium Bonds. See how your odds of winning compare to a regular savings account at the same rate — all prizes are tax-free.
      </p>
      <div className="mb-16"><UkPremiumBondsCalculator /></div>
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
            { name: "ISA Calculator", slug: "isa-calculator" },
            { name: "Savings Account Comparison", slug: "savings-account-comparison" },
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
