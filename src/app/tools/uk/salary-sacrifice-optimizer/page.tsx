// src/app/tools/uk/salary-sacrifice-optimizer/page.tsx
import type { Metadata } from "next";
import { CHILDCARE_VOUCHER_LIMITS, TAX_FREE_CHILDCARE } from "@/lib/uk-tax-data";
import { UkSalarySacrificeOptimizer } from "@/components/calculators/UkSalarySacrificeOptimizer";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Salary Sacrifice Optimizer — GrindStack",
  description:
    "Compare pension contributions, student loan repayments, and childcare vouchers. See the true net benefit of salary sacrifice schemes and optimize your take-home pay.",
};

const faqItems = [
  {
    question: "What is salary sacrifice and how does it reduce my tax bill?",
    answer:
      "Salary sacrifice means you give up part of your gross salary in exchange for a benefit like pension contributions, childcare vouchers, or cycle-to-work scheme. Because the benefit comes off your gross income, you pay less income tax and National Insurance. For pensions, higher and additional-rate taxpayers get automatic relief at their marginal rate without needing to claim it back.",
  },
  {
    question: "How does pension salary sacrifice affect my student loan repayments?",
    answer:
      "Student loan repayments are calculated as a percentage of your gross income above the threshold. If you sacrifice salary into your pension, your gross income decreases, which may lower your student loan repayments. This is a hidden benefit of pension contributions for those with student loans.",
  },
  {
    question: "Should I use employer childcare vouchers or Tax-Free Childcare?",
    answer:
      `It depends on your tax band and childcare costs. Employer vouchers are tax-free up to £${CHILDCARE_VOUCHER_LIMITS.basic}/week (basic rate), £${CHILDCARE_VOUCHER_LIMITS.higher}/week (higher rate), or £${CHILDCARE_VOUCHER_LIMITS.additional}/week (additional rate). Tax-Free Childcare provides a ${(TAX_FREE_CHILDCARE.bonusRate * 100).toFixed(0)}% top-up on costs up to £${TAX_FREE_CHILDCARE.maxAnnualCostPerChild.toLocaleString()} per child per year. For higher-rate taxpayers with expensive childcare, a combination of both often works best.`,
  },
  {
    question: "Are there downsides to salary sacrifice?",
    answer:
      "Yes. Sacrificing salary reduces your gross pay, which can lower mortgage applications, statutory maternity/paternity pay, and state benefit entitlements based on gross earnings. Your take-home pay after sacrifice must not fall below the National Minimum Wage. There's also the pension annual allowance limit (£60,000, frozen since 2020-21).",
  },
  {
    question: "How is employer NI savings passed to me?",
    answer:
      "When you salary sacrifice, your employer saves employer National Insurance (13.8% on the sacrificed amount). Many employers pass some or all of this saving back to you as a higher employer pension contribution, rather than keeping it as a company saving.",
  },
];

export default function SalarySacrificeOptimizerPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Salary Sacrifice Optimizer", description: "Compare pension contributions, student loan repayments, and childcare vouchers. See the true net benefit of salary sacrifice schemes and optimize your take-home pay.", url: "/tools/uk/salary-sacrifice-optimizer", category: "UK Finance" }} />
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
        Salary Sacrifice Optimizer
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Compare pension contributions, student loan repayments, and childcare vouchers. See the true net benefit of salary sacrifice schemes and optimize your take-home pay.
      </p>
      <div className="mb-16">
        <UkSalarySacrificeOptimizer />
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
            { name: "Pension Salary Sacrifice Calculator", slug: "pension-salary-sacrifice-calculator" },
            { name: "Childcare Voucher Comparison", slug: "childcare-voucher-comparison" },
            { name: "Student Loan Calculator", slug: "student-loan-calculator" },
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
