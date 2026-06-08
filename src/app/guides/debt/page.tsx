import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "The Debt Payoff Playbook — GrindStack",
  description:
    "A strategic framework for eliminating debt — covering the debt snowball vs avalanche debate, the hybrid approach, and the psychology of staying motivated on the path to debt freedom.",
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Does the debt snowball always work?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "The debt snowball works best as a behavior change tool. The quick wins from paying off small debts first build psychological momentum that keeps people consistent. Research on New Zealand's SNAP program showed that debt snowball participants had significantly higher completion rates than those using avalanche — even though snowball cost slightly more in interest.",
      },
    },
    {
      "@type": "Question",
      name: "Is it possible to use debt avalanche and still stay motivated?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. The key is to set milestone rewards at meaningful points — such as after eliminating each debt, not just at the very end. Some people also combine methods: avalanche for credit cards (where the math matters most) and snowball for car loans or personal loans where a quick win feels meaningful.",
      },
    },
    {
      "@type": "Question",
      name: "What is the hybrid debt payoff method?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "The hybrid method, sometimes called the 'balance-first' approach, pays off the debt with the highest balance first regardless of interest rate. This gives a genuine milestone milestone — you're literally making the biggest account disappear — while still generally targeting larger balances that represent more principal exposure.",
      },
    },
    {
      "@type": "Question",
      name: "When should you pay minimums and save vs pay off debt aggressively?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "A good rule of thumb: if your loan rate is higher than ~5-6%, paying off the debt is likely a better guaranteed return than most investing alternatives. If your loan rate is lower and you have stable employment, investing in a matched 401(k) for the employer match and building a 3-6 month emergency fund first may be the smarter move before making extra debt payments.",
      },
    },
    {
      "@type": "Question",
      name: "How do you prevent debt from coming back after paying it off?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "The most common reason debt returns is that the behavior that created it wasn't addressed. After paying off debt, keep the payment amount going into a savings account. Build a proper emergency fund. And critically, track your net worth monthly — watching it grow is a powerful behavioral reward that keeps you from backsliding.",
      },
    },
  ],
};

