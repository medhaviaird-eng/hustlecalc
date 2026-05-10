'use client'

import { useEffect } from 'react'
import { trackCalculatorUse } from '@/lib/analytics'

export function useCalculatorAnalytics(
  calculatorSlug: string,
  options?: {
    enabled?: boolean
  }
) {
  const enabled = options?.enabled ?? true

  useEffect(() => {
    if (!enabled) return

    const stored = sessionStorage.getItem(`calc_used_${calculatorSlug}`)
    if (stored) return

    trackCalculatorUse(calculatorSlug)
    sessionStorage.setItem(`calc_used_${calculatorSlug}`, 'true')
  }, [calculatorSlug, enabled])

  return {
    trackResult: (inputs: Record<string, string | number>) => {
      trackCalculatorUse(calculatorSlug, inputs)
    },
  }
}

export function trackCalculatorResult(
  calculatorSlug: string,
  inputs: Record<string, string | number>
) {
  trackCalculatorUse(calculatorSlug, inputs)
}