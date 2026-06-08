import type { Metadata } from "next";
import Link from "next/link";
import { generateArticleSchema, generateFAQSchema } from "@/lib/schemas";

export const metadata: Metadata = {
  title: "Rent vs Buy: The Real Math — GrindStack",
  description:
    "The classic 5% rule, hidden homeownership costs, and how to make the rent vs. buy decision with your eyes open — covering maintenance, taxes, opportunity cost, and the human factors that matter most.",
};

const articleSchema = generateArticleSchema({
  title: "Rent vs Buy: The Real Math Behind the Decision",
  description:
    "The classic 5% rule, hidden homeownership costs, and how to make the rent vs. buy decision with your eyes open — covering maintenance, taxes, opportunity cost, and the human factors that matter most.",
  url: "/guides/rent-vs-buy-guide",
  publishDate: "2026-05-01",
  author: "GrindStack Team",
});

const faqItems = [
  {
    question: "What is the 5% rule in rent vs buy decisions?",
    answer:
      "The 5% rule, popularized by economist and author Nick Maggiulli, states that the annual cost of owning a home is approximately 5% of the home's current value. This 5% covers maintenance (1-2%), property taxes (1%), insurance (0.5%), and opportunity cost on the equity (1.5-3%, assuming a 6-8% market return on what the down payment and equity would earn invested). If your annual rent is less than 5% of the home's value, renting is cheaper. If it's more than 5%, buying wins — provided you plan to stay long enough to amortize the transaction costs.",
  },
  {
    question: "How long do I need to stay in a home for buying to make sense?",
    answer:
      "Most financial models suggest a minimum of 5-7 years for buying to beat renting after accounting for transaction costs (real estate agent fees of 5-6%, closing costs of 2-5%, and the time and money invested in buying/selling). In high-transaction-cost areas (like California or New York), this breakeven horizon extends to 10+ years. The key variable is not just time but the appreciation rate and the gap between your rent and the imputed cost of ownership. A rule of thumb: if you might need to move within 3 years, lean toward renting.",
  },
  {
    question: "What are the biggest hidden costs of homeownership that renters don't pay?",
    answer:
      "The largest hidden cost is maintenance — most experts recommend budgeting 1-2% of your home's value annually for maintenance and repairs. On a $400,000 home, that's $4,000-$8,000 per year. Property taxes (often 1-1.5% of assessed value in high-tax states) are another major cost that renters never see. Homeowners insurance, HOA fees, and the opportunity cost of the down payment are significant additions. And unlike rent, these costs don't go down over time — they tend to increase with inflation and age of the home.",
  },
  {
    question: "Is the down payment better invested than put into a house?",
    answer:
      "It depends on the expected return on your investments versus the effective return from buying. Historically, the stock market has returned roughly 7-10% annually over long periods, while the effective return on homeownership — after accounting for all costs — has been closer to 3-5% in many markets. That said, the comparison is nuanced: mortgage interest is deductible (if you itemize), mortgage payments build equity, and real estate can appreciate significantly in hot markets. The math most strongly favors investing the down payment when: you have a low down payment (less equity buildup), you expect high market returns, and your rent is cheap relative to home prices.",
  },
  {
    question: "When does renting actually make more financial sense than buying?",
    answer:
      "Renting wins in several scenarios: (1) When you value flexibility and may need to relocate — the optionality of a 12-month lease has real value, especially in early career. (2) When your rent is significantly below the 5% ownership cost threshold. (3) When you're in a high-appreciation, high-interest environment where buying is particularly expensive. (4) When you have better uses for your down payment — paying off high-interest debt or maximizing tax-advantaged retirement accounts. (5) When your income is variable or uncertain — a mortgage is a fixed obligation that can't be easily shed if your income drops, while a lease at least ends.",
  },
];

const faqSchema = generateFAQSchema(faqItems);

