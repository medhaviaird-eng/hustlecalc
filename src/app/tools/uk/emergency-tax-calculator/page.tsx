import type { Metadata } from "next";
import { UkEmergencyTaxCalculator } from "@/components/calculators/UkEmergencyTaxCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Emergency Tax Calculator — GrindStack",
  description:
    "Calculate tax under emergency PAYE codes (BR, D0, Week1/Month1). See how much you may be over or under-deducted, and what a P46 reconciliation means for your tax code.",
};

const faqItems = [
  {
    question: "What are emergency tax codes?",
    answer:
      "Emergency tax codes (BR, D0, D1, 0T, NT, or Week1/Month1) are non-cumulative codes used when HMRC hasn\'t sent your employer a proper PAYE code. Your employer doesn\'t track how much you\'ve already earned — each period is taxed as if it\'s your only income. This can result in over or under-deduction.",
  },
  {
    question: "What is Week1/Month1 basis?",
    answer:
      "Week1/Month1 is an emergency tax method where each pay period uses the standard personal allowance (£12,570/yr) and basic rate band (£39,450) as if it\'s your only job. It\'s generally better than BR for starting mid-year because you won\'t overpay tax, but if you had income earlier in the year you may underpay.",
  },
  {
    question: "What is a P46 form and when do I need one?",
    answer:
      "A P46 is completed when you start a new job and don\'t have a P45 from your previous employer. It tells HMRC about your employment history so they can issue a correct cumulative tax code. Without a P46, you\'ll be taxed on an emergency code until HMRC updates your records.",
  },
  {
    question: "Will I get my overpaid tax back automatically?",
    answer:
      "Usually yes. If you overpaid because of an emergency code, HMRC will issue a revised tax code (a 'cumulative' code) or send a P800 tax calculation after the tax year ends, and you\'ll receive a refund. If you underpaid significantly, HMRC may adjust your code to collect the shortfall over the following months.",
  },
  {
    question: "Can I change my emergency tax code myself?",
    answer:
      "You can\'t change it directly, but you can contact HMRC (0300 200 3310) with your employment details and ask them to issue a corrected code. Your employer can also update it once they receive the correct PAYE notification from HMRC. Keep records of your payslips to support any correction.",
  },
];

export default function EmergencyTaxCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Emergency Tax Calculator", description: "Calculate tax under emergency PAYE codes (BR, D0, Week1/Month1). See how much you may be over or under-deducted.", url: "/tools/uk/emergency-tax-calculator", category: "UK Finance" }} />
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
        UK Emergency Tax Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Enter your pay and tax code to see how emergency PAYE codes affect your tax deductions. Compare emergency code deductions against the correct cumulative tax — and estimate your annual over or underpayment.
      </p>

      <div className="mb-16">
        <UkEmergencyTaxCalculator />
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
            { name: "Tax Code Checker", slug: "tax-code-checker" },
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "National Insurance Calculator", slug: "national-insurance-calculator" },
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