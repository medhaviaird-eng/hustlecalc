import type { Metadata } from "next";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";
import { UkUniversalCreditCalculator } from "@/components/calculators/UkUniversalCreditCalculator";

export const metadata: Metadata = {
  title: "UK Universal Credit Calculator — GrindStack",
  description:
    "Estimate your UK Universal Credit entitlement based on your household situation, income, children, housing costs, and health conditions. See how the taper affects your payments as earnings increase.",
};

export default function UniversalCreditPage() {
  const faqItems = [
    {
      question: "How is Universal Credit calculated in the UK?",
      answer: "Universal Credit is calculated by adding up all your needs elements (standard allowance, child amounts, housing costs, carer element, health elements) to get a 'total UC before income'. Then your income is applied — first your work allowance (if eligible), then the 55% taper reduces UC for earnings above the work allowance. Other income reduces UC pound-for-pound.",
    },
    {
      question: "Who is eligible for Universal Credit in the UK?",
      answer: "You may be eligible for UC if you are on a low income or out of work, aged 18 or over (with some exceptions for 16-17 year olds), and have less than £16,000 in savings. You must live in the UK and have the right to reside. Couples and single people can both claim. Use this calculator to estimate your entitlement.",
    },
    {
      question: "What is the Universal Credit taper rate?",
      answer: "The UC taper rate is 55%. For every £1 you earn above your work allowance (the amount you can earn without UC being reduced), your UC reduces by 55p. The taper only applies if you have children, a disability or health condition, or caring responsibilities. Without a work allowance, UC reduces pound-for-pound with earnings.",
    },
    {
      question: "What is the Universal Credit work allowance?",
      answer: "The work allowance is £404 per month (2026/27 rates) for those with children, a limited capability for work, or caring responsibilities. This amount is ignored before the taper applies — meaning you can earn up to £404/month and your UC is not reduced by the taper. After the work allowance, the 55% taper kicks in.",
    },
    {
      question: "Does Universal Credit affect Child Benefit?",
      answer: "No, Universal Credit does not affect Child Benefit — they are completely separate benefits. Child Benefit is paid per child and is not means-tested. However, if your income is high enough that your UC entitlement reduces to zero, you may be able to claim Child Benefit through the government's scheme regardless of your UC status.",
    },
    {
      question: "What happens to my UC if I start working more hours?",
      answer: "As your earnings increase, your UC gradually reduces. With the 55% taper, for every £1 you earn above your work allowance, UC reduces by 55p. This means you always keep 45p of every extra £1 you earn (above the work allowance). You never lose all UC instantly — the reduction is gradual until you reach the breakeven point where UC becomes zero.",
    },
    {
      question: "Can I claim Universal Credit if I have savings?",
      answer: "Universal Credit is means-tested on income, not savings directly. However, if you have more than £16,000 in capital or savings, you will not be eligible for UC. Between £6,000 and £16,000, a assumed income (called 'tariff income') of £4.35 per month for every £250 (or part of £250) above £6,000 is added to your income calculation.",
    },
  ];

  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Universal Credit Calculator", description: "Calculate your Universal Credit entitlement including the Standard Allowance, earnings taper, and work allowances.", url: "/tools/uk/universal-credit-calculator", category: "UK Finance" }} />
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
        UK Universal Credit Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Estimate your monthly Universal Credit entitlement based on your household, children, housing costs, health, and income. See how earnings affect the taper and find your breakeven point.
      </p>
      <div className="mb-16">
        <UkUniversalCreditCalculator />
      </div>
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
            { name: "UK Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "UK Budget Calculator", slug: "budget-calculator" },
            { name: "UK Child Benefit Calculator", slug: "child-benefit-tax-calculator" },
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