export default function DebtGuidePage() {
  return (
    <main className="max-w-[720px] mx-auto px-6 py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] mb-6">
        <Link href="/guides" className="hover:text-[var(--color-text-primary)] transition-colors">
          Guides
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[var(--color-text-primary)]">Debt Payoff Playbook</span>
      </nav>

      {/* Category badge */}
      <div className="mb-4">
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-text-primary)] leading-none">
          Debt & Loans
        </span>
      </div>

      {/* Title */}
      <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-4">
        The Debt Payoff Playbook
      </h1>

      {/* Intro */}
      <p className="text-[var(--color-text-secondary)] text-lg leading-relaxed mb-8">
        Debt is a weight. It limits your options, consumes your cash flow, and — worst of all —
        often makes you feel like you're making progress when the balance barely moves. This guide
        gives you the strategic and psychological tools to crush your debt faster than you thought
        possible.
      </p>

      {/* ── Section 1 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          Why the Debt Snowball Works Psychologically
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The debt snowball — paying off your smallest balance first, then rolling that payment
          into the next debt — was popularized by author Dave Ramsey. The mathematical case for
          it is thin: you will pay more interest than the avalanche method in almost every scenario.
          But the financial theory ignores one of the most powerful forces in human behavior:
          momentum.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Every debt you pay off is a proof point. It says: <em>the system works.</em> It proves
          that the sacrifices you're making are producing real, irreversible results. For people
          who have tried and failed to pay off debt before — who have felt the despair of making
          payments that barely move the needle — those early wins can be transformative.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Research on behavior change consistently shows that humans respond more strongly to
          frequency of reward than magnitude of reward. Paying off a $500 debt in two months,
          then a $1,500 debt in four months, creates a near-constant stream of small wins. The
          psychological reinforcement builds a habit before the habit has time to feel burdensome.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          The snowball also creates a geometric acceleration. Each time you pay off a debt, your
          effective payment power doubles or triples. The payment you were making to a $500 debt
          doesn't disappear — it gets added to the payment for your next target. This creates a
          visible snowball effect that keeps motivation high even in the later, harder stages.
        </p>
      </article>

      {/* ── Section 2 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          Why the Avalanche Saves the Most Money Mathematically
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The debt avalanche prioritizes your highest-interest debt first, regardless of balance
          size. Interest accrues as a percentage of the outstanding balance — which means a debt
          at 22% APR costs you far more per dollar owed than a debt at 5%, even if the 5% debt
          has a larger balance. By attacking the highest rate first, you reduce the total cost of
          carrying debt as fast as possible.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Here's a concrete example: imagine you have two debts. Credit Card A has a $2,000
          balance at 22% APR with a $60 minimum payment. Credit Card B has a $10,000 balance
          at 16% APR with a $200 minimum payment. Your extra payment capacity is $200/month.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>With avalanche:</strong> You put the full $200 extra toward Credit Card A.
          At 22% APR, you're eliminating $36.67/month in interest on that balance just by
          paying it down. Once Card A is gone, both minimums ($260) plus the extra ($200)
          attack Card B — totaling $460/month.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>With snowball:</strong> Card A still gets the extra — so the math is identical
          in this scenario because the smallest balance is also the highest rate. But if Card B
          had been the smaller balance at 16%, snowball would have you attacking it first while
          22% interest compounded on Card A in the background — costing you real money every
          single month.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          In most real-world scenarios with three or more debts, the avalanche saves between
          10% and 40% more in total interest compared to snowball. If you're the type of
          person who doesn't need external motivation and can stay consistent for years, the
          avalanche is almost always the better financial choice.
        </p>
      </article>

      {/* ── Section 3 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          Which Method Should You Choose?
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The right choice depends on your financial situation and — critically — your personality.
          Here's a simple decision framework:
        </p>

        <div className="flex flex-col gap-4 mb-6">
          {/* Snowball recommendation */}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              Choose Snowball If...
            </p>
            <ul className="flex flex-col gap-2">
              {[
                "You've tried paying off debt before and struggled to stay consistent",
                "You have multiple debts of very different sizes (e.g. one $30k and several under $2k)",
                "You find visible progress motivating",
                "Your debts have similar interest rates (reducing the math difference between methods)",
                "You're naturally risk-averse and want the psychological safety of guaranteed wins",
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

          {/* Avalanche recommendation */}
          <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium mb-2">
              Choose Avalanche If...
            </p>
            <ul className="flex flex-col gap-2">
              {[
                "Your debts have significantly different interest rates (e.g. 22% cards vs 5% student loans)",
                "You can stay motivated without early wins — you're playing a long game",
                "You want to minimize the total amount you'll pay over the life of the debt",
                "You've built a substantial emergency fund and rarely carry new balances",
                "You're financially confident and don't need emotional validation from your payoff plan",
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
        </div>

        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          One important caveat: neither method works without an emergency fund. If you're
          one unexpected expense away from adding a new balance to your credit card, the best
          debt payoff plan in the world will fail. Build your emergency fund before going
          aggressive on extra payments.
        </p>
      </article>

      {/* ── Section 4 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          The Hybrid Approach: Highest Balance First
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Somewhere between the math-first avalanche and the momentum-first snowball lies a
          middle path that many financial planners quietly endorse: paying off the debt with the
          largest balance first, regardless of interest rate. This is sometimes called the
          "balance-first" or "big-balance" method.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The logic is straightforward. The largest balance typically represents the most
          significant psychological burden — it's the balance that people fixate on, the one
          that feels like it defines their financial situation. Paying it off, even if it's
          not the highest-rate debt, produces the most dramatic milestone of the payoff journey.
          Your debt count drops by one. The total number of accounts you're managing shrinks.
          The psychological impact is significant.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          In most cases, large-balance debts also have lower rates — mortgages, car loans, and
          large student loans are typically at lower rates than credit cards. This means the
          math penalty for balance-first is usually smaller than the penalty for snowball, while
          the psychological reward is larger. You get most of the math benefits with a meaningful
          emotional milestone.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          The hybrid approach also tends to produce a better story. Your payoff narrative becomes:
          "I paid off my mortgage early," rather than "I paid off eight credit cards over three
          years." That story sticks with you and shapes your financial identity for years after.
        </p>
      </article>

      {/* ── CTA ──────────────────────────────────────────────────── */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-6 mb-10">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium mb-2">
          Calculate Your Path
        </p>
        <h3 className="font-serif text-xl text-[var(--color-text-primary)] mb-2">
          Debt Snowball vs Avalanche Calculator
        </h3>
        <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed mb-4">
          Enter your debts and see exactly how much time and money each strategy would save you.
          The calculator runs both methods in real time.
        </p>
        <Link
          href="/tools/debt-snowball-vs-avalanche"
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

      {/* ── Section 5: Practical Tips ────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          The One Rule That Matters More Than the Method
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Any debt payoff method fails without one underlying habit: paying more than the minimum.
          Not just when you feel motivated. Not just in good months. Every single month,
          regardless of circumstances.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The minimum payment is designed to keep you in debt for as long as possible. It maximizes
          the lender's return on your account. The moment you commit to paying some fixed amount
          above the minimum — even $25 — you've broken the lender's business model and started
          building actual wealth.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          Automate your extra payments the day after you get paid. Set it and forget it. When
          the extra payment happens automatically, you don't have to make a monthly decision
          about whether to skip it. The debt gets smaller every single month, on schedule,
          regardless of how you feel that day. That mechanical consistency beats every clever
          strategy ever invented.
        </p>
      </article>

      {/* ── Related guides ───────────────────────────────────────── */}
      <div className="pt-8 border-t border-[var(--color-primary)]/10">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium mb-4">
          Keep Reading
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/guides/income"
            className="group flex items-center justify-between gap-3 bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div>
              <p className="font-sans font-semibold text-[var(--color-text-primary)] text-sm mb-1">
                Know Your Real Number
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Understand your true earning power to accelerate debt payoff.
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
                Build the wealth that makes debt irrelevant long-term.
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

      {/* FAQ schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
    </main>
  );
}
