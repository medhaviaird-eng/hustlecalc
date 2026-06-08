'use client'

import { useState } from 'react'
import Link from 'next/link'

const valueProps = [
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
    title: 'Rule-Based Advice',
    description: 'Every result comes with a clear interpretation — not just a number, but guidance on what to do next.',
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M9 21V9" />
      </svg>
    ),
    title: 'Screenshottable Results',
    description: 'Results are designed to look great on your screen — share a screenshot on Twitter, in a group chat, or to a client.',
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
    ),
    title: 'Shareable URLs',
    description: 'Every calculation gets a shareable link. Paste it in a DM, a proposal, or a Slack thread — the recipient sees your full inputs and output.',
  },
]

const categories = [
  {
    href: '/tools/income',
    label: 'Income & Freelance',
    description: 'Calculate take-home pay, project rates, and quarterly tax estimates for self-employed income.',
    tools: ['Day Rate Calculator', 'Quarterly Tax Estimator', 'Net to Gross Converter'],
    accent: 'var(--color-success)',
  },
  {
    href: '/tools/fire',
    label: 'FIRE & Retirement',
    description: 'Figure out when you can realistically retire — and what it takes to get there.',
    tools: ['FIRE Calculator', 'Savings Rate Optimizer', 'Safe Withdrawal Estimator'],
    accent: 'var(--color-primary)',
  },
  {
    href: '/tools/debt',
    label: 'Debt & Loans',
    description: 'See the fastest path out of student loans, credit cards, or car payments.',
    tools: ['Debt Snowball Planner', 'Loan Payoff Comparison', 'Interest Saved Calculator'],
    accent: 'var(--color-error)',
  },
  {
    href: '/tools/investments',
    label: 'Investments & Risk',
    description: 'Understand portfolio growth, risk exposure, and investment performance.',
    tools: ['Compound Growth Visualizer', 'Risk Tolerance Quiz', 'Portfolio Rebalancer'],
    accent: 'var(--color-accent)',
  },
  {
    href: '/tools/special',
    label: 'Special Tools',
    description: 'One-of-a-kind calculators for side hustles, business finances, and specific life goals.',
    tools: ['Side Hustle Break-Even', 'SaaS Pricing Tool', 'Rent vs. Buy Evaluator'],
    accent: 'var(--color-special)',
  },
]

export default function HomePage() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('loading')
    setMessage('')

    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      if (response.ok) {
        setStatus('success')
        setMessage('You are on the list!')
        setEmail('')
      } else {
        setStatus('error')
        setMessage(data.error || 'Something went wrong')
      }
    } catch {
      setStatus('error')
      setMessage('Failed to subscribe. Please try again.')
    }
  }

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="py-24 px-6 text-center max-w-[900px] mx-auto">
        <h1 className="font-serif text-[clamp(40px,6vw,64px)] leading-[1.1] tracking-tight text-[var(--color-text-primary)] mb-5">
          Know your numbers.
          <br />
          Know what to do next.
        </h1>
        <p className="text-base leading-relaxed text-[var(--color-text-secondary)] max-w-[560px] mx-auto mb-10">
          Financial calculators built for freelancers, side-hustlers, and FIRE pursuers.
          Not just a number — a plan.
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <a href="#categories" className="btn-primary">
            Browse Calculators
          </a>
          <a href="/tools/fire" className="btn-secondary">
            Start with FIRE Calculator
          </a>
        </div>

        {/* ── Waitlist Form ────────────────────────────────── */}
        <div className="mt-12 p-8 bg-[var(--color-surface)] rounded-2xl border border-[var(--color-border)] max-w-[480px] mx-auto">
          <p className="text-xs text-[var(--color-text-primary)] font-semibold mb-2">
            Free FIRE Calculator PDF
          </p>
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-3 font-sans">
            Get early access + free FIRE calculator PDF
          </h2>

          {status === 'success' ? (
            <div className="p-4 bg-[var(--color-success)]/10 rounded-lg text-[var(--color-success)] text-sm font-medium">
              You are on the list! Check your inbox for the PDF.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="p-4 text-base border border-[var(--color-border)] rounded-lg bg-[var(--color-bg)] text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="btn-primary w-full opacity-70"
              >
                {status === 'loading' ? 'Joining...' : 'Join the Waitlist'}
              </button>
              {status === 'error' && message && (
                <p className="text-[var(--color-error)] text-xs">{message}</p>
              )}
            </form>
          )}
          <p className="text-xs text-[var(--color-text-secondary)] mt-3">
            No spam, ever. Unsubscribe anytime.
          </p>
        </div>
      </section>

      {/* ── Value Props ──────────────────────────────────────── */}
      <section
        aria-labelledby="value-props-heading"
        className="px-6 pb-20 max-w-[1280px] mx-auto"
      >
        <h2 id="value-props-heading" className="sr-only">Why GrindStack</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-5">
          {valueProps.map(({ icon, title, description }) => (
            <div key={title} className="card-subtle">
              <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)]/10 flex items-center justify-center text-[var(--color-primary)] mb-3">
                {icon}
              </div>
              <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-2 font-sans">
                {title}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--color-text-secondary)]">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Categories ────────────────────────────────────────── */}
      <section
        id="categories"
        aria-labelledby="categories-heading"
        className="py-16 px-6 bg-[var(--color-surface)] border-t border-b border-[var(--color-border)]"
      >
        <div className="max-w-[1280px] mx-auto">
          <h2
            id="categories-heading"
            className="font-serif text-[clamp(28px,4vw,36px)] text-[var(--color-text-primary)] mb-2 text-center"
          >
            Explore by category
          </h2>
          <p className="text-base text-[var(--color-text-secondary)] text-center mb-12">
            Find the right tool for where you are in your financial journey.
          </p>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-5">
            {categories.map(({ href, label, description, tools, accent }) => (
              <Link
                key={href}
                href={href}
                className="no-underline"
              >
                <article className="card category-card h-full flex flex-col">
                  {/* Category accent bar */}
                  <div
                    className="w-8 h-1 rounded-sm mb-4"
                    style={{ backgroundColor: accent }}
                  />
                  <h3 className="font-serif text-lg text-[var(--color-text-primary)] mb-2">
                    {label}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--color-text-secondary)] mb-4 flex-1">
                    {description}
                  </p>
                  <ul className="list-none p-0 m-0">
                    {tools.map((tool) => (
                      <li
                        key={tool}
                        className="text-xs text-[var(--color-text-secondary)] py-1 border-t border-[var(--color-border)] flex items-center gap-1.5"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                          <path d="M2 6l3 3 5-5" stroke="var(--color-primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {tool}
                      </li>
                    ))}
                  </ul>
                </article>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────── */}
      <footer className="py-10 px-6 max-w-[1280px] mx-auto flex flex-col items-center gap-3 text-center">
        <Link href="/" aria-label="GrindStack home" className="no-underline flex items-center gap-2">
          <svg width="22" height="22" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M14 3L25.258 23H2.742L14 3Z" fill="var(--color-primary)" />
            <path d="M14 10L20.258 21H7.742L14 10Z" fill="var(--color-accent)" />
          </svg>
          <span className="font-serif text-lg text-[var(--color-text-primary)]">
            GrindStack
          </span>
        </Link>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Know your numbers. Know what to do next.
        </p>
        <p className="text-xs text-[var(--color-text-secondary)] max-w-[480px] leading-relaxed">
          &copy; {new Date().getFullYear()} GrindStack. All calculators are for educational purposes only.
          Not financial advice. Consult a licensed professional before making financial decisions.
        </p>
      </footer>
    </>
  )
}