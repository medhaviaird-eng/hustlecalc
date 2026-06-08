import type { Metadata } from "next";
import Link from "next/link";
import { generateArticleSchema, generateFAQSchema } from "@/lib/schemas";

export const metadata: Metadata = {
  title: "How to Calculate Your Real Hourly Rate — GrindStack",
  description:
    "Your nominal salary hides the true cost of your time. This guide walks through the hidden costs of employment, how to calculate your real hourly rate, and what it reveals about your life choices.",
};

const articleSchema = generateArticleSchema({
  title: "How to Calculate Your Real Hourly Rate (And Why It Changes Everything)",
  description:
    "Your nominal salary hides the true cost of your time. This guide walks through the hidden costs of employment, how to calculate your real hourly rate, and what it reveals about your life choices.",
  url: "/guides/real-hourly-rate-guide",
  publishDate: "2026-05-01",
  author: "GrindStack Team",
});

const faqItems = [
  {
    question: "Why does my nominal hourly rate differ so much from my real hourly rate?",
    answer:
      "Your nominal hourly rate divides your salary by 2,080 (the standard 40-hour work year). Your real hourly rate accounts for all the unpaid and hidden costs of your employment — commute time, unpaid lunch in many roles, overtime, the mental load of work schedules, professional clothing, and more. For most salaried workers, these hidden costs reduce effective pay by 25-40%.",
  },
  {
    question: "Should I use before-tax or after-tax income to calculate my real hourly rate?",
    answer:
      "Use after-tax (take-home) income as your base. Taxes are themselves a hidden cost of employment, but they obscure the calculation if included in the numerator. Once you have your after-tax income, subtract the hidden costs of employment to get your true take-home per hour. This gives you a number you can directly compare to the cost of a side hustle, a raise, or a job offer.",
  },
  {
    question: "Does a higher salary always mean a better real hourly rate?",
    answer:
      "No — and this is one of the most counterintuitive lessons in career finance. A $120,000 job that requires 60 hours a week, a 90-minute commute, business casual dress, and constant availability may have a worse real hourly rate than a $85,000 job with 40-hour weeks, remote flexibility, and casual dress. Always calculate the real hourly rate before accepting or rejecting any opportunity.",
  },
  {
    question: "How do I account for work-from-home costs in my real hourly rate?",
    answer:
      "Working from home shifts some costs rather than eliminating them — you may pay more for utilities, internet, a larger home, or office equipment. However, you typically save significantly on commute fuel, parking, professional clothing, and meals out. The math almost always favors remote work in terms of real hourly rate, but it's worth running the specific numbers for your situation.",
  },
  {
    question: "How does understanding real hourly rate change career decisions?",
    answer:
      "Once you calculate your real hourly rate, opportunities look completely different. A 20% raise that requires 15 extra commute hours per week might be a pay cut in real terms. A side hustle paying $50/hr gross might be worth $30/hr net after expenses and taxes — still better than your current real rate if that number is lower. It reframes every financial decision from 'how much' to 'how much per hour of my life.'",
  },
];

const faqSchema = generateFAQSchema(faqItems);

