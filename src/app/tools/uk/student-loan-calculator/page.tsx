import type { Metadata } from "next";
import { UkStudentLoanCalculator } from "@/components/calculators/UkStudentLoanCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Student Loan Calculator — GrindStack",
  description:
    "Estimate your UK student loan repayments by plan. See how long until your loan is written off, how much you'll repay total, and what a salary rise does to your monthly repayment.",
};

export default function StudentLoanPage() {
  const faqItems = [
    {
      question: "When is my UK student loan written off?",
      answer: "Plan 1 and Plan 2 loans are written off after 25 years. Plan 4 (Scotland) loans are also written off after 25 years. Postgraduate loans are written off after 30 years. If you haven't repaid your loan in full by the write-off date, the remaining balance is cancelled.",
    },
    {
      question: "Does the UK student loan affect my credit score?",
      answer: "Student loans in the UK are not included on your credit report and do not appear on credit checks. They also do not count against credit utilisation. However, student loan repayments reduce your disposable income, which indirectly affects how much mortgage or other credit you can afford.",
    },
    {
      question: "Should I make extra student loan repayments?",
      answer: "For most borrowers, no. Because repayments are contingent on income and the balance is written off after 25–30 years, making extra payments only matters if you expect to repay the full loan before write-off — which typically requires a very high salary. The 'soft' nature of the loan makes overpaying a low-priority use of savings.",
    },
    {
      question: "Do postgraduate loans work the same as Plan 1 and Plan 2?",
      answer: "No. Postgraduate loans (Master's and PhD loans) have different repayment thresholds (starting at £20,000) and interest rates (currently 7.5%). They are repaid concurrently with Plan 1, Plan 2, or Plan 4 loans, and like all UK student loans, are written off after 30 years.",
    },
  ];

  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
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
      <CalculatorSchemaMarkup metadata={{ name: "UK Student Loan Calculator", description: "Estimate your UK student loan repayments by plan. See how long until your loan is written off, how much you'll repay total, and what a salary rise does to your monthly repayment.", url: "/tools/uk/student-loan-calculator", category: "UK Tax" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK Student Loan Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Plan 1, Plan 2, Plan 4, or no loan — see your monthly repayment, total paid, and when (or if) your loan gets written off after 30 years.
      </p>
      <div className="mb-16">
        <UkStudentLoanCalculator />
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
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Salary Calculator", slug: "salary-calculator" },
            { name: "Budget Calculator", slug: "budget-calculator" },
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