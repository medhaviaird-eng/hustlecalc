import type { Metadata } from "next";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";
import { UkTaxCodeChecker } from "@/components/calculators/UkTaxCodeChecker";

export const metadata: Metadata = {
  title: "UK Tax Code Checker — GrindStack",
  description:
    "Decode your UK tax code instantly. Understand what BR, D0, NT, 0T, L, M, and N mean for your PAYE, personal allowance, and how much tax you should pay.",
};

const faqItems = [
  {
    question: "What does my tax code mean?",
    answer:
      "Your tax code is made of a number (multiplied by 10 = your annual tax-free allowance) plus a letter suffix. 'L' means standard personal allowance, 'T' means HMRC is reviewing your code, 'BR' means all income taxed at basic rate with no allowance, 'D0' means higher rate with no allowance, and 'NT' means no tax is taken at all.",
  },
  {
    question: "I have two jobs — what tax code should I have?",
    answer:
      "Your main job should have a standard code like 1257L. Your second job typically uses BR (basic rate, no allowance) or D0 (higher rate, no allowance) so it doesn\'t use up your personal allowance twice. If both jobs use the same code, contact HMRC to have one corrected.",
  },
  {
    question: "What is a T code and should I worry?",
    answer:
      "A T suffix means HMRC is actively reviewing your personal allowance — often because your income is over £100,000, you have complex tax reliefs, or there is an outstanding issue. Tax is withheld at a higher rate pending review. Contact HMRC (0300 200 3310) or log into your personal tax account to resolve it promptly.",
  },
  {
    question: "Why does my code say BR when I earn below £51,810?",
    answer:
      "BR is used when your personal allowance is being used up by another source — another job, a workplace pension, or taxable benefits. It doesn\'t necessarily mean you\'re a higher rate taxpayer. Check your P45 or PAYE notice for the full picture.",
  },
  {
    question: "Can I challenge my tax code?",
    answer:
      "Yes. If you believe your code is wrong, contact HMRC with evidence (P60, payslips, pension details). HMRC can issue a corrected code, and any over/underpayment is usually resolved within the tax year or refunded after the year-end P800 calculation.",
  },
];

export default function TaxCodeCheckerPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Tax Code Checker", description: "Understand what your UK tax code means and how it affects the tax deducted from your salary.", url: "/tools/uk/tax-code-checker", category: "UK Finance" }} />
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
        UK Tax Code Checker
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Enter your tax code to see what it means, how much personal allowance you have, and how much tax you&apos;re estimated to pay. Works for 1257L, BR, D0, D1, 0T, NT, M, N, and T codes.
      </p>

      <div className="mb-16">
        <UkTaxCodeChecker />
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
            { name: "Emergency Tax Calculator", slug: "emergency-tax-calculator" },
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