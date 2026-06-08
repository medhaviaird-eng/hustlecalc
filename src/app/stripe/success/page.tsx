'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { trackEvent } from '@/lib/analytics'

function SuccessContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const sessionId = searchParams?.get('session_id') ?? null
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying')

  useEffect(() => {
    if (!sessionId) {
      setStatus('error')
      return
    }

    const verifyAndGrant = async () => {
      try {
        const res = await fetch('/api/stripe/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId }),
        })
        const data = await res.json()

        if (data.verified) {
          trackEvent('Pro Upgrade Success')
          localStorage.setItem('grindstack_pro_access', 'true')
          localStorage.setItem('hustlecalc_pro', 'true')
          setStatus('success')
        } else {
          console.error('Session not verified:', data.reason)
          setStatus('error')
        }
      } catch (err) {
        console.error('Verification failed:', err)
        setStatus('error')
      }
    }

    verifyAndGrant()
  }, [sessionId])

  useEffect(() => {
    if (status === 'success') {
      const timer = setTimeout(() => router.push('/'), 3000)
      return () => clearTimeout(timer)
    }
    if (status === 'error') {
      const timer = setTimeout(() => router.push('/pricing'), 5000)
      return () => clearTimeout(timer)
    }
  }, [status, router])

  if (status === 'verifying') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <div className="w-16 h-16 mx-auto bg-info/10 rounded-full flex items-center justify-center animate-pulse">
              <svg className="w-8 h-8 text-info animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
          </div>
          <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-3">
            Verifying your subscription...
          </h1>
          <p className="text-[var(--color-text-secondary)] text-base">
            Please wait while we confirm your payment.
          </p>
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <div className="w-16 h-16 mx-auto bg-error/10 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-error" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
          </div>
          <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-3">
            Something went wrong
          </h1>
          <p className="text-[var(--color-text-secondary)] text-base mb-8">
            We could not verify your payment. Please contact support or try again.
          </p>
          <a href="/pricing" className="btn-primary">Back to Pricing</a>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-6">
          <div className="w-16 h-16 mx-auto bg-success/10 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>
        <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-3">
          Welcome to Pro!
        </h1>
        <p className="text-[var(--color-text-secondary)] text-base mb-8">
          Your subscription is active. You now have full access to all Pro calculators.
        </p>
        <div className="bg-[var(--color-surface)] border border-[var(--color-primary)]/10 rounded-lg p-6 mb-8">
          <p className="text-sm text-[var(--color-text-secondary)] mb-4">
            Redirecting to home in a few seconds...
          </p>
          <div className="flex justify-center">
            <a href="/" className="btn-primary">
              Go to Home
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <p className="text-[var(--color-text-secondary)]">Loading...</p>
      </div>
    }>
      <SuccessContent />
    </Suspense>
  )
}