import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Net Worth Benchmarks 2026 — Where Should You Be by Age?",
  description:
    "A comprehensive guide to net worth benchmarks by age. Learn what net worth means, how you compare to peers, and proven strategies to build wealth at every stage of your career.",
};

const faqItems = [
  {
    question: "What is a good net worth by age?",
    answer:
      "There's no single 'good' net worth — it depends on your income, family size, cost of living, and life goals. However, the commonly cited benchmarks from the Survey of Consumer Finances suggest median net worth for a 30-year-old is around $60,000 and for a 45-year-old around $230,000. Use these as directional guides, not rigid targets.",
  },
  {
    question: "How is net worth different from income?",
    answer:
      "Income is money flowing in — your salary, side earnings, or investment dividends. Net worth is the accumulated result of what you've saved and invested over your lifetime, minus what you owe. Someone with a high income can have a low net worth if they spend everything; conversely, someone with a moderate income can accumulate significant net worth through consistent saving and investing.",
  },
  {
    question: "Should I include my home in my net worth?",
    answer:
      "Yes, home equity should be included in comprehensive net worth calculations. However, for FIRE planning specifically, many people distinguish between 'liquid net worth' (excluding home equity) and 'total net worth'. Liquid net worth is more relevant for early retirement planning since your home doesn't generate income unless you sell or borrow against it.",
  },
  {
    question: "How long does it take to build meaningful net worth?",
    answer:
      "The wealthiest decades typically come in the final 15-20 years of a career, once high-income years overlap with decades of compound growth. But the foundation is laid in your 20s and 30s by maintaining a high savings rate, avoiding lifestyle inflation, and staying invested through market cycles. The math of compound growth is unforgiving of late starts.",
  },
  {
    question: "What's the fastest way to increase net worth?",
    answer:
      "The fastest leverage points are: 1) increase your income through career moves or skill development, 2) reduce major expenses (housing, transportation) which have outsized effects on savings rate, 3) pay off high-interest debt which provides a guaranteed 'return', and 4) invest consistently in low-cost index funds. The combination of higher income and lower expenses multiplies your investment capacity.",
  },
];

const relatedTools = [
  {
    name: "Net Worth Benchmark Calculator",
    slug: "net-worth-benchmark",
    description: "Calculate your net worth and compare it to peers",
  },
  {
    name: "Investment Risk Profiler",
    slug: "investment-risk-profiler",
    description: "Find your ideal portfolio allocation",
  },
  {
    name: "FIRE Calculator",
    slug: "fire",
    description: "Calculate your FIRE number and timeline",
  },
];

const benchmarkData = [
  { ageRange: "25–29", p25: "$8K", median: "$25K", p75: "$50K" },
  { ageRange: "30–34", p25: "$27K", median: "$60K", p75: "$120K" },
  { ageRange: "35–39", p25: "$55K", median: "$120K", p75: "$240K" },
  { ageRange: "40–44", p25: "$80K", median: "$180K", p75: "$380K" },
  { ageRange: "45–49", p25: "$100K", median: "$230K", p75: "$500K" },
  { ageRange: "50–54", p25: "$120K", median: "$280K", p75: "$600K" },
  { ageRange: "55+",   p25: "$150K", median: "$350K", p75: "$750K" },
];

