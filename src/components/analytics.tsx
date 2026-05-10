'use client'

declare global {
  interface Window {
    plausible?: (event: string, options?: { props?: Record<string, string | number | boolean> }) => void
  }
}

const domain = typeof window !== 'undefined'
  ? (process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ?? 'grindstack.io')
  : 'grindstack.io'

export function PlausibleAnalytics() {
  return (
    <script
      defer
      data-domain={domain}
      src="https://plausible.io/js/script.tagged-events.js"
    />
  )
}

export function trackCalculatorUse(calculatorSlug: string, inputs?: Record<string, string | number>) {
  if (typeof window === 'undefined' || !window.plausible) return

  window.plausible('Calculator Used', {
    props: {
      calculator: calculatorSlug,
      ...inputs,
    },
  })
}

export function trackConversion(event: string, properties?: Record<string, string | number>) {
  if (typeof window === 'undefined' || !window.plausible) return

  window.plausible(event, {
    props: properties,
  })
}

export function trackButtonClick(label: string, context?: string) {
  if (typeof window === 'undefined' || !window.plausible) return

  window.plausible('Button Click', {
    props: {
      label,
      context: context ?? 'unknown',
    },
  })
}