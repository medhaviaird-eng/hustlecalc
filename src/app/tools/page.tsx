import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "All Calculators — GrindStack",
  description:
    "Browse all 25 GrindStack financial calculators across FIRE, income, debt, investments, and special tools.",
};

type ToolDef = {
  name: string;
  slug: string;
  category: string;
};

const TOOLS: ToolDef[] = [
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
  { name: "Salary to Hourly", slug: "salary-hourly", category: "Income & Freelance" },
  { name: "Pay Raise Impact", slug: "pay-raise-impact", category: "Income & Freelance" },
  { name: "1099 Tax Calculator", slug: "1099-tax", category: "Income & Freelance" },
  // Debt & Loans
  { name: "Debt Snowball vs Avalanche", slug: "debt-snowball-avalanche", category: "Debt & Loans" },
  { name: "Loan Prepayment", slug: "loan-prepayment", category: "Debt & Loans" },
  { name: "PSLF Forgiveness", slug: "pslf", category: "Debt & Loans" },
  { name: "Refinance Breakeven", slug: "refinance-breakeven", category: "Debt & Loans" },
  { name: "HELOC Calculator", slug: "heloc", category: "Debt & Loans" },
  // Investments & Risk
  { name: "Investment Risk Profiler", slug: "risk-profiler", category: "Investments & Risk" },
  { name: "Net Worth Benchmark", slug: "net-worth-benchmark", category: "Investments & Risk" },
  { name: "Roth vs Traditional", slug: "roth-vs-traditional", category: "Investments & Risk" },
  { name: "401k Match Maximizer", slug: "401k-match", category: "Investments & Risk" },
  { name: "Cost of Living", slug: "cost-of-living", category: "Investments & Risk" },
  // Special Tools
  { name: "Life Energy Calculator", slug: "life-energy", category: "Special Tools" },
  { name: "Windfall Impact", slug: "windfall-impact", category: "Special Tools" },
  { name: "FIRE Health Insurance", slug: "fire-health-insurance", category: "Special Tools" },
  { name: "FIRE Readiness Quiz", slug: "fire-readiness-quiz", category: "Special Tools" },
];

const CATEGORY_ORDER = [
  "FIRE & Retirement",
  "Income & Freelance",
  "Debt & Loans",
  "Investments & Risk",
  "Special Tools",
];

const CATEGORY_BADGE_COLORS: Record<string, string> = {
  "FIRE & Retirement": "bg-primary/10 text-primary",
  "Income & Freelance": "bg-accent/30 text-primary",
  "Debt & Loans": "bg-error/10 text-error",
  "Investments & Risk": "bg-success/10 text-success",
  "Special Tools": "bg-primary/10 text-primary",
};

export default function AllCalculatorsPage() {
  const grouped = CATEGORY_ORDER.map((cat) => ({
    category: cat,
    tools: TOOLS.filter((t) => t.category === cat),
  }));

  return (
    <main className="max-w-[960px] mx-auto px-6 py-12">
      {/* Page header */}
      <div className="mb-10">
        <span className="inline-block text-xs font-semibold tracking-widest uppercase text-secondary mb-3">
          All Tools
        </span>
        <h1 className="font-serif text-4xl text-primary mb-4" style={{ letterSpacing: "-0.02em" }}>
          Every Calculator
        </h1>
        <p className="text-secondary text-base leading-relaxed max-w-xl">
          25 calculators across FIRE, income, debt, and investing — all built to give you clear
          numbers and a concrete next step.
        </p>
      </div>

      {/* Tool grid by category */}
      {grouped.map(({ category, tools }) => (
        <section key={category} className="mb-12">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-secondary mb-4">
            {category}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tools.map((tool) => (
              <Link
                key={tool.slug}
                href={`/tools/${tool.slug}`}
                className="group flex items-center justify-between bg-surface rounded-card border border-primary/20 p-5 no-underline transition-all duration-200 hover:border-primary/40 hover:shadow-card"
              >
                <div>
                  <h3 className="font-medium text-primary text-sm leading-snug mb-2 group-hover:text-primary">
                    {tool.name}
                  </h3>
                  <span
                    className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full leading-none ${CATEGORY_BADGE_COLORS[category]}`}
                  >
                    {category}
                  </span>
                </div>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  className="flex-shrink-0 text-secondary group-hover:text-primary transition-colors"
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
              </Link>
            ))}
          </div>
        </section>
      ))}

      {/* Guides CTA */}
      <div className="mt-4 bg-primary/5 border border-primary/20 rounded-card p-6 flex items-center justify-between gap-4">
        <div>
          <p className="font-medium text-primary text-sm mb-1">Want to go deeper?</p>
          <p className="text-secondary text-sm leading-relaxed">
            Explore GrindStack&apos;s 6 supporting guides covering FIRE, income, debt, and more.
          </p>
        </div>
        <Link
          href="/guides"
          className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-semibold no-underline transition-colors hover:bg-primary/90"
        >
          Browse Guides
        </Link>
      </div>
    </main>
  );
}
