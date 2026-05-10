import type { Metadata } from "next";
import { UkChildBenefitCalculator } from "@/components/calculators/UkChildBenefitCalculator";
import { CalculatorSchemaMarkup } from "@/components/structured-data/CalculatorSchemaMarkup";

export const metadata: Metadata = {
  title: "UK Child Benefit Tax Calculator — GrindStack",
  description: "Calculate the HCTC taper on your Child Benefit. See how much is clawed back at your income level and how much you keep each month.",
};

export default function ChildBenefitPage() {
  const faqItems = [
    {
      question: "Who is eligible for Child Benefit in the UK?",
      answer:
        "Anyone responsible for a child under 16 (or under 20 if in approved full-time education or training) qualifies for Child Benefit. It is paid to the main carer — the person who spends the most time caring for the child — not necessarily the highest earner.",
    },
    {
      question: "At what income level does the HCTC taper start?",
      answer:
        "The High Income Child Benefit charge begins when the main earner's adjusted net income exceeds £60,000 per year. The charge increases by 1% for every £200 above this threshold, and the benefit is fully clawed back once income reaches £80,000.",
    },
    {
      question: "Does my partner's income affect my Child Benefit?",
      answer:
        "Yes — only the income of the highest earner in a household is considered for the HCTC calculation. If your partner earns below £60,000 and you earn above it, you will still face the charge even though the combined household income may be lower than a single-earner household at £80,000.",
    },
    {
      question: "Is it still worth claiming Child Benefit even if it is fully taxed away?",
      answer:
        "Yes. Even if the HCTC cancels out the payment entirely, claiming Child Benefit protects your National Insurance record — ensuring you earn qualifying years towards the State Pension. It also maintains access to other benefits and keeps your record active with HMRC.",
    },
  ];

  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Child Benefit Tax Calculator", description: "Calculate the HCTC taper on your Child Benefit. See how much is clawed back at your income level and how much you keep each month.", url: "/tools/uk/child-benefit-tax-calculator", category: "UK Finance" }} />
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
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">UK Child Benefit Tax Calculator</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        Calculate the tax charge on your Child Benefit. The HCTC taper claws back 10% for every £100 of income above £60,000 — fully clawed back above £80,000.
      </p>
      <div className="mb-16"><UkChildBenefitCalculator /></div>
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
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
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