export default function NetWorthBenchmarksGuidePage() {
  return (
    <main className="max-w-[960px] mx-auto px-6 py-12">
      {/* FAQ schema */}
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

      {/* Breadcrumb */}
      <nav className="text-xs text-[var(--color-text-secondary)] mb-6" aria-label="Breadcrumb">
        <ol className="flex items-center gap-1.5">
          <li><Link href="/" className="hover:text-[var(--color-text-primary)] transition-colors">GrindStack</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href="/guides" className="hover:text-[var(--color-text-primary)] transition-colors">Guides</Link></li>
          <li aria-hidden="true">/</li>
          <li className="text-[var(--color-text-primary)]">Net Worth Benchmarks 2026</li>
        </ol>
      </nav>

      {/* Category + meta */}
      <div className="flex items-center gap-3 mb-4">
        <span className="text-xs font-medium text-[var(--color-text-primary)] bg-[var(--color-primary)]/10 px-2 py-0.5 rounded-full leading-none">
          Investments &amp; Risk
        </span>
        <span className="text-xs text-[var(--color-text-secondary)]">Updated May 2026</span>
      </div>

      {/* Title */}
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-6 leading-tight">
        Net Worth Benchmarks 2026
      </h1>

      {/* Intro */}
      <p className="text-[var(--color-text-secondary)] text-lg leading-relaxed mb-10 max-w-2xl">
        Net worth is the single most complete measure of your financial health. Not your salary,
        not your credit score — your net worth. This guide explains what it is, where you should
        be by age, and how to build it faster.
      </p>

      {/* ── SECTION 1 ─────────────────────────────────────── */}
      <section className="mb-12 max-w-2xl">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          What is net worth and why does it matter?
        </h2>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          Net worth is simple in theory: everything you own minus everything you owe. It's your
          financial balance sheet — the bottom line of your financial life.
        </p>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          Unlike income, which tells you how much flows through your life, net worth tells you
          how much you've actually accumulated. Two people earning $100,000/year can have net
          worths that differ by $500,000 — depending on savings rates, investment returns, debt
          levels, and time in the market.
        </p>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          Net worth matters for several reasons:
        </p>
        <ul className="list-disc pl-6 flex flex-col gap-2 text-[var(--color-text-secondary)] text-base mb-4">
          <li><strong className="font-medium text-[var(--color-text-primary)]">Financial independence</strong> — Your net worth determines when you can stop working. At a 4% withdrawal rate, every $100,000 in net worth supports $4,000/year in spending.</li>
          <li><strong className="font-medium text-[var(--color-text-primary)]">Resilience</strong> — A high net worth acts as a buffer against job loss, medical emergencies, and economic downturns.</li>
          <li><strong className="font-medium text-[var(--color-text-primary)]">Freedom of choice</strong> — Wealth gives you options: a career change, early retirement, starting a business, or simply saying no to things that don't align with your values.</li>
        </ul>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed">
          Your net worth isn't just a number — it's the measure of how far you've moved from
          living paycheck to paycheck toward genuine financial independence.
        </p>
      </section>

      {/* ── SECTION 2: Benchmarks ────────────────────────── */}
      <section className="mb-12 max-w-2xl">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          Net worth by age benchmarks
        </h2>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-6">
          These benchmarks are derived from aggregated consumer financial survey data and represent
          approximate 25th percentile (bottom quartile), median (50th), and 75th percentile
          (top quartile) net worth for each age group. All figures are in today's dollars.
        </p>

        {/* Table */}
        <div className="overflow-x-auto mb-6 rounded-card border border-[var(--color-primary)]/15">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-primary)]/15 bg-[var(--color-primary)]/5">
                <th className="text-left py-3 px-4 text-xs font-semibold text-[var(--color-text-primary)] uppercase tracking-wider">Age Group</th>
                <th className="text-right py-3 px-4 text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">25th %ile</th>
                <th className="text-right py-3 px-4 text-xs font-semibold text-[var(--color-text-primary)] uppercase tracking-wider">Median</th>
                <th className="text-right py-3 px-4 text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">75th %ile</th>
              </tr>
            </thead>
            <tbody>
              {benchmarkData.map((row, i) => (
                <tr key={row.ageRange} className={`border-b border-[var(--color-primary)]/10 ${i % 2 === 0 ? "bg-[var(--color-surface)]" : ""}`}>
                  <td className="py-3 px-4 font-semibold text-[var(--color-text-primary)]">{row.ageRange}</td>
                  <td className="py-3 px-4 text-right text-[var(--color-text-secondary)] tabular-nums">{row.p25}</td>
                  <td className="py-3 px-4 text-right font-semibold text-[var(--color-text-primary)] tabular-nums">{row.median}</td>
                  <td className="py-3 px-4 text-right text-[var(--color-text-secondary)] tabular-nums">{row.p75}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed mb-6">
          Source: Aggregated from Survey of Consumer Finances, Federal Reserve; FDIC National
          Survey of Unbanked and Underbanked Consumers; fintech platform data. Figures rounded
          to nearest $1,000.
        </p>

        {/* How to read */}
        <div className="rounded-card border border-[var(--color-primary)]/15 bg-[var(--color-primary)]/5 p-5 mb-6">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-semibold mb-3">How to read this table</p>
          <div className="flex flex-col gap-2 text-sm">
            <div className="flex items-start gap-2">
              <div className="w-3 h-3 rounded-full bg-[var(--color-text-secondary)]/40 mt-1 flex-shrink-0" />
              <span className="text-[var(--color-text-secondary)]">
                <strong className="text-[var(--color-text-primary)]">25th percentile (bottom quartile):</strong>{" "}
                75% of people your age have more than this. Being below median at a young age
                is common — the key is the trend line.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-3 h-3 rounded-full bg-[var(--color-primary)] mt-1 flex-shrink-0" />
              <span className="text-[var(--color-text-secondary)]">
                <strong className="text-[var(--color-text-primary)]">Median:</strong>{" "}
                Half of people your age have more, half have less. A reasonable target for
                someone on a typical career trajectory.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-3 h-3 rounded-full bg-[var(--color-text-secondary)]/40 mt-1 flex-shrink-0" />
              <span className="text-[var(--color-text-secondary)]">
                <strong className="text-[var(--color-text-primary)]">75th percentile (top quartile):</strong>{" "}
                Among the strongest performers for your age. Typically requires above-average
                savings rate, higher income, or earlier start.
              </span>
            </div>
          </div>
        </div>

        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed">
          Keep in mind: these benchmarks include all homeowners — even those with no mortgage —
          which significantly inflates the median and 75th percentile for older age groups. If
          you're renting in an expensive city, your net worth may look lower than these
          benchmarks suggest, while your actual financial trajectory might be just as strong.
        </p>
      </section>

      {/* ── SECTION 3: How to increase ────────────────────── */}
      <section className="mb-12 max-w-2xl">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          How to increase your net worth
        </h2>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          Building net worth follows a simple formula: earn more than you spend, invest the
          difference, and wait. But the practical application is where most people struggle.
          Here's what actually moves the needle.
        </p>

        <h3 className="font-sans font-semibold text-[var(--color-text-primary)] text-base mb-2 mt-6">
          1. Increase your savings rate
        </h3>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          The single most impactful variable is the percentage of your income you save and
          invest. A household earning $80,000/year saving 10% ($8,000/year) will take
          dramatically longer to build wealth than one saving 30% ($24,000/year). The gap
          compounds over decades — a 20% savings rate at age 25 versus 10% can mean a
          $1,000,000+ difference by retirement.
        </p>

        <h3 className="font-sans font-semibold text-[var(--color-text-primary)] text-base mb-2 mt-6">
          2. Target the biggest expenses
        </h3>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          Housing, transportation, and food make up 60-70% of most budgets. Cutting your rent
          by $400/month or your car payment by $300/month has more impact on your savings
          rate than cutting coffee, subscriptions, and dining out combined. Use the 50/30/20
          framework as a starting point: 50% for needs, 30% for wants, 20% minimum for savings
          and debt payoff.
        </p>

        <h3 className="font-sans font-semibold text-[var(--color-text-primary)] text-base mb-2 mt-6">
          3. Invest consistently, not spectacularly
        </h3>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          Low-cost index funds (like VTI or a total market fund) outperform most actively
          managed portfolios over 20+ year periods, after fees. The key is consistency:
          automating a monthly contribution regardless of market conditions. Dollar-cost
          averaging — investing the same amount every month — removes emotion from the
          equation and ensures you buy more shares when prices are low.
        </p>

        <h3 className="font-sans font-semibold text-[var(--color-text-primary)] text-base mb-2 mt-6">
          4. Pay off high-interest debt first
        </h3>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          Credit card debt at 20%+ APR is effectively a negative investment. Every dollar used
          to pay off a 20% credit card balance gives a guaranteed 20% 'return' — better than
          almost any investment. Use the avalanche method (highest interest rate first) to
          minimize total interest paid, or the snowball method (smallest balance first) for
          psychological wins that keep you motivated.
        </p>

        <h3 className="font-sans font-semibold text-[var(--color-text-primary)] text-base mb-2 mt-6">
          5. Don't ignore tax efficiency
        </h3>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          Tax-advantaged accounts (401k, Roth IRA, HSA) can save you tens of thousands over
          your lifetime compared to investing in taxable brokerage accounts. Prioritize capturing
          your full 401k employer match (it's a 50-100% instant return on your contribution),
          then fund a Roth IRA, then max out your HSA if available.
        </p>
      </section>

      {/* ── SECTION 4: Where should you be ───────────────── */}
      <section className="mb-12 max-w-2xl">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          Where should you be by 40?
        </h2>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          By age 40, the median net worth is approximately $180,000 — but this masks enormous
          variation. Some people at 40 have negative net worth (if they started late or carry
          significant student debt); others have $1M or more.
        </p>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          A more useful question isn't "where am I compared to the median?" but "what will my
          current trajectory produce at retirement?" A 40-year-old saving $1,000/month with
          $100,000 invested at 7% annual returns will have approximately $1.5M by age 60 —
          before any Social Security or pension. That same person with $50,000 saved and no
          ongoing contributions will have roughly $350,000.
        </p>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          The key milestones by age 40 worth aiming for:
        </p>
        <ul className="list-disc pl-6 flex flex-col gap-2 text-[var(--color-text-secondary)] text-base mb-6">
          <li><strong className="font-medium text-[var(--color-text-primary)]">Emergency fund</strong> — At least 3-6 months of expenses in a high-yield savings account, separate from investment accounts.</li>
          <li><strong className="font-medium text-[var(--color-text-primary)]">Retirement investments</strong> — At least 3x your annual income invested in tax-advantaged accounts. For someone earning $80K, that's $240,000.</li>
          <li><strong className="font-medium text-[var(--color-text-primary)]">No high-interest consumer debt</strong> — Credit cards, personal loans, and car loans (beyond a reasonable amount) should be paid off or nearly paid off.</li>
          <li><strong className="font-medium text-[var(--color-text-primary)]">Progress trajectory</strong> — If you're currently saving 20%+ of your income, your trajectory matters more than your current balance. Use a compound growth calculator to see where you'll be in 20 years.</li>
        </ul>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed">
          If you're behind the median for your age, don't panic. The median 40-year-old who
          started investing at 25 has had 15 years of compound growth working for them. Someone
          who started at 35 has 25 years — a long enough runway that a high savings rate can
          close much of the gap. Time is still your most powerful asset.
        </p>
      </section>

      {/* ── SECTION 5: Net worth by income ────────────────── */}
      <section className="mb-12 max-w-2xl">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          The wealth multiplier: net worth vs. income
        </h2>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          Another useful lens is your "wealth multiplier" — your net worth expressed as a
          multiple of your annual income. This controls for income differences and gives a
          clearer picture of financial progress.
        </p>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed mb-4">
          A general framework by wealth multiplier:
        </p>
        <ul className="list-disc pl-6 flex flex-col gap-2 text-[var(--color-text-secondary)] text-base mb-4">
          <li><strong className="font-medium text-[var(--color-text-primary)]">0.1x income</strong> — Just starting out. Typical for people in their mid-20s.</li>
          <li><strong className="font-medium text-[var(--color-text-primary)]">0.5x income</strong> — Building momentum. Normal for early career, 2-5 years into investing.</li>
          <li><strong className="font-medium text-[var(--color-text-primary)]">1x income</strong> — Solid foundation. Roughly one year of income saved and invested. Typical of mid-30s.</li>
          <li><strong className="font-medium text-[var(--color-text-primary)]">2-3x income</strong> — Ahead of schedule. Achieved by consistent high savers in their 40s.</li>
          <li><strong className="font-medium text-[var(--color-text-primary)]">4-6x income</strong> — Upper quartile. Approaching or achieving financial independence.</li>
          <li><strong className="font-medium text-[var(--color-text-primary)]">10x+ income</strong> — Fully financially independent at a 4% withdrawal rate.</li>
        </ul>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed">
          A household earning $120,000/year with $360,000 in net worth has a 3x multiplier —
          ahead of schedule toward financial independence. That same household with $60,000 net
          worth has a 0.5x multiplier and needs to accelerate. The multiplier tells you where
          you stand relative to your own income level, independent of peer comparisons.
        </p>
      </section>

      {/* ── CTA ───────────────────────────────────────────── */}
      <section className="mb-16">
        <div className="bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-8 text-center">
          <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-3">
            Calculate Your Net Worth
          </p>
          <h2 className="font-serif text-3xl text-[var(--color-text-primary)] mb-4">
            See where you stand
          </h2>
          <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-md mx-auto mb-6">
            Enter your assets and liabilities to calculate your net worth, compare it to peers
            your age, and discover your wealth multiplier.
          </p>
          <Link
            href="/tools/net-worth-benchmark"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-[8px] bg-[var(--color-primary)] text-white text-sm font-semibold no-underline transition-colors hover:bg-[var(--color-primary)]/90"
          >
            Calculate Your Net Worth
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M2 7h10M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────── */}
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

      {/* ── Related Tools ──────────────────────────────────── */}
      <section>
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {relatedTools.map((tool) => (
            <a
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
            >
              <div className="flex items-start justify-between gap-3 mb-1.5">
                <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)] leading-snug">
                  {tool.name}
                </h3>
                <svg
                  className="flex-shrink-0 mt-0.5 text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] transition-colors"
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
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}