'use client'

import { useState, useEffect } from 'react'
import { useToast } from './ToastProvider'

export function ProPaywall({ children }: { children: React.ReactNode }) {
  const [isPro, setIsPro] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const { addToast } = useToast()

  useEffect(() => {
    const pro = localStorage.getItem('hustlecalc_pro')
    setIsPro(pro === 'true')
  }, [])

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const res = await fetch(`/api/stripe/checkout?email=${encodeURIComponent(email)}`)
      const data = await res.json()

      if (data.url) {
        window.location.href = data.url
      } else {
        addToast({ type: 'error', message: data.error || 'Something went wrong' })
        setLoading(false)
      }
    } catch {
      addToast({ type: 'error', message: 'Failed to start checkout' })
      setLoading(false)
    }
  }

  if (isPro) {
    return <>{children}</>
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-6">
          <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-[var(--color-warning)]/10 text-[var(--color-warning)] rounded-full">
            Pro Calculator
          </span>
        </div>
        <h2 className="font-serif text-3xl text-[var(--color-text-primary)] mb-3">
          Unlock this calculator
        </h2>
        <p className="text-[var(--color-text-secondary)] text-base mb-8 max-w-sm mx-auto">
          Get unlimited access to all Pro calculators including Visa Salary, Landlord Profit, and Crypto Tax for just £5/month.
        </p>

        {showLogin ? (
          <div className="space-y-4">
            <form onSubmit={handleSubscribe} className="space-y-3">
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 border border-[var(--color-primary)]/20 rounded-lg bg-[var(--color-bg)] text-[var(--color-text-primary)]"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Redirecting...' : 'Continue to Payment'}
              </button>
            </form>
            <p className="text-xs text-[var(--color-text-secondary)]">
              £5/month · Cancel anytime · Secure payment via Stripe
            </p>
            <button
              onClick={() => setShowLogin(false)}
              className="text-sm text-[var(--color-text-primary)]/70 hover:text-primary"
            >
              ← Back to info
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/10 rounded-lg p-6 text-left">
              <h3 className="font-semibold text-[var(--color-text-primary)] mb-3">What you get with Pro:</h3>
              <ul className="space-y-2 text-sm text-[var(--color-text-secondary)]">
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-[var(--color-success)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Access to 3 Pro calculators
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-[var(--color-success)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Unlimited calculations
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-[var(--color-success)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Screenshottable results
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-[var(--color-success)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Shareable URLs
                </li>
              </ul>
            </div>
            <button
              onClick={() => setShowLogin(true)}
              className="w-full btn-primary"
            >
              Get Pro for £5/month
            </button>
          </div>
        )}
      </div>
    </div>
  )
}