export default function RealHourlyRateGuidePage() {
  return (
    <main className="max-w-[720px] mx-auto px-6 py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] mb-6">
        <Link href="/guides" className="hover:text-[var(--color-text-primary)] transition-colors">
          Guides
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[var(--color-text-primary)]">Real Hourly Rate</span>
      </nav>

      {/* Category badge */}
      <div className="mb-4">
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-text-primary)] leading-none">
          Income
        </span>
      </div>

      {/* Title */}
      <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-4">
        How to Calculate Your Real Hourly Rate (And Why It Changes Everything)
      </h1>

      {/* Intro */}
      <p className="text-[var(--color-text-secondary)] text-lg leading-relaxed mb-8">
        Most people know their salary. Many know their hourly rate. Almost nobody knows
        their real hourly rate — and that's a problem, because it's the only number that
        tells you what your time is actually worth after the full cost of showing up to
        work is accounted for.
      </p>

      {/* ── Section 1 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          Why Your Nominal Rate Is a Fiction
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The standard hourly rate calculation is simple: take your annual salary, divide
          by 2,080 (40 hours × 52 weeks). A $75,000 salary becomes $36.06/hour. Clean,
          simple, and almost entirely meaningless.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          This number ignores the vast machinery of costs that your employer — and you —
          run just to make those hours possible. It ignores the commute that chews up
          10 hours a week you don't get paid for. It ignores the clothes you buy
          specifically for work. It ignores the meals you buy because you're too mentally
          drained to cook after a long day. It ignores the professional subscriptions,
          thedry cleaning, the parking, the childcare that kicks in earlier because of
          school schedules set for a 1950s single-income household.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          Your nominal rate tells you what your employer pays per hour. Your real hourly
          rate tells you what your life costs per hour you trade away for that salary.
          These two numbers are often shockingly different — and once you see them both,
          you can't unsee it.
        </p>
      </article>

      {/* ── Section 2 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          The Hidden Costs of Employment
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Here is the comprehensive accounting of costs that never appear on your pay stub
          but still get deducted from your real earnings:
        </p>

        <div className="flex flex-col gap-4 mb-6">
          {/* Commute */}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              Commute Time & Cost
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              A 45-minute each-way commute is 7.5 hours per week — nearly an extra full
              workday. At $30/hr real rate, that's $225/week in unpaid time, or roughly
              $11,700 per year. Add parking, fuel, tolls, or transit passes, and the
              real cost climbs higher still.
            </p>
          </div>

          {/* Work clothing */}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              Professional Clothing & Grooming
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              Business casual or professional wardrobes cost $1,000–$5,000/year more
              than casual clothing for most people. Dry cleaning, haircuts more
              frequently, shoes kept to a dress code — these are pure employment costs
              that a freelancer never absorbs.
            </p>
          </div>

          {/* Taxes */}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              The Tax Amplifier
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              Every dollar of raises you earn is taxed at your marginal rate — sometimes
              32-37% when state, federal, Social Security, and Medicare are combined.
              A $10,000 raise might net $6,300 in take-home pay. That means your
              employer is paying $10,000 for $6,300 of real benefit to you. Factor
              this into every comparison.
            </p>
          </div>

          {/* Work food */}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              "Work Food" Tax
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              People eat out significantly more when employed — grabbing breakfast
              because there's no time to make it, ordering lunch because you're at
              the office, picking up dinner on the way home because cooking feels
              impossible after a full workday. This behavioral cost easily adds
              $2,000–$4,000/year for the average worker.
            </p>
          </div>

          {/* Flexibility */}
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-2">
              Loss of Flexibility
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              The hardest cost to quantify but the most significant for many people:
              employment means your schedule is not entirely your own. Doctor's
              appointments require taking time off. Errands must happen on weekends.
              Children's school events may be impossible to attend. This constraint
              has a real value even if it's hard to price — and its absence, when
              you have it, has value too.
            </p>
          </div>
        </div>
      </article>

      {/* ── Section 3 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          How to Calculate YOUR Real Hourly Rate
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The formula is straightforward. Start with your actual take-home pay, then
          subtract your annual employment-related costs, then divide by the actual
          hours you're trading for that pay.
        </p>

        <div className="rounded-card border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/5 p-5 mb-6">
          <p className="text-xs uppercase tracking-wider text-[var(--color-accent)] font-medium mb-3">
            The Formula
          </p>
          <p className="font-mono text-sm text-[var(--color-text-primary)] leading-relaxed mb-3">
            Real Hourly Rate = (Annual Take-Home Pay − Annual Employment Costs) ÷ Actual Hours Worked
          </p>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Where Actual Hours Worked includes your commute, your pre-work prep time,
            any after-hours email checking, and the mental time you spend thinking
            about work even when you're not there.
          </p>
        </div>

        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Let's run a concrete example: consider someone earning $85,000/year salary,
          taking home roughly $60,000 after taxes, with a 40-minute each-way commute,
          business casual dress code, and a side food budget.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Annual employment costs:</strong><br />
          Commute (40 min/day × 230 workdays × $0.67/hr opportunity cost): ~$4,100<br />
          Fuel, parking, transit: ~$3,200<br />
          Extra professional clothing: ~$1,500<br />
          Work food premium: ~$2,000<br />
          <strong>Total hidden costs: ~$10,800</strong>
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Actual hours worked:</strong><br />
          Billable hours: 2,000 (40hr × 50 weeks)<br />
          Commute: 300 hours (40 min/day × 230 days)<br />
          Pre/post work mental overhead: ~150 hours<br />
          <strong>Total: ~2,450 hours</strong>
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Real hourly rate:</strong><br />
          ($60,000 − $10,800) ÷ 2,450 = <strong>$20.08/hr</strong>
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          That $85,000/year job looks like $36.06/hr on paper and $20.08/hr in reality.
          A 40% difference. That's not a rounding error — that's a different financial
          life.
        </p>
      </article>

      {/* ── CTA ──────────────────────────────────────────────────── */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-6 mb-10">
        <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] font-medium mb-2">
          Calculate Your Number
        </p>
        <h3 className="font-serif text-xl text-[var(--color-text-primary)] mb-2">
          Real Hourly Rate Calculator
        </h3>
        <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed mb-4">
          Enter your salary, commute, work expenses, and actual hours worked to get
          your true take-home rate per hour. The math may surprise you.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/tools/real-hourly-rate"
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
          <Link
            href="/tools/side-hustle-profit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[8px] bg-white text-[var(--color-text-primary)] text-sm font-semibold no-underline transition-colors border border-[var(--color-primary)]/20 hover:border-[var(--color-primary)]/40"
          >
            Side Hustle Calculator
          </Link>
        </div>
      </div>

      {/* ── Section 4 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          What Your Real Hourly Rate Reveals About Your Life
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Once you calculate your real hourly rate, it becomes a lens for every
          financial decision you make. Here's how it reframes the choices that
          seem cut-and-dried with raw income numbers:
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>A $15,000 raise that requires 20 extra commute hours per month.</strong>
          At first glance, a 15% raise on an $85k salary is a great deal. But if your
          real hourly rate is $20/hr, those 20 hours cost $400 in time — and $15,000
          is only $7,500 after taxes. The raise nets you $6,250/year but costs 240
          hours (12 extra work days) in commute time alone. The math may or may not
          work out depending on the details — but now you can actually calculate it.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Moving to a higher-paying city.</strong> San Francisco pays 40% more
          than Memphis for many roles. But housing costs 2.5x more. Your real hourly
          rate might barely change — or get worse — after accounting for the cost
          of the lifestyle required to work there.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>Outsourcing low-hourly-rate tasks.</strong> If your real hourly rate
          is $50/hr and a cleaner costs $25/hr, outsourcing cleaning is a pure
          wealth move: you're buying back an hour of your life at a 50% discount.
          Most people think about this backwards — they feel guilty for "paying
          someone else" rather than recognizing it as a financial optimization.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          <strong>The true cost of free.</strong> A free community event that requires
          a 90-minute drive each way, $15 in parking, and three hours of your evening
          costs about $150 at a $30/hr real rate. Whether that's worth it is a personal
          judgment — but now you can make it with open eyes rather than a vague sense
          that it was "free."
        </p>
      </article>

      {/* ── Section 5 ──────────────────────────────────────────────── */}
      <article className="mb-10">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-4">
          When a Higher Salary Isn't Actually Better
        </h2>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          The trap most people fall into is treating salary as the independent variable
          and everything else as fixed. But salary comes packaged with working
          conditions, and those conditions have a cost.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>When a higher salary is worse:</strong> An engineering manager job
          paying $150k but requiring 55-hour weeks, constant availability after hours,
          and a demanding commute might have a worse real hourly rate than a senior
          IC role at $120k with 40-hour weeks and full flexibility. The $30k salary
          difference is real. But if you're working 15 extra hours per week and
          spending 5 more hours in commute and prep, you're buying $30k of pretax
          income with 1,000 extra hours per year — at $30/hr. Not worth it unless
          the per-hour math genuinely works out.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
          <strong>When a lower salary is better:</strong> A job paying $60k with
          full remote flexibility, four weeks of paid vacation, and a 10-minute
          commute can easily have a better real hourly rate than a $90k job with
          a one-hour commute, mandatory five days in office, and two weeks of PTO.
          The commute savings alone (~$4,000/year in time and cash) and the
          flexibility premium often close most of that gap.
        </p>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          The goal isn't to always take the lower salary. The goal is to compare
          packages on an apples-to-apples basis — which requires knowing your
          real hourly rate in each scenario, not just the sticker price.
        </p>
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
                Use your real hourly rate to accelerate debt elimination.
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
                Build the income foundation that makes your real rate irrelevant.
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
