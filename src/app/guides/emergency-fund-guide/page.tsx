import type { Metadata } from "next";
import Link from "next/link";
import { generateArticleSchema } from "@/lib/schemas";

export const metadata: Metadata = {
  title: "Emergency Fund Guide — Build the Foundation Everything Else Depends On",
  description:
    "A practical guide to building an emergency fund: how much is enough, where to keep it, and how the FIRE framework changes the math. Covers 3-month vs 6-month vs 12-month rules, HYSA vs investing, and more.",
};

const faqItems = [
  {
    question: "How much should I actually save in my emergency fund?",
    answer:
      "The classic advice is 3–6 months of living expenses. But the right number depends on your situation: a single-income household with stable employment needs 6–12 months; a dual-income household with stable jobs might get by with 3 months; freelancers, gig workers, or commissioned salespeople should aim for 6–12 months. The key is that 'living expenses' means your essential fixed costs — rent, utilities, food, insurance, debt minimums — not your current spending including discretionary categories.",
  },
  {
    question: "Where should I keep my emergency fund?",
    answer:
      "Accessibility and safety beat yield for an emergency fund. Your emergency fund should be in a High-Yield Savings Account (HYSA), money market account, or short-term Treasury bills/I-bonds. HYSAs at reputable online banks (Marcus, Ally, SoFi) typically offer 4–5% APY as of 2024 with no withdrawal penalties and FDIC insurance up to $250,000. T-bills and I-bonds offer slightly higher yields but I-bonds have a 1-year lockup and T-bills require maturity wait periods, making them less ideal for true emergencies.",
  },
  {
    question: "Does the FIRE movement change how much emergency fund I need?",
    answer:
      "Yes — significantly. Once you reach Coast FI (the point where your current investments will grow to your full FI number by traditional retirement age without any additional contributions), your need for a large liquid emergency fund decreases. You've already insured your long-term financial future, so a smaller cash cushion can bridge short-term income interruptions. Many FIRE pursuers keep 3–6 months in a HYSA and invest the rest, because the long-term return from investing typically outpaces the interest they'd earn from holding extra cash.",
  },
  {
    question: "Should I invest my emergency fund instead of keeping it in cash?",
    answer:
      "Generally no, and here's why: an emergency fund's job is to be there the moment you need it, without exception. If you hold it in equities and the market drops 30% at the same time you lose your job, you've just locked in your losses at the worst possible moment. The opportunity cost of holding $30,000 in a 4.5% HYSA versus investing it is roughly $1,350/year — which is cheap insurance for peace of mind. Some FIRE pursuers use a two-tier approach: 3 months in a HYSA and 3 months in short-term Treasuries for slightly better yield while maintaining accessibility.",
  },
  {
    question: "How do I build an emergency fund if I'm living paycheck to paycheck?",
    answer:
      "Start with a small, achievable target: $1,000. That alone prevents most minor emergencies from going onto a credit card. Then automate whatever you can — even $50–100/paycheck — into your emergency fund before it hits your checking account. Because the emergency fund is funded by behavioral default rather than discretionary saving, it fills up without you having to make monthly willpower decisions. Cut one discretionary category (dining out, subscriptions, a single lifestyle expense) and redirect that entire amount. Once your fund hits your target, redirect those dollars to debt or investing.",
  },
];

const articleSchema = generateArticleSchema({
  title: "Emergency Fund Guide — GrindStack",
  description:
    "A practical guide to building an emergency fund: how much is enough, where to keep it, and how the FIRE framework changes the math.",
  url: "https://grindstack.com/guides/emergency-fund-guide",
  publishDate: "2024-01-15",
  author: "GrindStack",
});

