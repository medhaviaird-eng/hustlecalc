import type { Metadata } from "next";
import { UkPensionWithdrawalCalculator } from "@/components/calculators/UkPensionWithdrawalCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Pension Withdrawal Calculator — GrindStack",
  description:
    "Compare flexible drawdown vs annuity purchase for your UK pension. See tax implications, project your fund value, and plan retirement income with real 2026-27 UK data.",
};

export default function PensionWithdrawalPage() {
  const faqItems = [
    {
      question: "When can I access my UK pension?",
      answer:
        "The minimum pension access age is currently 55, rising to 57 from 6 April 2028. This applies to most defined contribution (money purchase) pension schemes in the UK.",
    },
    {
      question: "How much of my pension can I take tax-free?",
      answer:
        "The first 25% of your pension fund can be taken as a tax-free lump sum (Pension Commencement Lump Sum). For a £300,000 pension, this means £75,000 is tax-free. The remaining 75% is taxed as income when withdrawn.",
    },
    {
      question: "What is flexible drawdown?",
      answer:
        "Flexible drawdown (also called flexi-access drawdown) allows you to keep your pension fund invested and withdraw money as and when you need it. Your remaining fund continues to grow (or shrink) based on investment performance. There is no cap on withdrawals, but all withdrawals (except the 25% PCLS) are taxed as income.",
    },
    {
      question: "What is an annuity and is it better than drawdown?",
      answer:
        "An annuity is an insurance product that converts your pension fund into a guaranteed income for life. You give up access to your fund in exchange for certainty of income. Annuity rates depend on your age, health, and whether you choose a single or joint life product. Drawdown offers flexibility but investment risk; annuities offer certainty but no flexibility.",
    },
    {
      question: "How is my pension taxed when I withdraw?",
      answer:
        "Pension withdrawals are added to your other income (e.g., State Pension, employment income) and taxed at the marginal rate. The first £12,570 is tax-free (Personal Allowance). Income above this is taxed at 20% (Basic), 40% (Higher), or 45% (Additional) depending on the total.",
    },
    {
      question: "Does the State Pension affect my pension withdrawal tax?",
      answer:
        "Yes. The State Pension counts as income for tax purposes. When combined with your private pension withdrawals, it can push you into a higher tax bracket. The good news is the Personal Allowance is offset first against the State Pension, so only withdrawals above £12,570/year are taxed.",
    },
    {
      question: "What is UFPLS (Uncrystallised Funds Pension Lump Sum)?",
      answer:
        "UFPLS allows you to take a lump sum from your pension where 25% is tax-free and 75% is taxed as income. Unlike drawdown, UFPLS does not need to be set up as a separate arrangement — you can take it from any uncrystallised pension fund. It is useful for one-off large expenses in retirement.",
    },
    {
      question: "What happens to my pension if I die before using it?",
      answer:
        "With flexible drawdown, your remaining pension fund passes to your beneficiaries (spouse, children, etc.) and can be inherited. It will generally be subject to a 25% tax charge if you died before age 75, and potentially income tax if you died after 75. Annuities typically stop paying on death unless you chose a joint-life or guaranteed period product.",
    },
  ];

  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Pension Withdrawal Calculator", description: "Compare flexible drawdown vs annuity purchase for your UK pension. See tax implications, project fund value, and plan retirement income.", url: "/tools/uk/pension-withdrawal-calculator", category: "UK Finance" }} />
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
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Pension Withdrawal Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Compare flexible drawdown vs annuity purchase for your UK pension. See tax implications, project your fund over retirement, and make an informed decision with real 2026-27 UK data.
      </p>
      <div className="mb-16">
        <UkPensionWithdrawalCalculator />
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
            { name: "Salary Sacrifice Optimizer", slug: "salary-sacrifice-optimizer" },
            { name: "State Pension Age Calculator", slug: "state-pension-age-calculator" },
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
          ].map((tool) => (
            <a
              key={tool.slug}
              href={`/tools/uk/${tool.slug}`}
              className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
            >
              <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)] leading-snug mb-1">
                {tool.name}
              </h3>
              <p className="text-xs text-[var(--color-text-secondary)]">Explore</p>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
