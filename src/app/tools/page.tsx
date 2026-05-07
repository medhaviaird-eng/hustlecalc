import type { Metadata } from "next";
import Link from "next/link";

// All 26 calculators across all categories
const allTools = [
  // FIRE & Retirement
  { name: "FIRE Calculator", slug: "fire-calculator", category: "FIRE & Retirement" },
  { name: "Coast FIRE", slug: "coast-fire", category: "FIRE & Retirement" },
  { name: "Barista FIRE", slug: "barista-fire", category: "FIRE & Retirement" },
  { name: "Fat FIRE", slug: "fat-fire", category: "FIRE & Retirement" },
  { name: "Life Expectancy", slug: "life-expectancy", category: "FIRE & Retirement" },
  { name: "How Long Will Money Last", slug: "how-long-will-money-last", category: "FIRE & Retirement" },
  // Income & Freelance
  { name: "Real Hourly Rate", slug: "real-hourly-rate", category: "Income & Freelance" },
  { name: "Side Hustle Profit", slug: "side-hustle-profit", category: "Income & Freelance" },
  { name: "Gig Vehicle Cost", slug: "gig-vehicle-cost", category: "Income & Freelance" },
  { name: "Salary → Hourly", slug: "salary-hourly-converter", category: "Income & Freelance" },
  { name: "Pay Raise Impact", slug: "pay-raise-impact", category: "Income & Freelance" },
  { name: "1099 Tax Calculator", slug: "freelance-tax-calculator", category: "Income & Freelance" },
  // Debt & Loans
  { name: "Debt Snowball vs Avalanche", slug: "debt-snowball-vs-avalanche", category: "Debt & Loans" },
  { name: "Loan Prepayment", slug: "loan-prepayment", category: "Debt & Loans" },
  { name: "PSLF", slug: "pslf", category: "Debt & Loans" },
  { name: "Refinance Breakeven", slug: "refinance-breakeven", category: "Debt & Loans" },
  { name: "HELOC", slug: "heloc", category: "Debt & Loans" },
  // Investments & Risk
  { name: "Investment Risk Profiler", slug: "investment-risk-profiler", category: "Investments & Risk" },
  { name: "Net Worth Benchmark", slug: "net-worth-benchmark", category: "Investments & Risk" },
  { name: "Roth vs Traditional", slug: "roth-vs-traditional", category: "Investments & Risk" },
  { name: "401k Match Maximizer", slug: "401k-match-maximizer", category: "Investments & Risk" },
  { name: "Cost of Living", slug: "cost-of-living", category: "Investments & Risk" },
  // Special Tools
  { name: "Life Energy Calculator", slug: "life-energy-calculator", category: "Special Tools" },
  { name: "Windfall Impact", slug: "windfall-impact", category: "Special Tools" },
  { name: "FIRE Health Insurance", slug: "fire-health-insurance", category: "Special Tools" },
  { name: "FIRE Readiness Quiz", slug: "fire-readiness-quiz", category: "Special Tools" },
];

const categories = [
  "FIRE & Retirement",
  "Income & Freelance",
  "Debt & Loans",
  "Investments & Risk",
  "Special Tools",
];

const categoryColors: Record<string, string> = {
  "FIRE & Retirement": "bg-primary/10 text-primary",
  "Income & Freelance": "bg-accent/30 text-primary",
  "Debt & Loans": "bg-error/10 text-error",
  "Investments & Risk": "bg-success/10 text-success",
  "Special Tools": "bg-primary/10 text-primary",
};

export const metadata: Metadata = {
  title: "All Calculators — GrindStack",
  description:
    "Browse all 26 GrindStack financial calculators across FIRE, income, debt, investing, and more.",
};

export default function AllToolsPage() {
  return (
    <main className="max-w-[960px] mx-auto px-6 py-12">
      {/* Page header */}
      <div className="mb-10">
        <p className="text-xs font-medium text-secondary uppercase tracking-widest mb-3">
          All Calculators
        </p>
        <h1 className="font-serif text-3xl text-primary mb-4">
          Every Tool in One Place
        </h1>
        <p className="text-secondary text-base leading-relaxed max-w-2xl">
          From calculating your FIRE number to understanding your real hourly rate,
          GrindStack has a calculator for every financial decision.
        </p>
      </div>

      {/* Category sections */}
      {categories.map((category) => {
        const tools = allTools.filter((t) => t.category === category);
        return (
          <section key={category} className="mb-12">
            <h2 className="font-serif text-xl text-primary mb-4">{category}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {tools.map((tool) => (
                <Link
                  key={tool.slug}
                  href={`/tools/${tool.slug}`}
                  className="group block bg-surface rounded-card border border-primary/20 p-5 no-underline transition-all duration-200 hover:border-primary/40 hover:shadow-card"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="font-sans font-semibold text-base text-primary group-hover:text-primary leading-snug">
                      {tool.name}
                    </h3>
                    <svg
                      className="flex-shrink-0 mt-0.5 text-secondary group-hover:text-primary transition-colors"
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
                  <span
                    className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full leading-none ${categoryColors[category]}`}
                  >
                    {category}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      {/* Bottom CTA */}
      <div className="mt-8 bg-surface rounded-card border border-primary/20 p-6 text-center">
        <p className="text-secondary text-sm mb-3">Want to learn before you calculate?</p>
        <Link
          href="/guides"
          className="btn-secondary inline-flex items-center gap-2 text-sm"
        >
          Browse All Guides
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M2 7h10M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>
    </main>
  );
}
