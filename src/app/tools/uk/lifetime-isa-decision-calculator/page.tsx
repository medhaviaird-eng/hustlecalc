import type { Metadata } from "next";
import { UkLifetimeIsaDecisionCalculator } from "@/components/calculators/UkLifetimeIsaDecisionCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Lifetime ISA (LISA) Decision Calculator — GrindStack",
  description: "Compare using your Lifetime ISA for a first home vs retirement. Calculate the 25% government bonus, withdrawal penalties for non-qualifying use, and LISA vs pension comparison.",
};

const faqItems = [
  {
    question: "What is a Lifetime ISA and how does the 25% bonus work?",
    answer:
      "A Lifetime ISA (LISA) is a savings account for first-time buyers (property under £450,000) or retirement (age 60+). The government adds a 25% bonus on your contributions up to £4,000 per year — that's £1 free for every £4 you save. The bonus is paid monthly and stays invested, compounding over time. You must be under 40 to open one.",
  },
  {
    question: "What is the withdrawal penalty on a LISA?",
    answer:
      "If you withdraw for a non-qualifying purpose (not a first home or retirement at 60+), NS&I charges a 6.25% penalty. This is made up of a 5% charge plus reclaiming the government bonus. So if you have £10,000 in your LISA and withdraw it for a non-qualifying reason, you'd receive around £9,375. The penalty makes it expensive to access LISA funds early.",
  },
  {
    question: "LISA vs pension: which is better for retirement?",
    answer:
      "For retirement, a LISA and pension serve similar tax-free investment purposes but with key differences. A LISA gives an immediate 25% return (the government bonus) but locks money until 60 and is capped at £4,000/year. A pension offers tax relief at your marginal rate (20%, 40%, or 45%) plus employer match, but money is locked until 55–57. For basic-rate taxpayers in good health with a long horizon, the LISA's guaranteed 25% bonus often outperforms a pension's tax relief — but pensions have higher contribution limits.",
  },
  {
    question: "Can I use my LISA for a second home?",
    answer:
      "No, the first home exemption only applies to first-time buyers — you cannot have owned a property anywhere in the world before. The property must also cost £450,000 or less, be purchased with a mortgage, and you must use a solicitor/conveyor. The LISA must also be at least 12 months old at the time of purchase.",
  },
];

export default function LifetimeIsaDecisionPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Lifetime ISA (LISA) Decision Calculator", description: "Compare using your Lifetime ISA for a first home vs retirement. Calculate the 25% government bonus, withdrawal penalties, and LISA vs pension comparison.", url: "/tools/uk/lifetime-isa-decision-calculator", category: "UK Finance" }} />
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
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Lifetime ISA (LISA) Decision Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Decide whether to use your Lifetime ISA for a first home or retirement. See the 25% government bonus in action, compare with pensions, and understand the cost of non-qualifying withdrawals.
      </p>
      <div className="mb-16"><UkLifetimeIsaDecisionCalculator /></div>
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
            { name: "Pension Salary Sacrifice Calculator", slug: "pension-salary-sacrifice-calculator" },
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
