'use client'

import { useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function SuccessContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const sessionId = searchParams?.get('session_id') ?? null

  useEffect(() => {
    // Set Pro status in localStorage
    localStorage.setItem('hustlecalc_pro', 'true')

    // In production, verify with backend using session_id
    // For now, redirect after 3 seconds
    const timer = setTimeout(() => {
      router.push('/')
    }, 3000)

    return () => clearTimeout(timer)
  }, [router, sessionId])

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-6">
          <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>
        <h1 className="font-serif text-3xl text-primary mb-3">
          Welcome to Pro!
        </h1>
        <p className="text-secondary text-base mb-8">
          Your subscription is active. You now have full access to all Pro calculators.
        </p>
        <div className="bg-surface border border-primary/10 rounded-lg p-6 mb-8">
          <p className="text-sm text-secondary mb-4">
            You can access Pro calculators now. Redirecting to home in a few seconds...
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
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-secondary">Loading...</p>
      </div>
    }>
      <SuccessContent />
    </Suspense>
  )
}
