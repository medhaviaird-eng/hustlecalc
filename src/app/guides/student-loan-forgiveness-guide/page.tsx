import type { Metadata } from "next";
import Link from "next/link";
import { generateArticleSchema, generateFAQSchema } from "@/lib/schemas";

export const metadata: Metadata = {
  title: "Student Loan Forgiveness Guide — GrindStack",
  description:
    "PSLF vs SAVE vs Standard repayment: a comprehensive guide to student loan forgiveness, income-driven payments, the 120-payment trap, and how to choose the right strategy.",
};

const articleSchema = generateArticleSchema({
  title: "Student Loan Forgiveness: PSLF vs SAVE vs Standard — What Actually Works",
  description:
    "PSLF vs SAVE vs Standard repayment: a comprehensive guide to student loan forgiveness, income-driven payments, the 120-payment trap, and how to choose the right strategy.",
  url: "/guides/student-loan-forgiveness-guide",
  publishDate: "2026-05-01",
  author: "GrindStack Team",
});

const faqItems = [
  {
    question: "What is the difference between PSLF and SAVE plan forgiveness?",
    answer:
      "PSLF (Public Service Loan Forgiveness) forgives your remaining federal student loan balance tax-free after 120 qualifying monthly payments while working full-time for a qualifying employer (government, non-profit, or public service). SAVE plan forgiveness is taxable and kicks in after 20-25 years of income-driven payments, depending on when you borrowed. The tax-free status of PSLF is a massive financial advantage — a $60,000 forgiven balance under PSLF costs you $0 in taxes; under SAVE it may cost you $15,000 or more in a tax bill the year forgiveness arrives.",
  },
  {
    question: "Who actually qualifies for PSLF?",
    answer:
      "To qualify for PSLF you must: (1) work full-time for a qualifying employer — federal, state, or local government; a 501(c)(3) non-profit; or another qualifying public service organization, (2) have federal Direct Loans (FFEL, Perkins, and most private loans do not qualify), (3) be on an income-driven repayment plan, and (4) make 120 qualifying payments. Part-time work, non-qualifying employers, and non-Direct loans are the most common reasons applications are denied. The Employment Certification Form is the most important document — submit it annually to confirm your employment qualifies.",
  },
  {
    question: "What happens if I don't qualify for PSLF — am I stuck with my loans forever?",
    answer:
      "Not necessarily. The SAVE (Saving on a Valuable Education) plan is the most aggressive income-driven repayment option currently available. Under SAVE, payments are tied to your income, and any remaining balance after 20-25 years of payments is forgiven. The key risk is that SAVE forgiveness is taxable as ordinary income in the year it's received — so a $70,000 forgiven balance could trigger a $15,000+ tax bill. Some strategies to manage this include saving for the tax event, using a Roth conversion in the years before forgiveness, or consulting a tax professional. Also note: SAVE is currently being recalculated due to court challenges, so monitor your payments and any plan changes closely.",
  },
  {
    question: "How do income-driven payments work under SAVE, and could they be $0?",
    answer:
      "Under the SAVE plan, your monthly payment is calculated as 10% of your discretionary income — defined as your adjusted gross income minus 225% of the federal poverty guideline for your family size. For a single filer earning $45,000/year with no other deductions, this works out to roughly $210/month instead of what might be $450 under the standard 10-year plan. If your income is very low relative to your family size, your payment can be $0. Critically, $0 payments count as qualifying payments for PSLF and SAVE forgiveness — so low-income workers in qualifying jobs can reach forgiveness without paying anything for years.",
  },
  {
    question: "What is the '120 payments trap' and how do I avoid it?",
    answer:
      "The 120 payments trap occurs when you've made 119 qualifying payments toward PSLF but then change jobs, move to a non-qualifying employer, or switch repayment plans — resetting your count to zero. Each payment plan switch, employer change, or paperwork error can cost you months of progress. To avoid it: submit the Employment Certification Form annually and any time you change employers; stay on an income-driven repayment plan throughout; confirm your employer is qualifying before you start (not after); and consider using the PSLF help tool on StudentAid.gov to verify your employment before committing years to a public service career.",
  },
];

const faqSchema = generateFAQSchema(faqItems);

