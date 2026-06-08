import type { Metadata } from "next";
import { CLASS4_NI_BANDS, UK_INCOME_TAX_BANDS } from "@/lib/uk-tax-data";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";
import { UkSideHustleTaxCalculator } from "@/components/calculators/UkSideHustleTaxCalculator";

export const metadata: Metadata = {
  title: "UK Side Hustle Tax Calculator — GrindStack",
  description:
    "Calculate the tax you owe on side hustle income in the UK. Includes the £1,000 trading allowance, Self Assessment registration thresholds, Class 4 National Insurance (Class 2 abolished April 2026), and MTD requirements.",
};

const faqItems = [
  {
    question: "Do I need to register for Self Assessment if I earn money on the side?",
    answer:
      "You must register for Self Assessment if your side income (before the trading allowance or expenses) exceeds £1,000 in a tax year. You should also register if HMRC contacts you directly, or if you have complex tax affairs. Register at gov.uk/self-assessment-tax-returns before 5 October after the end of the tax year.",
  },
  {
    question: "What is the £1,000 trading allowance and how does it work?",
    answer:
      "The trading allowance is a tax-free allowance of £1,000 for individuals with side income. If your total side income is under £1,000, it's entirely tax-free and you don't need to register. If it's above £1,000, you can choose to either deduct the trading allowance OR claim your actual allowable expenses — whichever is higher. You can't do both.",
  },
  {
    question: "What's the difference between Class 2 and Class 4 National Insurance?",
    answer:
      `Class 2 NIC was abolished from April 2026 — self-employed now receive National Insurance credits through their State Pension contributions instead. Class 4 NIC is a percentage-based contribution: ${(CLASS4_NI_BANDS.mainRate * 100).toFixed(0)}% on profits between £${CLASS4_NI_BANDS.lowerProfitLimit.toLocaleString()} and £${CLASS4_NI_BANDS.upperProfitLimit.toLocaleString()}, then ${(CLASS4_NI_BANDS.additionalRate * 100).toFixed(0)}% above that. Class 4 does not count towards State Pension and is deductible against Income Tax.`,
  },
  {
    question: "What counts as allowable business expenses for side hustles?",
    answer:
      "Expenses must be 'wholly and exclusively' for your business. For gig workers (Uber, Deliveroo), this might include phone costs, vehicle expenses (mileage or actual costs), and equipment. For creatives, it might include software subscriptions, hardware, and professional membership fees. You cannot claim expenses that are also used for personal purposes. Keep receipts — HMRC can ask for evidence.",
  },
  {
    question: "What is Making Tax Digital (MTD) and does it apply to side hustles?",
    answer:
      "MTD requires you to keep digital records and submit quarterly summaries to HMRC if you're registered for Self Assessment with annual business income over £10,000. Most accounting software (FreeAgent, QuickBooks, Xero) supports MTD. If your side hustle profits exceed £10,000, you need to sign up for MTD-compatible software. For smaller side incomes, MTD is not yet mandatory but digital record-keeping is still good practice.",
  },
  {
    question: "I'm employed full-time with a side hustle — how is the tax calculated?",
    answer:
      "Your employment income is taxed separately via PAYE, and your side hustle income is taxed through Self Assessment. The side hustle income fills in your marginal rate bands after your employment income — meaning every extra pound of side income is taxed at the same rate as your last £1 of employment income (20%, 40%, or 45%). Your personal allowance is already used by your employment income, so side hustle profit is fully taxable from £1.",
  },
];

export default function SideHustleTaxCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Side Hustle Tax Calculator", description: "Calculate the UK tax implications of earning income from a side hustle including the Trading Allowance and Self Assessment.", url: "/tools/uk/side-hustle-tax-calculator", category: "UK Finance" }} />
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
        UK Side Hustle Tax Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Calculate the tax and National Insurance due on your side hustle income. Includes the £1,000 trading allowance, income tax by marginal rate, Class 4 NIC (Class 2 abolished April 2026), and whether you need to register for Self Assessment or MTD.
      </p>

      <div className="mb-16">
        <UkSideHustleTaxCalculator />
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
            { name: "Self-Employed Tax Calculator", slug: "self-employed-tax-calculator" },
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Sole Trader vs Limited Company", slug: "sole-trader-vs-limited-company-calculator" },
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