export default function RentVsBuyGuidePage() {
  return (
    <main className="max-w-[720px] mx-auto px-6 py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] mb-6">
        <Link href="/guides" className="hover:text-[var(--color-text-primary)] transition-colors">
          Guides
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[var(--color-text-primary)]">Rent vs Buy</span>
      </nav>

      {/* Category badge */}
      <div className="mb-4">
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary/10 text-[var(--color-text-primary)] leading-none">
          Housing
        </span>
      </div>

      {/* Title */}
      <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-4">
        Rent vs Buy: The Real Math Behind the Decision
      </h1>

      {/* Intro */}
      <p className="text-[var(--color-text-secondary)] text-lg leading-relaxed mb-8">
        Few personal finance questions generate more heated opinions than rent vs. buy.
        Realtors say buy. Financial advisors say it depends. Your parents say they
        bought their first house at 24 and you should too. The noise is endless — but
        the math is actually quite tractable once you know what numbers to plug in.
      </p>

      {/* ── Section 1 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          The 5% Rule: A Quick Framework for the Decision
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The fastest way to sanity-check a rent vs. buy decision is the 5% rule.
          It states that the annual cost of owning a home — maintenance, property taxes,
          insurance, opportunity cost of the equity, and transaction costs spread over
          your holding period — runs approximately 5% of the home's current value.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          A $400,000 home costs roughly $20,000/year to own, before your mortgage
          payment. If you're paying $18,000/year in rent ($1,500/month), buying
          costs you $2,000 more per year in pure housing costs — before accounting
          for the transaction costs of buying and selling (another 3-5% of the
          purchase price, or $12,000-$20,000 in this example).
        </p>

        <div className="rounded-card border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/5 p-5 mb-6">
          <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium mb-3">
            The 5% Rule — Breakdown
          </p>
          <div className="flex flex-col gap-3">
            {[
              { label: "Maintenance & repairs", pct: "1–2%", note: "Roof, HVAC, plumbing, appliances — all eventually need replacing" },
              { label: "Property taxes", pct: "1–1.5%", note: "Varies widely by state; California's Prop 13 limits growth; Texas can exceed 2%" },
              { label: "Homeowners insurance", pct: "0.3–0.5%", note: "Hurricane and flood zones can be significantly higher" },
              { label: "Opportunity cost", pct: "1.5–3%", note: "What your down payment and equity would earn in a diversified portfolio" },
              { label: "Transaction costs (amortized)", pct: "0.5–1%", note: "Buying + selling costs spread over 10 years: 5–6% realtor fees + 2–5% closing costs" },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-3 text-sm">
                <span className="text-[var(--color-accent)] font-medium min-w-[140px]">{item.pct}</span>
                <div>
                  <span className="text-[var(--color-text-secondary)]">{item.label} — </span>
                  <span className="text-[var(--color-text-secondary)]/70">{item.note}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          If your annual rent is <strong>less than 5% of the home's value</strong>,
          renting is financially cheaper on a monthly cost basis. If your rent is
          <strong> more than 5%</strong>, buying is likely cheaper — provided you
          plan to stay long enough to amortize the transaction costs.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          In the $400,000 example: 5% is $20,000/year. At $1,500/month ($18,000/year),
          renting is $2,000/year cheaper before transaction costs. The breakeven
          point only moves toward buying if your rent rises significantly or if
          you expect to own for 15+ years and benefit from appreciation.
        </p>
      </article>

      {/* ── Section 2 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          The Hidden Costs Homeownership Buries in the Fine Print
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The mortgage payment is just the beginning. Homeownership comes with a
          recurring roster of costs that renters never see and first-time buyers
          consistently underestimate.
        </p>

        <div className="flex flex-col gap-4 mb-6">
          {/* Maintenance */}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              Maintenance: 1–2% of Home Value Per Year
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              This is the most consistently underestimated cost. A $400,000 home
              needs $4,000–$8,000 per year in maintenance, repairs, and eventually
              major replacements (roof: $10,000–$25,000; HVAC: $7,000–$15,000;
              water heater: $1,500–$4,000). The rule of thumb is: for every year
              of homeownership, set aside 1% of the home's value. By year 15,
              you'll have a meaningful repair backlog if you haven't been saving.
            </p>
          </div>

          {/* Property tax */}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              Property Tax: The Silent Mortgage
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              Property taxes can run 1–2% of assessed value annually in high-tax
              states, though some states (California, Hawaii) have restrictions that
              keep growth well below market appreciation. On a $400,000 home in
              Texas, that's $7,200/year in property taxes — equivalent to a second
              car payment. This cost doesn't disappear; it typically grows with
              assessed value over time.
            </p>
          </div>

          {/* Opportunity cost */}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              Opportunity Cost: The Invisible Investment
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              A $80,000 down payment on a $400,000 home that could instead be
              invested in a diversified portfolio returning 7% annually costs
              you $5,600/year in foregone investment returns. This is not money
              you spend — it's money you don't earn. Whether this is a good or bad
              tradeoff depends entirely on the expected return from the home
              (appreciation + saved rent) versus the expected return from
              investing the down payment.
            </p>
          </div>

          {/* HOA and insurance */}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              HOA, Insurance, and the Nickel-and-Dime Accumulation
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              HOA fees can run $200–$800/month in condominiums and planned
              communities. Homeowners insurance averages $2,500–$4,000/year
              nationally and is rising rapidly in wildfire and hurricane-prone
              states. Lawn care, pest control, gutter cleaning, window washing —
              the list of recurring homeowner costs is long and individually
              small but collectively significant.
            </p>
          </div>
        </div>
      </article>

      {/* ── Section 3 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          When Buying Wins: Long Tenure, Stable Income, Good Markets
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Buying a home is a bet on several things simultaneously: that you'll
          stay put long enough to amortize transaction costs, that the local
          housing market will appreciate (or at least not depreciate), and that
          your income will be stable enough to absorb the fixed costs of
          ownership through market downturns.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Long tenure is the primary driver of buying success.</strong>
          The breakeven horizon — the point at which buying beats renting after
          all costs — is typically 5-10 years, depending on your local market.
          If your life is in a stable phase and you expect to be in the same
          city, same job, same relationship status for a decade or more, buying
          becomes increasingly attractive with each year you stay.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Housing market matters enormously.</strong> In markets like
          San Francisco, where home prices have grown at 8-10% annually for
          decades, buying has been a spectacular investment. In markets like
          Detroit or parts of the Midwest, where real appreciation has been
          flat or negative for long stretches, the math favors renting. The
          same decision in two different markets can have completely opposite
          outcomes.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Stable income is the hidden requirement.</strong> A mortgage
          is a 30-year fixed obligation. If your income is volatile — you're
          self-employed, a freelancer, or in an industry with boom-and-bust
          cycles — the flexibility of renting has real value that should be
          factored in. Being "house poor" (paying more than 30% of gross income
          toward housing costs) dramatically increases the risk of financial
          distress if your income drops.
        </p>
      </article>

      {/* ── CTA ──────────────────────────────────────────────────── */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-6 mb-10">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium mb-2">
          Calculate the Real Cost
        </p>
        <h3 className="font-serif text-xl text-[var(--color-text-primary)] mb-2">
          Cost of Living Calculator
        </h3>
        <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed mb-4">
          Compare the true cost of living in different cities — including housing
          costs, taxes, and the cost of owning versus renting in your target
          markets.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/tools/cost-of-living"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[8px] bg-[var(--color-primary)] text-white text-sm font-semibold no-underline transition-colors hover:bg-[var(--color-primary)]/90"
          >
            Open Cost of Living Calculator
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path
                d="M2 7h10M8 3l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <Link
            href="/tools/refinance-breakeven"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[8px] bg-white text-[var(--color-text-primary)] text-sm font-semibold no-underline transition-colors border border-[var(--color-primary)]/20 hover:border-[var(--color-primary)]/40"
          >
            Refinance Breakeven Calculator
          </Link>
        </div>
      </div>

      {/* ── Section 4 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          When Renting Wins: Flexibility, Optionality, and Smart Math
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Renting is not a failure state. For a significant portion of the
          population — especially younger workers, people in volatile industries,
          and anyone considering geographic flexibility — renting is the
          mathematically and strategically superior choice.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>The flexibility premium is real.</strong> A renter who signs a
          12-month lease can relocate in 12 months. A homeowner who needs to sell
          a home typically needs 6-12 months in a normal market, and can face
          significant losses in a downturn. That year of optionality has value —
          especially if you're early in a career where geographic mobility is a
          career accelerator.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Investing the down payment can beat owning.</strong> A $80,000
          down payment invested in a low-cost index fund, compounded at 7% annually,
          grows to roughly $560,000 in 30 years. A home purchased for $400,000 with
          5% annual appreciation is worth $1.7 million in 30 years — but remember
          the 5% rule: you're spending roughly $20,000/year in carrying costs on
          that home. The net math is genuinely close, and it depends heavily on
          which assumptions you use.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Maintenance risk is borne entirely by the owner.</strong> A
          renter whose HVAC fails calls the landlord. A homeowner whose HVAC fails
          writes a check for $7,000. A renter whose building has a structural
          problem — mold, foundation issues, a large HOA special assessment —
          has significantly more protection than a homeowner. This risk transfer
          from tenant to owner is valuable and often unpriced.
        </p>
      </article>

      {/* ── Section 5 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          The Asset Allocation of Your Life
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Here's the insight that most personal finance advice misses: your home
          is not just a financial decision. It is an asset allocation decision
          with profound implications for your time, your optionality, your
          happiness, and your identity.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          When you buy a home, you're making a concentrated bet on a specific
          city, a specific real estate market, and a specific physical asset.
          Your human capital (your future earnings) is already somewhat tied to
          local economic conditions. Adding a concentrated housing position
          increases your exposure to local economic risk. Diversifying your
          housing by renting — and investing your equity broadly — is a legitimate
          financial strategy, not a failure to "put down roots."
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The "asset allocation" framing also applies to time. A homeowner spends
          weekends on yard work, maintenance, and repairs. A renter spends those
          hours however they choose. That time has value that belongs in the
          calculation — not just the dollar cost of the maintenance, but the
          opportunity cost of the hours spent doing it.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>The decision should incorporate non-financial factors honestly.</strong>
          Homeownership has genuine non-financial benefits that some people value
          enormously: the stability for children in a school district, the ability
          to paint walls and remodel without asking permission, the psychological
          research showing that homeowners report higher life satisfaction (though
          this may reflect selection effects — people who buy homes may be
          inherently more settled). These are legitimate values, not excuses.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          The trap to avoid is pretending that non-financial factors are financial
          factors. "We love the neighborhood" is a perfectly good reason to buy.
          "Homes always appreciate" is a belief that should be tested against data.
          Clarity about why you're making the choice — financial, lifestyle, or
          both — leads to better outcomes than either blind optimism about
          homeownership or reflexive renting because "it's always cheaper."
        </p>
      </article>

      {/* ── Related guides ───────────────────────────────────────── */}
      <div className="pt-8 border-t border-[var(--color-primary)]/10">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium mb-4">
          Keep Reading
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/guides/net-worth-benchmarks-2026"
            className="group flex items-center justify-between gap-3 bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div>
              <p className="font-sans font-semibold text-[var(--color-text-primary)] text-sm mb-1">
                Net Worth Benchmarks 2026
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Understand where homeownership fits in your overall net worth picture.
              </p>
            </div>
            <svg
              className="flex-shrink-0 text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] transition-colors"
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 7h10M8 3l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <Link
            href="/guides/fire"
            className="group flex items-center justify-between gap-3 bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div>
              <p className="font-sans font-semibold text-[var(--color-text-primary)] text-sm mb-1">
                The FIRE Framework
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                How housing costs and real estate factor into financial independence.
              </p>
            </div>
            <svg
              className="flex-shrink-0 text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] transition-colors"
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 7h10M8 3l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        </div>
      </div>

      {/* Article schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: articleSchema }}
      />
      {/* FAQ schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: faqSchema }}
      />
    </main>
  );
}
