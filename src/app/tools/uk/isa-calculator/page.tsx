import type { Metadata } from "next";
import { UkIsaCalculator } from "@/components/calculators/UkIsaCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK ISA Calculator — GrindStack",
  description: "Compare growth projections across Cash ISA, Stocks & Shares ISA, and Lifetime ISA. See what compound interest and the LISA bonus could be worth.",
};

const faqItems = [
  {
    question: "What is the ISA contribution limit for 2026/27?",
    answer: "For the 2026/27 tax year (running from 6 April 2026 to 5 April 2027), the overall ISA subscription limit is £20,000. You can split this across any combination of Cash ISA, Stocks & Shares ISA, and Innovative Finance ISA. The Lifetime ISA has a separate, lower limit of £4,000 per year, which counts toward the £20,000 overall limit.",
  },
  {
    question: "How does the Lifetime ISA 25% government bonus work?",
    answer: "The Lifetime ISA (LISA) pays a 25% bonus on your contributions, added by the government. This means for every £4 you save, the government adds £1, up to a maximum bonus of £1,000 per year on £4,000 of contributions. The bonus is paid monthly and stays invested, meaning it compounds over time — a powerful incentive for first-time buyers and under-40s saving for retirement.",
  },
  {
    question: "Which ISA type is best for a first-time buyer versus retirement?",
    answer: "For a first-time buyer saving for a property under £450,000, the Lifetime ISA is typically the best choice due to the 25% government bonus. For long-term retirement saving, a Stocks & Shares ISA inside a pension wrapper often provides better tax efficiency. A Cash ISA is best for short-term emergency funds or when you need easy access and want to avoid investment risk.",
  },
  {
    question: "Are ISA savings interest and investment gains taxed?",
    answer: "No — all ISA savings are completely tax-free. Interest earned in a Cash ISA and capital gains or dividends from a Stocks & Shares ISA are sheltered from Income Tax and Capital Gains Tax. There is no UK tax on ISA withdrawals either. This makes ISAs one of the most tax-efficient savings vehicles available to UK residents.",
  },
];

export default function IsaCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK ISA Calculator", description: "Compare growth projections across Cash ISA, Stocks & Shares ISA, and Lifetime ISA. See compound interest and LISA bonus projections.", url: "/tools/uk/isa-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK ISA Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Compare how your money could grow in a Cash ISA, Stocks & Shares ISA, or Lifetime ISA. See the LISA 25% government bonus in action.
      </p>
      <div className="mb-16"><UkIsaCalculator /></div>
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
            { name: "Savings Interest Tax Calculator", slug: "savings-interest-tax-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Pension Salary Sacrifice Calculator", slug: "pension-salary-sacrifice-calculator" },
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