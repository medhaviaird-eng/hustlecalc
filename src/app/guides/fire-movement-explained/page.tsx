import type { Metadata } from "next";
import Link from "next/link";
import { generateArticleSchema } from "@/lib/schemas";
import { formatCurrency } from "@/lib/numberFormat";

export const metadata: Metadata = {
  title:
    "The FIRE Movement Explained: Financial Independence, Retire Early | GrindStack",
  description:
    "A complete guide to FIRE — what it means, how to calculate your FIRE number, the different types (Lean, Coast, Barista, Fat, Full), and whether it's realistic for you.",
  openGraph: {
    title: "The FIRE Movement Explained: Financial Independence, Retire Early",
    description:
      "What is FIRE? How do you calculate your FIRE number? And is early retirement actually achievable? Everything you need to know about the FIRE movement.",
    type: "article",
  },
};

// Default expense/FI number example used throughout the guide
const EXAMPLE_EXPENSES = 40000;
const EXAMPLE_FI_NUMBER = EXAMPLE_EXPENSES * 25;
const EXAMPLE_INCOME = 75000;

export default function FireMovementGuidePage() {
  return (
    <main className="max-w-[720px] mx-auto px-6 py-12">
      {/* Breadcrumb */}
      <nav className="mb-4" aria-label="Breadcrumb">
        <ol className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
          <li>
            <Link href="/" className="hover:text-[var(--color-text-primary)]">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/guides" className="hover:text-[var(--color-text-primary)]">
              Guides
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-[var(--color-text-primary)] font-medium" aria-current="page">
            The FIRE Movement Explained
          </li>
        </ol>
      </nav>

      {/* Article header */}
      <header className="mb-10">
        <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-[var(--color-text-primary)] uppercase tracking-widest mb-4">
          FIRE &amp; Retirement
        </span>
        <h1 className="font-serif text-4xl md:text-5xl text-[var(--color-text-primary)] leading-tight mb-4">
          The FIRE Movement Explained
        </h1>
        <p className="text-[var(--color-text-secondary)] text-lg leading-relaxed mb-6">
          Financial Independence, Retire Early. Three words that have mobilised a generation of
          twenty- and thirty-somethings to rethink what money is actually for — and whether
          working until 65 is a plan, or just a default.
        </p>
        <div className="flex items-center gap-3 text-sm text-[var(--color-text-secondary)]">
          <span>By GrindStack</span>
          <span aria-hidden="true">·</span>
          <time dateTime="2026-05-06">May 6, 2026</time>
          <span aria-hidden="true">·</span>
          <span>15 min read</span>
        </div>
      </header>

      {/* ── Introduction ── */}
      <article className="space-y-8">
        <section aria-labelledby="intro-heading">
          <h2 id="intro-heading" className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
            What Is FIRE — and Why Does It Resonate?
          </h2>
          <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
            FIRE is not a get-rich-quick scheme. It is a framework — a way of thinking about
            income, spending, and time that treats financial independence as the primary goal of
            personal finance. The premise is straightforward: if you save and invest aggressively
            enough for long enough, you will eventually accumulate a portfolio large enough that
            its returns cover your living expenses permanently. At that point, you are financially
            independent. You can keep working if you want to — but you no longer have to.
          </p>
          <p className="text-[var(--color-text-secondary)] leading-relaxed">
            The movement took off in the 2010s, propelled by bloggers like Mr. Money Mustache,
            JL Collins, and the Mad Fientist — ordinary people who tracked their journey to
            FI and shared their spreadsheets. The appeal cuts across income levels: a six-figure
            earner can reach FIRE in a decade; so can a median-income earner who keeps expenses
            low. The common thread is intentionality. FIRE forces a confrontation with two numbers
            most people avoid: how much you actually spend, and how much that spending is costing
            you in time traded for money.
          </p>
        </section>

        {/* Inline CTA after intro */}
        <div className="bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-6 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="font-semibold text-[var(--color-text-primary)] text-sm mb-1">
              Ready to find your FIRE number?
            </p>
            <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
              Skip the manual calculations. Enter your numbers once and get your FI target,
              years-to-FI projection, and portfolio recommendation.
            </p>
          </div>
          <Link
            href="/tools/fire-calculator"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-[var(--color-primary)] text-white text-sm font-semibold no-underline transition-colors hover:bg-[var(--color-primary)]/90 flex-shrink-0"
          >
            Open FIRE Calculator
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
        </div>

        {/* ── What is the FIRE Number ── */}
        <section aria-labelledby="fire-number-heading">
          <h2 id="fire-number-heading" className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
            What Is the FIRE Number?
          </h2>
          <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
            Your FIRE number is the amount of investable assets you need to be financially
            independent. It is the denominator that drives everything else in the calculation.
            The most widely used method for deriving it is the <strong className="text-[var(--color-text-primary)]">
            4% safe withdrawal rate rule</strong>, which comes from a landmark 1998 study by
            financial planner William Bengen. He found that a portfolio of 50% stocks and 50%
            bonds, withdrawing 4% in year one and adjusting for inflation each year after, had
            never run out of money over any 30-year period in US market history.
          </p>
          <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
            The 4% rule gives us a simple formula:
          </p>
          <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-5 text-center mb-4">
            <p className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">
              FIRE Number = Annual Expenses × 25
            </p>
            <p className="text-xs text-[var(--color-text-secondary)] mt-2">
              Based on the 4% safe withdrawal rate (1 ÷ 0.04 = 25)
            </p>
          </div>
          <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
            For a person spending {formatCurrency(EXAMPLE_EXPENSES)} per year, their FIRE number
            is {formatCurrency(EXAMPLE_FI_NUMBER)}. At that size, a 4% withdrawal from their portfolio
            covers their {formatCurrency(EXAMPLE_EXPENSES)} in annual expenses, and they never need
            to touch the principal — it continues generating returns that sustain them indefinitely.
          </p>
          <h3 className="font-serif text-xl text-[var(--color-text-primary)] mb-3 mt-6">
            Why 25x, Not 30x or 20x?
          </h3>
          <p className="text-[var(--color-text-secondary)] leading-relaxed">
            The multiplier is the inverse of the withdrawal rate. 4% is roughly the historical
            safe rate for a 30-year retirement horizon. The Trinity Study, which Bengen&apos;s work
            extends, showed 4% as the highest sustainable rate across all historical periods tested.
            Some FIRE practitioners use 3.5% or even 3% for extra safety, which pushes their
            multiplier to ~29x or ~33x annual expenses. Others with shorter anticipated retirements
            or flexible spending may use 4.5% or 5% — but they are accepting more sequence-of-returns
            risk. The 25x rule is a solid, evidence-based default.
          </p>
        </section>

        {/* ── Types of FIRE ── */}
        <section aria-labelledby="types-heading">
          <h2 id="types-heading" className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
            The Five Flavours of FIRE
          </h2>
          <p className="text-[var(--color-text-secondary)] leading-relaxed mb-6">
            FIRE is not a monolith. The community has evolved distinct variants to accommodate
            different income levels, risk tolerances, and lifestyle preferences. The right
            version for you depends on how much you spend, how much you earn, and what you
            want from life after work.
          </p>

          {[
            {
              title: "Lean FIRE",
              formula: "Annual expenses × 25, typically below $40,000/year",
              description:
                "The minimal version. Lean FIRE uses a lean spending baseline — think a modest apartment, public transport, no car payment, home-cooked meals. The appeal is speed: spending less means your FIRE number is smaller, and you can often reach it in under a decade. The trade-off is a thin margin for error and a lifestyle that many find unsustainable long-term.",
              ideal: "Ideal for: high savers in low-cost-of-living areas, or anyone willing to make significant lifestyle trade-offs for freedom.",
            },
            {
              title: "Coast FIRE",
              formula: "Invested now + compound growth = full FI at 65",
              description:
                "With Coast FIRE, you save aggressively early in your career until your portfolio, left to grow at a conservative 7% annual return, will compound to your full FIRE number by traditional retirement age without any additional contributions. You then 'coast' — switching to a lower-paying but more fulfilling job, or simply reducing hours — because the math no longer requires you to save. Coast FIRE is a favourite among people who want the psychological freedom of knowing they can never be forced back into financial stress, even if they never save another dollar.",
              ideal: "Ideal for: people early in their career who want a bridge strategy, or anyone who wants the security of knowing they've 'made it' even if they keep working.",
            },
            {
              title: "Barista FIRE",
              formula: "Part-time income + portfolio draws = full FI",
              description:
                "Popularised by the book Your Money or Your Life, Barista FIRE sits between Coast FIRE and full FIRE. Your portfolio covers most of your expenses; a part-time job covers the remainder. The name comes from the idea that you might work as a barista — but the real appeal is that you can take any flexible, low-stress job purely for fulfilment, because your financial survival no longer depends on it. This approach is more sustainable than Lean FIRE for many people, because the part-time income reduces the required portfolio size significantly.",
              ideal: "Ideal for: people who want the structure and social connection of work, but none of the financial pressure.",
            },
            {
              title: "Fat FIRE",
              formula: "Annual expenses × 25, typically above $100,000/year",
              description:
                "The opposite of Lean FIRE. Fat FIRE means accumulating enough to maintain an upper-middle-class or higher lifestyle in retirement — multiple vacations, private school if you have kids, dining out regularly, a comfortable home. The FIRE number is much larger, which means a longer accumulation period or a very high income. But the lifestyle outcome is closer to what most people in the middle class expect for themselves. Fat FIRE is the likely destination for high-earning professionals in tech, finance, law, and medicine.",
              ideal: "Ideal for: high earners who aren't willing to dramatically downgrade their lifestyle, or anyone who wants a retirement without financial compromise.",
            },
            {
              title: "Full FIRE",
              formula: "Traditional FIRE — portfolio covers 100% of expenses indefinitely",
              description:
                "The canonical version. Full FIRE means your portfolio is large enough that investment returns cover all your expenses permanently, with enough buffer to sustain a 30-to-50-year retirement. This is the original FIRE calculation: expenses × 25. It offers complete financial independence — you never need earned income again. Most people pursuing Full FIRE do so by maximising their savings rate, investing consistently in low-cost index funds, and keeping lifestyle inflation controlled.",
              ideal: "Ideal for: anyone who wants full autonomy over their time and knows they can live comfortably within their means.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-5 mb-4"
            >
              <h3 className="font-serif text-lg text-[var(--color-text-primary)] mb-1">{item.title}</h3>
              <p className="text-xs font-mono text-[var(--color-accent)] mb-3 font-medium">
                {item.formula}
              </p>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-3">
                {item.description}
              </p>
              <p className="text-xs text-[var(--color-text-primary)] font-medium italic">
                {item.ideal}
              </p>
            </div>
          ))}
        </section>

        {/* CTA for FIRE Calculator — after types section */}
        <div className="bg-[var(--color-accent)]/5 border border-[var(--color-accent)]/30 rounded-card p-6">
          <p className="font-semibold text-[var(--color-text-primary)] text-sm mb-2">
            Calculate your personalised FIRE number now
          </p>
          <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed mb-4">
            Enter your income, expenses, and savings to get your exact FI target, years-to-FI
            projection, savings rate signal, and recommended portfolio — all in under 60 seconds.
          </p>
          <Link
            href="/tools/fire-calculator"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-[var(--color-primary)] text-white text-sm font-semibold no-underline transition-colors hover:bg-[var(--color-primary)]/90"
          >
            Try the FIRE Calculator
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
        </div>

        {/* ── How to Calculate ── */}
        <section aria-labelledby="calculate-heading">
          <h2 id="calculate-heading" className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
            How to Calculate Your FIRE Number
          </h2>
          <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
            The calculation is a three-step process that most people overcomplicate. Here is the
            version you can do in a spreadsheet or on the back of an envelope.
          </p>
          <ol className="space-y-3 list-none p-0 m-0">
            {[
              {
                step: "1",
                title: "Calculate your annual expenses",
                body: "Use last year's actual spending from your bank and credit card statements. Be honest — this number should reflect reality, not aspiration. If you spent $48,000, your baseline expenses are $48,000. Don't use the budget you wish you had.",
              },
              {
                step: "2",
                title: "Multiply by 25",
                body: `At ${formatCurrency(EXAMPLE_EXPENSES)}/year, your FIRE number is ${formatCurrency(EXAMPLE_FI_NUMBER)}. This is the amount you need invested before you can withdraw 4% annually to cover your costs.`,
              },
              {
                step: "3",
                title: "Know your savings rate",
                body: `Savings rate = (Income − Expenses) ÷ Income. If you earn ${formatCurrency(EXAMPLE_INCOME)} and spend ${formatCurrency(EXAMPLE_EXPENSES)}, you save ${formatCurrency(EXAMPLE_INCOME - EXAMPLE_EXPENSES)} per year — a ${(((EXAMPLE_INCOME - EXAMPLE_EXPENSES) / EXAMPLE_INCOME) * 100).toFixed(0)}% savings rate. This is the single biggest lever: a higher savings rate shrinks your years-to-FI faster than any investment return optimisation.`,
              },
            ].map(({ step, title, body }) => (
              <li
                key={step}
                className="flex gap-4 bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-4"
              >
                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[var(--color-primary)] text-white text-sm font-bold flex items-center justify-center">
                  {step}
                </span>
                <div>
                  <p className="font-semibold text-[var(--color-text-primary)] mb-1">{title}</p>
                  <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* ── Is FIRE realistic ── */}
        <section aria-labelledby="realistic-heading">
          <h2 id="realistic-heading" className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
            Is FIRE Realistic for You?
          </h2>
          <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
            The honest answer is: it depends. FIRE is more achievable for some people than others,
            and the variables that matter most are not what most personal finance advice emphasises.
            Here is an honest accounting of the key factors.
          </p>

          {[
            {
              title: "Your savings rate is the biggest variable",
              body: "If you save 10% of your income, you're looking at 50+ years to FIRE. If you save 50%, you can get there in under 15 years. The FIRE community gravitates toward high savings rates because the relationship is exponential — not linear. A $10,000 raise invested at 7% for 30 years becomes $76,000. A $10,000 expense reduction does the same. Income matters enormously, but it is not the only lever.",
            },
            {
              title: "Your current age compounds everything",
              body: "Starting at 25 with a 40% savings rate and $0 invested is a very different trajectory than starting at 40 with the same numbers. Compound growth rewards early action dramatically. That said, starting at 40 with $200,000 already invested is also powerful. The best time to start was five years ago. The second best time is now.",
            },
            {
              title: "Healthcare is a real cost",
              body: "In the United States especially, healthcare is the variable that trips up many FIRE plans. Before Medicare age (65 in the US), you need a plan for health insurance. Options include the Affordable Care Act marketplace, part-time employment with benefits, a spouse's employer plan, or self-funding. This cost must be factored into your annual expense estimate — and therefore your FIRE number.",
            },
            {
              title: "Kids change the math significantly",
              body: "Childcare, education, healthcare, and general cost of raising children can add $10,000 to $30,000+ per year to your expense baseline. This doesn't make FIRE impossible with kids — many people do it — but it changes the timeline substantially. Some families find that a Coast FIRE or Barista FIRE approach is more realistic than Full FIRE while children are young.",
            },
            {
              title: "Your investment return assumption matters",
              body: "The FIRE community commonly uses a 7% inflation-adjusted return for US stock market projections — roughly the historical real return of a diversified portfolio. This is a reasonable long-term assumption, but it is not guaranteed. Sequence-of-returns risk — the danger of a major market crash in your first few years of retirement — is a real concern that some FIRE practitioners underweight. The 4% rule has held in most historical scenarios, but no rule survives every possible future.",
            },
            {
              title: "Lifestyle inflation is the silent FIRE killer",
              body: "The reason most people never save 50% of their income is not that they cannot afford to — it is that their expenses always expand to meet their income. A $5,000 raise becomes a new car payment. A $20,000 bonus becomes a bigger apartment. FIRE requires not just earning well, but actively resisting the gravitational pull of lifestyle inflation. The most effective FIRE practitioners treat savings targets as non-negotiable, not residual.",
            },
          ].map(({ title, body }) => (
            <div
              key={title}
              className="border-l-4 border-l-[var(--color-primary)]/40 pl-4 py-1"
            >
              <p className="font-semibold text-[var(--color-text-primary)] mb-2">{title}</p>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{body}</p>
            </div>
          ))}
        </section>

        {/* ── The Math ── */}
        <section aria-labelledby="math-heading">
          <h2 id="math-heading" className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
            The Math Behind Early Retirement
          </h2>
          <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
            The reason FIRE works — and the reason it is achievable for ordinary people earning
            ordinary salaries — comes down to the mathematics of compound growth. Understanding this
            math does not require a finance degree. It requires understanding one concept: returns
            on returns.
          </p>
          <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
            When you invest money, you earn a return on your principal. But you also earn a return
            on your previous returns. Over long time periods, this effect is enormous. A dollar
            invested at 7% annual return becomes $7.61 after 30 years, without adding another cent.
            This is why the FIRE community is so focused on the accumulation phase: every dollar
            invested early has decades to compound, and those decades are irreplaceable.
          </p>
          <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-5 mb-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-text-secondary)] mb-3">
              The compound growth formula
            </p>
            <p className="font-mono text-[var(--color-text-primary)] text-lg text-center mb-2">
              FV = PV × (1 + r)<sup>n</sup> + PMT × [((1 + r)<sup>n</sup> − 1) / r]
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs text-[var(--color-text-secondary)] mt-4">
              <p><span className="font-semibold text-[var(--color-text-primary)]">FV</span> = Future Value</p>
              <p><span className="font-semibold text-[var(--color-text-primary)]">PV</span> = Present Value (start)</p>
              <p><span className="font-semibold text-[var(--color-text-primary)]">r</span> = Annual return rate</p>
              <p><span className="font-semibold text-[var(--color-text-primary)]">PMT</span> = Monthly contribution</p>
              <p><span className="font-semibold text-[var(--color-text-primary)]">n</span> = Number of years</p>
            </div>
          </div>
          <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
            The FIRE Calculator uses this formula to simulate your portfolio year-by-year,
            adding your monthly contributions and investment returns, until your balance reaches
            your FIRE number. The visual comparison table shows three portfolio allocations —
            conservative (40/60 stocks/bonds), your recommended personalised profile, and
            aggressive (85/15 stocks/bonds) — projected over 10, 20, and 30 years.
          </p>
          <p className="text-[var(--color-text-secondary)] leading-relaxed">
            Notice how a single percentage point in annual return makes a significant difference
            over 30 years, but monthly contribution consistency matters more in the first 15
            years. This is the insight that drives the FIRE community&apos;s obsession with savings
            rate: when you are young and your portfolio is small, you are the primary source of
            new money. As your portfolio grows, compound returns begin to dominate. The goal of
            the accumulation phase is to build a portfolio large enough that compound returns
            are doing most of the work — and you are free.
          </p>
        </section>

        {/* Final CTA */}
        <div className="bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-6 mt-4">
          <p className="font-serif text-xl text-[var(--color-text-primary)] mb-2">Ready to run your numbers?</p>
          <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed mb-4">
            The FIRE Calculator gives you your personalised FI number, years-to-FI projection,
            portfolio recommendation, and a comparison of three investment strategies — in
            under a minute.
          </p>
          <Link
            href="/tools/fire-calculator"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[8px] bg-[var(--color-primary)] text-white text-sm font-semibold no-underline transition-colors hover:bg-[var(--color-primary)]/90"
          >
            Open FIRE Calculator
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
        </div>
      </article>

      {/* Article schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: generateArticleSchema({
            title: "The FIRE Movement Explained: Financial Independence, Retire Early",
            description:
              "A complete guide to FIRE — what it means, how to calculate your FIRE number, the different types (Lean, Coast, Barista, Fat, Full), and whether it's realistic for you.",
            url: "https://grindstack.io/guides/fire-movement-explained",
            publishDate: "2026-05-06",
            author: "GrindStack",
          }),
        }}
      />
    </main>
  );
}