export default function EmergencyFundGuidePage() {
  return (
    <main className="max-w-[720px] mx-auto px-6 py-12">
      {/* JSON-LD schemas */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: articleSchema }}
      />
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
      <nav className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] mb-6">
        <Link href="/guides" className="hover:text-[var(--color-text-primary)] transition-colors">
          Guides
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[var(--color-text-primary)]">Emergency Fund Guide</span>
      </nav>

      {/* Category badge */}
      <div className="mb-4">
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-text-primary)] leading-none">
          Personal Finance
        </span>
      </div>

      {/* Title */}
      <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-4">
        Emergency Fund Guide
      </h1>

      {/* Intro */}
      <p className="text-[var(--color-text-secondary)] text-lg leading-relaxed mb-8">
        Most personal finance advice treats your emergency fund as a footnote. Build 3–6 months
        of savings, put it in a HYSA, done. But the emergency fund isn't a footnote — it's the
        foundation. Every dollar you invest is protected by the dollar sitting in your savings
        account. Without it, a single unexpected expense sends you back to credit card debt,
        undoing months of progress. This guide covers what it actually takes to build one, how much
        is enough for your situation, and how the FIRE movement changes the math.
      </p>

      {/* ── Section 1 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          What Is an Emergency Fund and Why Does It Come First?
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          An emergency fund is cash set aside specifically to absorb financial shocks — a job loss,
          a medical emergency, a major home or car repair. Unlike an investment portfolio, its job
          isn't to grow. Its job is to be there, immediately, without condition.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The reason it comes before investing is mathematical. If you invest $500/month but hold
          zero liquid savings, a $3,000 car repair forces you to sell investments, dip into a line
          of credit, or charge a card. Depending on the market at that moment, you might sell at a
          loss, pay interest, or both. The $500/month you invested for a year gets partially
          erased by a single event you could have anticipated statistically, if not specifically.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The emergency fund breaks this cycle. By holding 3–12 months of expenses in a savings
          account, you create a buffer between life and your investment portfolio. Your investments
          can stay invested. Your retirement timeline stays intact. The emergency fund earns its
          modest interest by preventing much larger losses elsewhere.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          Financial advisors universally recommend building an emergency fund before making
          extra debt payments or investing beyond your 401k match. The logic: the guaranteed
          return from avoiding interest on new debt, and from avoiding forced investment
          liquidations, exceeds what most people can reliably earn in the market short-term.
        </p>
      </article>

      {/* ── Section 2 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          How Much Is Enough: 3 Months vs 6 Months vs 12 Months
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The "right" emergency fund size depends on your income stability, household composition,
          and risk tolerance. Here's a decision framework rather than a single number:
        </p>

        <div className="flex flex-col gap-4 mb-6">
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              3 Months — When You're Covered
            </p>
            <ul className="flex flex-col gap-2">
              {[
                "Dual-income household where both earners have stable employment",
                "Strong skills with a documented history of quick re-employment",
                "Current job is not at risk and your industry is hiring",
                "You have a backup income source (spouse's salary, side business, etc.)",
                "You've already reached Coast FI (see below)",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-[var(--color-text-secondary)]">
                  <span className="text-[var(--color-text-primary)] mt-0.5" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium mb-2">
              6 Months — The Standard Recommendation
            </p>
            <ul className="flex flex-col gap-2">
              {[
                "Single-income household or sole earner in a dual-income marriage",
                "Freelancer, independent contractor, or gig worker of any kind",
                "Work in an industry with longer average job search times",
                "Commission-based or bonus-heavy compensation",
                "Any household with significant fixed expenses that cannot be reduced quickly",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-[var(--color-text-secondary)]">
                  <span className="text-[var(--color-accent)] mt-0.5" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-card border border-[var(--color-error)]/30 bg-[var(--color-error)]/5 p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-error)] font-medium mb-2">
              12 Months — When to Go Bigger
            </p>
            <ul className="flex flex-col gap-2">
              {[
                "Single earner supporting dependents (spouse not currently working, children)",
                "Self-employed with inconsistent income streams",
                "Work in a volatile industry or role with longer search times",
                "Known health conditions that could interrupt income",
                "Primary earner in a household with high fixed expenses (mortgage, private school, etc.)",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-[var(--color-text-secondary)]">
                  <span className="text-[var(--color-error)] mt-0.5" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          One important nuance: "6 months of expenses" means your essential fixed expenses —
          rent or mortgage, utilities, food, health insurance, debt minimums, transportation —
          not your total spending including discretionary categories. If you spend $5,000/month
          but $2,000 of that is discretionary (dining out, entertainment, subscriptions), your
          emergency fund should target the $3,000/month floor you can't reduce. This makes the
          target significantly more achievable and realistic.
        </p>
      </article>

      {/* ── Section 3 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          Where to Keep Your Emergency Fund
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The best home for an emergency fund has three properties: FDIC or equivalent insurance,
          immediate access without penalties, and a competitive yield. Here's the ranked breakdown
          of the main options:
        </p>

        <div className="flex flex-col gap-3 mb-6">
          {[
            {
              name: "High-Yield Savings Account (HYSA)",
              bestFor: "Primary emergency fund home",
              yield: "4–5% APY (2024)",
              access: "Instant — next-day ACH transfers",
              verdict: "Best choice for most people. FDIC insured, fully liquid, earns competitive yield.",
            },
            {
              name: "Money Market Account",
              bestFor: "Large emergency funds ($50k+)",
              yield: "4–5% APY with sweep programs",
              access: "Instant or same-day ACH",
              verdict: "Good option, especially at larger balances where MMDA sweep protections add value.",
            },
            {
              name: "Short-Term Treasury Bills (T-bills)",
              bestFor: "Second tier of emergency fund",
              yield: "4–5%+ with slightly better tax treatment",
              access: "Must wait for maturity (4–52 weeks) or sell early",
              verdict: "Viable for the second tier of a two-tier emergency fund — not ideal for the primary fund.",
            },
            {
              name: "I-Bonds",
              bestFor: "Longer-term savings buffer",
              yield: "Inflation-indexed, currently 2–4%+",
              access: "1-year lockup, then penalty for early redemption",
              verdict: "Not appropriate for a primary emergency fund. Better for medium-term goals.",
            },
          ].map(({ name, bestFor, yield: y, access, verdict }) => (
            <div key={name} className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-4">
              <div className="flex items-start justify-between gap-3 mb-1">
                <p className="font-semibold text-sm text-[var(--color-text-primary)]">{name}</p>
                <span className="text-xs text-[var(--color-text-primary)] font-medium bg-[var(--color-primary)]/10 px-2 py-0.5 rounded whitespace-nowrap">
                  {y}
                </span>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] mb-1">
                <span className="font-medium">Best for:</span> {bestFor} ·{" "}
                <span className="font-medium">Access:</span> {access}
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">{verdict}</p>
            </div>
          ))}
        </div>

        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          The most important practical tip: keep your emergency fund at a different institution than
          your checking account. When you have both at the same bank, it's too easy to mentally
          treat them as the same pool and accidentally spend your emergency fund. A separate
          institution creates just enough friction to make emergency withdrawals a conscious choice.
        </p>
      </article>

      {/* ── Section 4: FIRE Twist ─────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          The FIRE Twist: How Much Cash Do You Really Need?
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The FIRE movement introduces a wrinkle into the classic emergency fund advice. Once you
          reach Coast FI — the point where your current investments will compound to your full FI
          number by traditional retirement age (roughly 65) even if you stop contributing — the
          emergency fund calculus shifts.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Here's why: if your investments will reach $1 million by age 65 regardless of whether you
          add another dollar, a job loss doesn't threaten your long-term future. It costs you time —
          maybe 6–12 months of growth — but not security. At that point, keeping 12 months of
          expenses in a HYSA earning 4.5% while your portfolio grows at 7%+ is a net negative
          decision. You're earning 4.5% on $30,000 while your portfolio earns 7%+ on that same
          $30,000 had you invested it.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Many FIRE pursuers land on a two-tier approach: 3–6 months in a HYSA as a true emergency
          buffer, and the rest of what they'd otherwise hold as cash sitting in short-term Treasuries
          or their taxable investment account. The 3–6 month buffer handles genuine income interruptions
          while they're job-hunting. The Coast FI safety net handles anything longer-term.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          Before you reduce your emergency fund below 3 months, make sure you've actually run the
          numbers on your Coast FI date. Use our{" "}
          <Link href="/tools/coast-fire" className="text-[var(--color-text-primary)] font-medium hover:underline">
            Coast FIRE Calculator
          </Link>{" "}
          to see where you stand. The reduction in cash holdings only makes sense once you've
          reached the point where your long-term financial security is mathematically insured.
        </p>
      </article>

      {/* ── Section 5: HYSA vs Investing ──────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          The HYSA vs Investing Debate — Resolved
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          You've probably seen the argument: why hold $30,000 in a HYSA earning 4.5% ($1,350/year)
          when you could invest it in the S&amp;P 500 earning 10% historically ($3,000/year)?
          Over 30 years, the difference is enormous.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The argument is real. The math is roughly right. The conclusion is wrong — and here's why.
          The emergency fund doesn't fail by earning too little. It fails by not being there. Every
          dollar you pull from the market during a job loss is a dollar that either (a) sells at a
          loss in a downturn, or (b) doesn't compound for the years you pulled it out. Both are
          worse than the opportunity cost of holding cash.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The $1,350/year in HYSA interest you're "giving up" is the premium on insurance you've
          purchased: the assurance that your investment portfolio stays invested no matter what
          happens to your income. For most people, that insurance is worth $1,350/year. When you
          run the numbers across a full career, the emergency fund's returns should be measured
          in prevented portfolio disruption, not in foregone market gains.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          The one legitimate exception: once you've reached Coast FI, your emergency fund doesn't
          need to protect your long-term portfolio — it's already protected by your investments'
          compound growth. At that point, you can justify holding less liquid savings and investing
          more aggressively, because your financial security no longer depends on the emergency
          fund keeping the rest of your plan intact.
        </p>
      </article>

      {/* ── CTA Block 1 ─────────────────────────────────────────── */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-6 mb-10">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium mb-2">
          Calculate Your FIRE-Adjusted Healthcare Costs
        </p>
        <h3 className="font-serif text-xl text-[var(--color-text-primary)] mb-2">
          FIRE Health Insurance Calculator
        </h3>
        <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed mb-4">
          Health insurance is the #1 unexpected expense that derails FIRE plans. Quit your job,
          lose your employer coverage, face full market rates. This calculator adjusts your FI
          number to include what healthcare actually costs in early retirement.
        </p>
        <Link
          href="/tools/fire-health-insurance"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[8px] bg-[var(--color-primary)] text-white text-sm font-semibold no-underline transition-colors hover:bg-[var(--color-primary)]/90"
        >
          Open Calculator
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

      {/* ── CTA Block 2 ─────────────────────────────────────────── */}
      <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-6 mb-10">
        <p className="text-xs uppercase tracking-widest text-[var(--color-accent)] font-medium mb-2">
          Protect Your Retirement Progress
        </p>
        <h3 className="font-serif text-xl text-[var(--color-text-primary)] mb-2">
          401k Match Maximizer
        </h3>
        <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed mb-4">
          Your emergency fund protects you from short-term setbacks. Your 401k employer match
          accelerates your long-term wealth. Use this calculator to make sure you're capturing
          every dollar of free employer money before you invest anywhere else.
        </p>
        <Link
          href="/tools/401k-match-maximizer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[8px] bg-accent text-black text-sm font-semibold no-underline transition-colors hover:bg-accent/90"
        >
          Maximize Your 401k Match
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

      {/* ── Related guides ───────────────────────────────────────── */}
      <div className="pt-8 border-t border-[var(--color-primary)]/10">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium mb-4">
          Keep Reading
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/guides/fire-movement-explained"
            className="group flex items-center justify-between gap-3 bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div>
              <p className="font-sans font-semibold text-[var(--color-text-primary)] text-sm mb-1">
                The FIRE Framework
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Build the wealth that makes emergency funds and debt freedom possible.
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
            href="/guides/debt"
            className="group flex items-center justify-between gap-3 bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div>
              <p className="font-sans font-semibold text-[var(--color-text-primary)] text-sm mb-1">
                Debt Payoff Playbook
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Once your emergency fund is built, attack your debt with the best strategy.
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
    </main>
  );
}
