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
      <section
        style={{
          padding: '96px 24px 80px',
          textAlign: 'center',
          maxWidth: '900px',
          margin: '0 auto',
        }}
      >
        <h1
          className="font-serif"
          style={{
            fontSize: 'clamp(40px, 6vw, 64px)',
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
            color: 'var(--color-text-primary)',
            marginBottom: '20px',
          }}
        >
          Know your numbers.
          <br />
          Know what to do next.
        </h1>
        <p
          style={{
            fontSize: '18px',
            lineHeight: 1.65,
            color: 'var(--color-text-secondary)',
            maxWidth: '560px',
            margin: '0 auto 40px',
          }}
        >
          Financial calculators built for freelancers, side-hustlers, and FIRE pursuers.
          Not just a number — a plan.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="#categories" className="btn-primary">
            Browse Calculators
          </a>
          <a href="/tools/fire" className="btn-secondary">
            Start with FIRE Calculator
          </a>
        </div>

        {/* ── Waitlist Form ────────────────────────────────── */}
        <div
          style={{
            marginTop: '48px',
            padding: '32px 24px',
            backgroundColor: 'var(--color-surface)',
            borderRadius: '16px',
            border: '1px solid var(--color-border)',
            maxWidth: '480px',
            margin: '48px auto 0',
          }}
        >
          <p
            style={{
              fontSize: '14px',
              color: 'var(--color-primary)',
              fontWeight: 600,
              marginBottom: '8px',
            }}
          >
            Free FIRE Calculator PDF
          </p>
          <h2
            style={{
              fontSize: '22px',
              fontWeight: 600,
              color: 'var(--color-text-primary)',
              marginBottom: '12px',
              fontFamily: "'DM Sans', system-ui, sans-serif",
            }}
          >
            Get early access + free FIRE calculator PDF
          </h2>

          {status === 'success' ? (
            <div
              style={{
                padding: '16px 20px',
                backgroundColor: 'var(--color-success-10)',
                borderRadius: '8px',
                color: 'var(--color-success)',
                fontSize: '15px',
                fontWeight: 500,
              }}
            >
              You are on the list! Check your inbox for the PDF.
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  padding: '14px 16px',
                  fontSize: '15px',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text-primary)',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="btn-primary"
                style={{
                  width: '100%',
                  opacity: status === 'loading' ? 0.7 : 1,
                }}
              >
                {status === 'loading' ? 'Joining...' : 'Join the Waitlist'}
              </button>
              {status === 'error' && message && (
                <p style={{ color: 'var(--color-error)', fontSize: '13px' }}>{message}</p>
              )}
            </form>
          )}
          <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '12px' }}>
            No spam, ever. Unsubscribe anytime.
          </p>
        </div>
      </section>

      {/* ── Value Props ──────────────────────────────────────── */}
      <section
        aria-labelledby="value-props-heading"
        style={{
          padding: '0 24px 80px',
          maxWidth: '1280px',
          margin: '0 auto',
        }}
      >
        <h2 id="value-props-heading" className="sr-only">Why GrindStack</h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '20px',
          }}
        >
          {valueProps.map(({ icon, title, description }) => (
            <div key={title} className="card-subtle">
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--color-primary-8)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-primary)',
                  marginBottom: '14px',
                }}
              >
                {icon}
              </div>
              <h3
                style={{
                  fontSize: '16px',
                  fontWeight: 600,
                  color: 'var(--color-text-primary)',
                  marginBottom: '8px',
                  fontFamily: "'DM Sans', system-ui, sans-serif",
                }}
              >
                {title}
              </h3>
              <p
                style={{
                  fontSize: '14px',
                  lineHeight: 1.6,
                  color: 'var(--color-text-secondary)',
                }}
              >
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
        style={{
          padding: '64px 24px 96px',
          backgroundColor: 'var(--color-surface)',
          borderTop: '1px solid var(--color-border)',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <h2
            id="categories-heading"
            className="font-serif"
            style={{
              fontSize: 'clamp(28px, 4vw, 36px)',
              color: 'var(--color-text-primary)',
              marginBottom: '8px',
              textAlign: 'center',
            }}
          >
            Explore by category
          </h2>
          <p
            style={{
              fontSize: '16px',
              color: 'var(--color-text-secondary)',
              textAlign: 'center',
              marginBottom: '48px',
            }}
          >
            Find the right tool for where you are in your financial journey.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '20px',
            }}
          >
            {categories.map(({ href, label, description, tools, accent }) => (
              <Link
                key={href}
                href={href}
                style={{ textDecoration: 'none' }}
              >
                <article
                  className="card category-card"
                  style={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {/* Category accent bar */}
                  <div
                    style={{
                      width: '32px',
                      height: '4px',
                      borderRadius: '2px',
                      backgroundColor: accent,
                      marginBottom: '16px',
                    }}
                  />
                  <h3
                    className="font-serif"
                    style={{
                      fontSize: '20px',
                      color: 'var(--color-text-primary)',
                      marginBottom: '8px',
                    }}
                  >
                    {label}
                  </h3>
                  <p
                    style={{
                      fontSize: '14px',
                      lineHeight: 1.6,
                      color: 'var(--color-text-secondary)',
                      marginBottom: '16px',
                      flex: 1,
                    }}
                  >
                    {description}
                  </p>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    {tools.map((tool) => (
                      <li
                        key={tool}
                        style={{
                          fontSize: '13px',
                          color: 'var(--color-text-secondary)',
                          padding: '4px 0',
                          borderTop: '1px solid var(--color-border)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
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
      <footer
        style={{
          padding: '40px 24px',
          maxWidth: '1280px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px',
          textAlign: 'center',
        }}
      >
        <Link href="/" aria-label="GrindStack home" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg width="22" height="22" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M14 3L25.258 23H2.742L14 3Z" fill="var(--color-primary)" />
            <path d="M14 10L20.258 21H7.742L14 10Z" fill="var(--color-accent)" />
          </svg>
          <span className="font-serif" style={{ fontSize: '18px', color: 'var(--color-text-primary)' }}>
            GrindStack
          </span>
        </Link>
        <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
          Know your numbers. Know what to do next.
        </p>
        <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', maxWidth: '480px', lineHeight: 1.5 }}>
          &copy; {new Date().getFullYear()} GrindStack. All calculators are for educational purposes only.
          Not financial advice. Consult a licensed professional before making financial decisions.
        </p>
      </footer>
    </>
  )
}