'use client'

import { useState, useEffect, type ReactNode } from 'react'
import Link from 'next/link'
import { useAnalytics } from '@/hooks/useAnalytics'

const PRO_STORAGE_KEY = 'grindstack_pro_access'

interface PremiumGateProps {
  children: ReactNode
  title?: string
}

export function PremiumGate({ children, title }: PremiumGateProps) {
  const [isPro, setIsPro] = useState<boolean | null>(null)
  const { trackProConversion } = useAnalytics()

  useEffect(() => {
    try {
      const stored = localStorage.getItem(PRO_STORAGE_KEY)
      setIsPro(stored === 'true')
    } catch {
      setIsPro(false)
    }
  }, [])

  // Show loading state while checking
  if (isPro === null) {
    return (
      <div className="animate-pulse h-64 bg-[var(--color-surface)] rounded-card border border-[var(--color-border)]" />
    )
  }

  // If Pro, show content
  if (isPro) {
    return <>{children}</>
  }

  // Show paywall
  return (
    <div className="relative">
      {/* Blurred content preview */}
      <div className="filter blur-sm pointer-events-none select-none opacity-50">
        {children}
      </div>

      {/* Paywall overlay */}
      <div className="absolute inset-0 flex items-center justify-center bg-[var(--color-bg)]/80 backdrop-blur-sm">
        <div className="max-w-md w-full mx-4 p-8 bg-[var(--color-surface)] rounded-card border border-[var(--color-border)] shadow-lg text-center">
          {/* Lock icon */}
          <div className="mb-6 inline-flex items-center justify-center w-14 h-14 rounded-full bg-[var(--color-primary)]/10">
            <svg
              className="w-7 h-7 text-[var(--color-text-primary)]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
              />
            </svg>
          </div>

          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-2">
            {title || 'Pro Calculator'}
          </h2>

          <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed mb-6">
            This calculator is part of GrindStack Pro. Upgrade to unlock access to all
            premium UK calculators including Visa Salary, Landlord Profit, and Crypto Tax.
          </p>

          <div className="space-y-3">
            <Link
              href="/api/stripe/checkout"
              onClick={() => trackProConversion(title ?? 'unknown')}
              className="block w-full py-3 px-6 rounded-[8px] bg-[var(--color-primary)] text-white font-semibold text-sm no-underline transition-colors hover:bg-[var(--color-primary)]/90"
            >
              Upgrade to Pro — £5/month
            </Link>
            <Link
              href="/pricing"
              className="block w-full py-3 px-6 rounded-[8px] border border-[var(--color-border)] text-[var(--color-text-primary)] font-semibold text-sm no-underline transition-colors hover:bg-[var(--color-surface)]"
            >
              View Pricing
            </Link>
          </div>

          {/* Demo mode toggle for testing */}
          <button
            onClick={() => {
              try {
                localStorage.setItem(PRO_STORAGE_KEY, 'true')
                setIsPro(true)
              } catch {
                // localStorage unavailable
              }
            }}
            className="mt-6 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] no-underline underline"
            aria-label="Enable demo mode"
          >
            Enable demo mode
          </button>
        </div>
      </div>
    </div>
  )
}
