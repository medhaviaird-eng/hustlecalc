import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "UK Salary & Tax Calculators — GrindStack",
  description:
    "Calculate your UK take-home pay, income tax, National Insurance, student loan repayments, pension contributions, and more. Built for UK workers, freelancers, and families.",
};

const categories = [
  {
    name: "Income & Tax",
    emoji: "💷",
    tools: [
      { name: "Salary Calculator", slug: "salary-calculator", desc: "See your exact monthly take-home from any gross salary" },
      { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator", desc: "Detailed breakdown: income tax, NI, student loan, pension" },
      { name: "Income Tax Calculator", slug: "income-tax-calculator", desc: "UK income tax by band — England, Scotland, Wales, NI" },
      { name: "National Insurance Calculator", slug: "national-insurance-calculator", desc: "Employee NI contributions explained" },
      { name: "Tax Code Checker", slug: "tax-code-checker", desc: "Understand what your tax code means and if it's correct" },
      { name: "Emergency Tax Calculator", slug: "emergency-tax-calculator", desc: "What you're taxed at if you've started a new job mid-year" },
      { name: "Salary & Hourly Calculator", slug: "salary-hourly-calculator", desc: "Convert salary to hourly rate and see your exact take-home pay" },
    ],
  },
  {
    name: "Student Loans & Debt",
    emoji: "🎓",
    tools: [
      { name: "Student Loan Calculator", slug: "student-loan-calculator", desc: "Repayment timeline and total cost by Plan 1, 2, or 4" },
      { name: "Loan Calculator", slug: "loan-calculator", desc: "Monthly payments and total interest on any UK loan" },
      { name: "Affordability Calculator", slug: "affordability-calculator", desc: "How much you can borrow based on your income" },
      { name: "Credit Card Payoff Calculator", slug: "credit-card-payoff-calculator", desc: "Snowball vs. avalanche — which saves you more?" },
      { name: "Debt Payoff Calculator", slug: "debt-payoff-calculator", desc: "Calculate the fastest way to become debt-free with snowball or avalanche method" },
      { name: "Debt Calculator", slug: "debt-calculator", desc: "Multiple debts, priority order, and payoff timeline" },
    ],
  },
  {
    name: "Employment & Raises",
    emoji: "📈",
    tools: [
      { name: "Pay Rise Calculator", slug: "pay-rise-calculator", desc: "See exactly how much a raise adds to your monthly pay" },
      { name: "Bonus Calculator", slug: "bonus-calculator", desc: "Net bonus after tax and NI — and what employers pay" },
      { name: "Overtime Calculator", slug: "overtime-calculator", desc: "Time-and-a-half, double-time, and annual overtime value" },
    ],
  },
  {
    name: "Pensions & Savings",
    emoji: "🏦",
    tools: [
      { name: "Pension Salary Sacrifice Calculator", slug: "pension-salary-sacrifice-calculator", desc: "Salary sacrifice vs. relief at source — what saves you more?" },
      { name: "ISA Calculator", slug: "isa-calculator", desc: "Growth projections across Cash, Stocks & Shares, and Lifetime ISA" },
      { name: "Savings Account Comparison", slug: "savings-account-comparison", desc: "Compare easy access, fixed rate, and ISA accounts" },
      { name: "Savings Interest Tax Calculator", slug: "savings-interest-tax-calculator", desc: "Check if your savings interest exceeds your PSA" },
      { name: "Emergency Fund Calculator", slug: "emergency-fund-calculator", desc: "How much to save based on your monthly burn rate" },
      { name: "National Insurance Credits Calculator", slug: "national-insurance-credits-calculator", desc: "Check your NI record for gaps and see how to fill them" },
      { name: "State Pension Age Calculator", slug: "state-pension-age-calculator", desc: "Find out when you'll reach State Pension age" },
      { name: "State Pension Forecast Calculator", slug: "state-pension-forecast-calculator", desc: "Estimate your future State Pension amount" },
    ],
  },
  {
    name: "Inflation & Purchasing Power",
    emoji: "📊",
    tools: [
      { name: "Inflation Calculator", slug: "inflation-calculator", desc: "See how inflation erodes your purchasing power over time" },
    ],
  },
  {
    name: "Property & Mortgage",
    emoji: "🏠",
    tools: [
      { name: "Mortgage Affordability Calculator", slug: "mortgage-affordability-calculator", desc: "How much mortgage can you get based on income?" },
      { name: "Rent Affordability Calculator", slug: "rent-affordability-calculator", desc: "What rent is safe at your salary level" },
      { name: "Buy vs. Rent Calculator", slug: "buy-vs-rent-calculator", desc: "Compare 10-year total cost of buying vs. renting" },
      { name: "Car Finance Calculator", slug: "car-finance-calculator", desc: "HP, PCP, and lease — true cost comparison" },
      { name: "Mortgage Overpayment Calculator", slug: "mortgage-overpayment-calculator", desc: "See interest savings from overpaying your mortgage" },
      { name: "Stamp Duty Calculator", slug: "stamp-duty-calculator", desc: "Calculate SDLT on property purchases in England and Northern Ireland" },
    ],
  },
  {
    name: "Self-Employment",
    emoji: "💼",
    tools: [
      { name: "Self-Employed Tax Calculator", slug: "self-employed-tax-calculator", desc: "Class 2 + Class 4 NIC, income tax, and quarterly payments" },
      { name: "Sole Trader vs. Limited Company", slug: "sole-trader-vs-limited-company-calculator", desc: "Which structure saves you more in taxes?" },
      { name: "Dividend Tax Calculator", slug: "dividend-tax-calculator", desc: "Dividend tax with the £500 allowance and rates" },
      { name: "Side Hustle Tax Calculator", slug: "side-hustle-tax-calculator", desc: "Extra income from gig work — what do you owe?" },
      { name: "Capital Gains Tax Calculator", slug: "capital-gains-tax-calculator", desc: "CGT on assets, property, and the annual exemption" },
      { name: "Capital Gains Loss Carryforward", slug: "capital-gains-loss-carryforward-calculator", desc: "Offset gains with carried-forward losses from previous years" },
      { name: "VAT Calculator", slug: "vat-calculator", desc: "Add or remove VAT and see your VAT liability" },
    ],
  },
  {
    name: "Property Investment",
    emoji: "🔑",
    tools: [
      { name: "Landlord Profit Calculator", slug: "landlord-profit-calculator", desc: "Rental income after mortgage, tax, and costs" },
      { name: "Airbnb Calculator", slug: "airbnb-calculator", desc: "Short-let revenue vs. long-let with tax treatment" },
    ],
  },
  {
    name: "Family & Benefits",
    emoji: "👨‍👩‍👧",
    tools: [
      { name: "Child Benefit Tax Calculator", slug: "child-benefit-tax-calculator", desc: "HCTC taper — are you losing child benefit to tax?" },
      { name: "Child Benefit Calculator", slug: "child-benefit-calculator", desc: "Calculate child benefit amounts and impact on your household income" },
      { name: "Tax Credit Checker", slug: "tax-credit-checker", desc: "Working Tax Credit and Child Tax Credit estimates" },
      { name: "Marriage Allowance Calculator", slug: "marriage-allowance-calculator", desc: "Transfer £1,260 of PA between spouses — who benefits?" },
      { name: "Maternity Pay Calculator", slug: "maternity-pay-calculator", desc: "SMP: 6 weeks at 90% + 33 weeks at £194.32/week" },
      { name: "Childcare Cost Calculator", slug: "childcare-cost-calculator", desc: "Tax-free childcare, 30 hours, and nursery costs" },
    ],
  },
  {
    name: "Estate & Legacy",
    emoji: "🏛️",
    tools: [
      { name: "Inheritance Tax Calculator", slug: "inheritance-tax-calculator", desc: "Estimate IHT liability with nil-rate band and tapered gifts" },
    ],
  },
  {
    name: "Everyday",
    emoji: "🧮",
    tools: [
      { name: "Energy Bills Calculator", slug: "energy-bills-calculator", desc: "Track UK energy price cap changes from 2019 to now" },
      { name: "Energy Calculator", slug: "energy-calculator", desc: "Compare energy tariffs and see potential savings" },
      { name: "Budget Calculator", slug: "budget-calculator", desc: "50/30/20 and zero-based budgeting tracker" },
      { name: "Cost of Living Calculator", slug: "cost-of-living-calculator", desc: "Compare purchasing power between UK regions" },
      { name: "Council Tax Calculator", slug: "council-tax-calculator", desc: "Estimate your council tax band and bills" },
      { name: "Subscription Calculator", slug: "subscription-calculator", desc: "Find your hidden monthly subscription spend" },
      { name: "Visa Salary Calculator", slug: "visa-salary-calculator", desc: "Skilled Worker visa financial requirement checks" },
      { name: "Remittance Calculator", slug: "remittance-calculator", desc: "Cost of sending money abroad — transfer fees vs. mid-market" },
      { name: "Crypto Tax Calculator", slug: "crypto-tax-calculator", desc: "UK crypto CGT and income tax obligations" },
    ],
  },
];

export default function UkHubPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      {/* UK badge */}
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>

      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK Calculators
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-12">
        Accurate UK salary, tax, and financial calculators — built for the UK tax system. No guessing, no US-centric assumptions. See exactly what hits your bank account each month.
      </p>

      {/* UK-specific disclaimer */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-4 mb-12 max-w-2xl">
        <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
          <strong className="text-[var(--color-primary)]">UK tax year 2026–27:</strong> England, Scotland, Wales, and Northern Ireland have different income tax bands. These calculators default to England & Wales. Select your country in each calculator for accurate results.
        </p>
      </div>

      {/* Category grid */}
      <div className="flex flex-col gap-6 md:gap-12">
        {categories.map((category) => (
          <section key={category.name}>
            <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-5 flex items-center gap-2">
              <span>{category.emoji}</span>
              {category.name}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {category.tools.map((tool) => (
                <Link
                  key={tool.slug}
                  href={`/tools/uk/${tool.slug}`}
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
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">{tool.desc}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Coming soon teaser */}
      <div className="mt-16 bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-6 text-center">
        <p className="text-sm text-[var(--color-primary)] font-medium mb-1">More UK calculators coming</p>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Mortgage overpayment, pension drawdown, child benefit taper, and more — all built into the same clean interface.
        </p>
      </div>
    </main>
  );
}