import type { Metadata } from "next";
import { UkVisaSalaryCalculator } from "@/components/calculators/UkVisaSalaryCalculator";
import { PremiumGate } from "@/components/PremiumGate";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Skilled Worker Visa Salary Calculator — GrindStack",
  description:
    "Check if your job offer meets the UK Skilled Worker visa salary threshold. Enter your SOC code, annual salary, and location to see if you meet the £38,700 (or £33,000 London) requirement.",
};

const faqItems = [
  {
    question: "What is the minimum salary for a Skilled Worker visa?",
    answer:
      "The standard minimum is £38,700 per year (or £33,000 if your job is in London and the going rate is below that). However, the actual requirement is the higher of: £38,700, the going rate for your SOC code, or £23,200 if you are in a shortage occupation. Check your Certificate of Sponsorship (CoS) for the exact requirement.",
  },
  {
    question: "What is a SOC code and where do I find it?",
    answer:
      "SOC (Standard Occupational Classification) codes are 4-digit numbers used by the Home Office to classify your job role. They appear on your Certificate of Sponsorship (CoS) under 'Standard Occupational Classification code'. You can look up your role\'s SOC code on the ONS SOC coding tool or the Home Office shortage occupation list.",
  },
  {
    question: "What are going rates?",
    answer:
      "Going rates are the median salaries for specific job roles, published annually by the Home Office based on ONS ASHE data. If the going rate for your SOC code is above £38,700, you must be paid at least the going rate — even if the standard threshold is lower. Going rates vary significantly: doctors and engineers have higher going rates than retail supervisors.",
  },
  {
    question: "What is a new entrant discount?",
    answer:
      "New entrants (people starting a career in their field, within 2 years of graduating, or under 26 at the time of application) can qualify with 70% of the going rate instead of 100%. This can significantly lower the salary requirement for junior roles. Your CoS will indicate if the new entrant rate applies.",
  },
  {
    question: "What is the financial maintenance requirement?",
    answer:
      "You must show £1,270 held in your bank account (or your sponsor\'s account if they\'ve certified your maintenance on the CoS) for 28 consecutive days before applying. This is separate from the salary requirement. If your sponsor certifies maintenance, you don\'t need to show funds. This amount may be higher if you are applying with dependants.",
  },
  {
    question: "Can my salary be below the threshold if I'm in a shortage occupation?",
    answer:
      "Yes. If your job is on the UK shortage occupation list (published by the MAC), the minimum salary can be 80% of the going rate, which may be below £38,700. However, shortage occupation rates are complex — check your CoS and the Home Office shortage occupation list for your specific role, or consult a regulated immigration adviser.",
  },
];

export default function VisaSalaryCalculatorPage() {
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

      <CalculatorSchemaMarkup metadata={{ name: "UK Visa Salary Calculator", description: "Check if your salary meets the UK Skilled Worker Visa threshold including going rates for your occupation code.", url: "/tools/uk/visa-salary-calculator", category: "UK Finance" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>

      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK Skilled Worker Visa Salary Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Enter your job details to check whether your salary meets the UK Skilled Worker visa requirements. Supports standard threshold (£38,700), London roles (£33,000+), and SOC code going rates from the Home Office.
      </p>

      <div className="mb-16">
        <PremiumGate title="UK Skilled Worker Visa Salary Calculator">
          <UkVisaSalaryCalculator />
        </PremiumGate>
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
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Student Loan Calculator", slug: "student-loan-calculator" },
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