export default function StudentLoanForgivenessGuidePage() {
  return (
    <main className="max-w-[720px] mx-auto px-6 py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] mb-6">
        <Link href="/guides" className="hover:text-[var(--color-text-primary)] transition-colors">
          Guides
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[var(--color-text-primary)]">Student Loan Forgiveness</span>
      </nav>

      {/* Category badge */}
      <div className="mb-4">
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-text-primary)] leading-none">
          Debt & Loans
        </span>
      </div>

      {/* Title */}
      <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-4">
        Student Loan Forgiveness: PSLF vs SAVE vs Standard
      </h1>

      {/* Intro */}
      <p className="text-[var(--color-text-secondary)] text-lg leading-relaxed mb-8">
        Student loan forgiveness is one of the most powerful financial programs the
        U.S. government offers — and one of the least understood. The difference
        between choosing the right repayment strategy and the wrong one can mean
        tens of thousands of dollars in actual cost. This guide cuts through the
        confusion.
      </p>

      {/* ── Section 1 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          The Three Paths: PSLF vs SAVE vs Standard
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          When you graduate with federal student loans, the Department of Education
          puts you on the Standard 10-Year Repayment Plan by default. That's the
          starting point — but for most borrowers, it is not the optimal destination.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          There are three meaningful paths forward, and the choice between them can
          determine whether you pay off your loans in 10 years, 20 years, or effectively
          never at all.
        </p>

        <div className="flex flex-col gap-4 mb-6">
          {/* Standard */}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              Standard 10-Year Repayment
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-2">
              Fixed monthly payments over 10 years. No forgiveness. You pay exactly
              what you owe with no surprises — but also no help. Best for: borrowers
              with small balances, high earners who don't qualify for income-driven
              plans, or anyone who wants certainty over optimization.
            </p>
            <p className="text-xs text-[var(--color-text-secondary)]">
              <strong>Total cost:</strong> Full balance + interest. <strong>Forgiven:</strong> Nothing.
            </p>
          </div>

          {/* SAVE */}
          <div className="rounded-card border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium mb-2">
              SAVE Plan (Income-Driven Repayment)
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-2">
              Payments set at 10% of discretionary income. Remaining balance forgiven
              after 20 years (undergraduate loans) or 25 years (graduate loans).
              Payments can be as low as $0. The catch: forgiven amounts are taxable
              as ordinary income in the year of forgiveness.
            </p>
            <p className="text-xs text-[var(--color-text-secondary)]">
              <strong>Total cost:</strong> 20-25 years of payments + a potential tax bomb.{" "}
              <strong>Forgiven:</strong> Remaining balance (taxable event).
            </p>
          </div>

          {/* PSLF */}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              Public Service Loan Forgiveness (PSLF)
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-2">
              For borrowers working full-time in qualifying public service (government,
              non-profits, public schools, military). 120 qualifying payments (10 years)
              on an income-driven plan, then the remainder is forgiven — completely
              tax-free thanks to the American Rescue Plan Act through 2025, with
              proposals to make it permanent.
            </p>
            <p className="text-xs text-[var(--color-text-secondary)]">
              <strong>Total cost:</strong> 10 years of income-driven payments.{" "}
              <strong>Forgiven:</strong> Everything remaining (tax-free).
            </p>
          </div>
        </div>
      </article>

      {/* ── Section 2 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          Who Qualifies for PSLF — And Who Doesn't
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          PSLF has strict requirements, and the most common reason applications are
          denied is a misunderstanding of those requirements before borrowers start
          down the path. Here's exactly what qualifies:
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Qualifying employers:</strong> Federal, state, local, or tribal
          government agencies. 501(c)(3) non-profit organizations. Other non-profits
          that provide qualifying public services (public health, education, legal
          services, public safety, social work). For-profit companies do not qualify
          even if they contract with government agencies.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Qualifying employment:</strong> Full-time employment (an average
          of at least 30 hours per week) at a qualifying organization. Part-time work
          at two qualifying organizations simultaneously that averages 30+ hours may
          also count. Employment does not need to be consecutive, but the 120 payments
          must be made while employed at a qualifying organization.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Qualifying loans:</strong> Only Direct Loans (Direct Subsidized,
          Direct Unsubsidized, Direct PLUS, Direct Consolidation) qualify. FFEL
          program loans, Perkins loans, and private student loans do not — but
          FFEL and Perkins loans can be consolidated into a Direct Consolidation
          Loan to become eligible. Note: consolidation resets your payment count
          for PSLF purposes, so time already paid may be lost.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>The most important action:</strong> Submit the PSLF Employment
          Certification Form annually and whenever you change jobs. This documents
          your qualifying employment and allows FedLoan Servicing (the current
          PSLF servicer) to track your qualifying payment count. Many borrowers
          lose years of progress simply because they never certified their employment.
        </p>
      </article>

      {/* ── Section 3 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          The 120 Qualifying Payments — and the Trap
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          PSLF requires 120 qualifying monthly payments. These are payments made:
          while employed full-time at a qualifying employer; under a qualifying
          repayment plan; for the full scheduled amount due; within 15 days of
          the due date; and while not in default.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Here is where the trap springs: each of those conditions must be true
          simultaneously. A single month where you were unemployed, had a payment
          late by more than 15 days, were on the wrong repayment plan, or worked
          for a non-qualifying employer is not a qualifying payment. These gaps
          are common and often invisible — until you're at payment 119 and
          realize you don't actually have 119 qualifying payments.
        </p>

        <div className="rounded-card border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/5 p-5 mb-6">
          <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium mb-3">
            Common Payment Count Reset Scenarios
          </p>
          <ul className="flex flex-col gap-2">
            {[
              "Switching from a non-profit to a for-profit company for even one month",
              "Being on a non-income-driven repayment plan (Standard, Extended, Graduated) when you should be on SAVE or IBR",
              "Missing a payment due date by more than 15 days — often caused by autopay failures",
              "Going into administrative forbearance, which pauses the clock on qualifying payments",
              "Consolidating FFEL loans into Direct after already having a qualifying payment history on them",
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

        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          The fix is simple but requires discipline: track your payment count
          proactively. Use the PSLF Help Tool on StudentAid.gov to get an official
          count of your qualifying payments. Certify your employment annually.
          Set up autopay AND verify it went through every single month.
        </p>
      </article>

      {/* ── CTA ──────────────────────────────────────────────────── */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-6 mb-10">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium mb-2">
          Calculate Your Path
        </p>
        <h3 className="font-serif text-xl text-[var(--color-text-primary)] mb-2">
          PSLF Forgiveness Calculator
        </h3>
        <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed mb-4">
          Enter your salary, loan balance, employer type, and years of qualifying
          employment to see whether PSLF, SAVE, or standard repayment saves you the
          most money — and when you'll hit forgiveness.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/tools/pslf-calculator"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[8px] bg-[var(--color-primary)] text-white text-sm font-semibold no-underline transition-colors hover:bg-[var(--color-primary)]/90"
          >
            Open PSLF Calculator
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
            href="/tools/debt"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[8px] bg-white text-[var(--color-text-primary)] text-sm font-semibold no-underline transition-colors border border-[var(--color-primary)]/20 hover:border-[var(--color-primary)]/40"
          >
            Debt Snowball vs Avalanche
          </Link>
        </div>
      </div>

      {/* ── Section 4 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          Why SAVE Forgiveness Can Be a Tax Bomb
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Under the SAVE plan, any remaining loan balance forgiven after 20-25 years
          of income-driven payments is treated as taxable income in the year of
          forgiveness. This is one of the most underappreciated traps in personal
          finance — and the magnitude of the tax bill can be significant.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Consider a teacher who spent 22 years on IBR/SAVE. Their income was modest
          early in their career (low payments), grew over time, but never quite
          paid down the principal. After 22 years, they have $45,000 forgiven.
          At a 22% marginal tax rate, that's a $9,900 tax bill in their forgiveness
          year — a bill they likely weren't planning for, because their loans were
          "being forgiven."
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Under PSLF, this tax bomb doesn't exist — the American Rescue Plan Act of
          2021 temporarily made PSLF forgiveness tax-free through the end of 2025,
          and legislative proposals are working to make this permanent. This is a
          concrete, dollar-valued argument for pursuing public service careers if
          you have significant student loan balances.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Strategies to manage the SAVE tax bomb include: contributing to pre-tax
          retirement accounts (401k, HSA) to reduce your AGI in the years leading
          up to forgiveness; setting aside savings specifically for the tax event;
          and potentially accelerating payoff in year 19 or 20 if the remaining
          balance is small enough that the interest saved exceeds the tax you'd
          pay on forgiveness.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          Note: The SAVE plan has faced legal challenges, and its future is subject
          to ongoing court proceedings. Keep a close eye on your servicer's
          communications and have a backup plan if SAVE is modified or eliminated.
        </p>
      </article>

      {/* ── Section 5 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          Choosing the Right Strategy: A Decision Framework
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The right student loan strategy depends on three variables: your loan
          balance, your income trajectory, and whether you work in qualifying
          public service. Here's a framework for making the call:
        </p>

        <div className="flex flex-col gap-4 mb-6">
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              PSLF is almost always the winner if...
            </p>
            <ul className="flex flex-col gap-2">
              {[
                "You work (or plan to work) for a government agency or qualifying non-profit",
                "Your loan balance is high relative to your income — a teacher with $60k in loans and $55k salary is the ideal PSLF candidate",
                "You expect your income to grow significantly over time — lower payments early, forgiveness later",
                "You have large family sizes — discretionary income is calculated against 225% of poverty line per family member",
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
              SAVE is the better path if...
            </p>
            <ul className="flex flex-col gap-2">
              {[
                "You work in the private sector and PSLF is not in your future",
                "You have a moderate loan balance that you could pay off in 15-20 years anyway",
                "You plan to use the 'tax bomb' savings strategy (pre-tax retirement contributions) to reduce your forgiveness amount",
                "You expect to have a low income for a significant portion of your repayment period (e.g., artists, academics, entrepreneurs)",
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

          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              Standard repayment wins if...
            </p>
            <ul className="flex flex-col gap-2">
              {[
                "Your loan balance is small enough that you'll pay it off in under 10 years regardless",
                "You have a high income and don't qualify for meaningful income-driven payment reductions",
                "You strongly prefer the certainty of a fixed payoff date over any forgiveness scenario",
                "You're close to paying off your loans and don't want to restart the clock",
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
        </div>
      </article>

      {/* ── Related guides ───────────────────────────────────────── */}
      <div className="pt-8 border-t border-[var(--color-primary)]/10">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium mb-4">
          Keep Reading
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/guides/debt"
            className="group flex items-center justify-between gap-3 bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
          >
            <div>
              <p className="font-sans font-semibold text-[var(--color-text-primary)] text-sm mb-1">
                The Debt Payoff Playbook
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                The psychology and strategy of paying off student loans faster.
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
                How loan forgiveness fits into a long-term wealth building plan.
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
