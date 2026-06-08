import type { Metadata } from "next";
import Link from "next/link";
import { FreelanceTaxCalculator } from "@/components/calculators/FreelanceTaxCalculator";

export const metadata: Metadata = {
  title: "1099 / Freelance Tax Calculator — Quarterly Estimates & Effective Rate",
  description:
    "Estimate your quarterly 1099 tax payments, self-employment tax, and effective tax rate. Includes SE tax calculation, federal bracket estimates, and quarterly payment schedule.",
};

const faqItems = [
  {
    question: "How do I know if I'm a 1099 freelancer vs. W-2 employee?",
    answer:
      "If a client pays you without withholding taxes, you're likely a 1099 contractor. You're responsible for paying both income tax and self-employment tax (Social Security + Medicare). W-2 employees have taxes withheld by their employer and split the Social Security tax 50/50 with their employer — as a 1099 worker, you pay the full 15.3% SE tax yourself.",
  },
  {
    question: "What are quarterly estimated taxes and when are they due?",
    answer:
      "The IRS requires you to pay taxes as you earn income. For freelancers, this means making four estimated tax payments throughout the year: Q1 (April 15), Q2 (June 15), Q3 (September 15), and Q4 (January 15 of the following year). If you owe less than $1,000 in taxes after withholding, you may not need to make quarterly payments.",
  },
  {
    question: "What can I deduct as a freelance business expense?",
    answer:
      "Common deductible expenses include: home office (simplified or regular method), equipment and software, professional development, business travel, marketing, professional services, supplies, and industry-specific costs. The home office deduction requires a dedicated workspace used exclusively for business. Keep receipts and consider talking to a tax professional for your specific situation.",
  },
  {
    question: "How does self-employment tax work?",
    answer:
      "Self-employment tax is 15.3%: 12.4% for Social Security (on the first $168,600 of net earnings in 2024) and 2.9% for Medicare (on all net earnings). The good news: you can deduct half of your SE tax when calculating your adjusted gross income, which reduces your overall tax bill. This calculator shows that deduction and how it affects your effective rate.",
  },
];

const relatedTools = [
  {
    name: "Real Hourly Rate",
    slug: "real-hourly-rate",
    description: "See your true hourly rate after accounting for freelance costs",
  },
  {
    name: "Side Hustle Profit",
    slug: "side-hustle-profit",
    description: "Calculate your net profit from gig work after all costs and taxes",
  },
  {
    name: "Salary → Hourly",
    slug: "salary-hourly-converter",
    description: "Compare your W-2 salary to freelance equivalent income",
  },
  {
    name: "Pay Raise Impact",
    slug: "pay-raise-impact",
    description: "See what a raise actually adds to your monthly take-home pay",
  },
];

export default function FreelanceTaxCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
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
          Income &amp; Freelance
        </span>
      </div>

      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        1099 / Freelance Tax Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Estimate your quarterly tax payments, self-employment tax, and effective tax rate as a
        freelancer or 1099 contractor. Includes the half SE tax deduction and a quarterly payment
        schedule so you never miss a deadline.
      </p>

      <div className="mb-16">
        <FreelanceTaxCalculator />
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
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {relatedTools.map((tool) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
            >
              <div className="flex items-start justify-between gap-3 mb-1.5">
                <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)] leading-snug">
                  {tool.name}
                </h3>
                <svg
                  className="flex-shrink-0 mt-0.5 text-[var(--color-text-secondary)] group-hover:text-[var(--color-primary)] transition-colors"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 8h10M9 4l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">{tool.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
