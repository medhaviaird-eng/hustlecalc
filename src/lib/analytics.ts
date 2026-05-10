// Plausible Analytics helpers
// Data-domain is configured via NEXT_PUBLIC_PLAUSIBLE_DOMAIN env var

export function trackEvent(eventName: string, props?: Record<string, string | number | boolean>) {
  if (typeof window === 'undefined') return
  const win = window as unknown as { plausible?: (name: string, opts?: { props?: Record<string, string | number | boolean> }) => void }
  if (win.plausible) {
    win.plausible(eventName, { props })
  }
}

export function trackCalculator(name: string) {
  trackEvent('Calculator Used', { name })
}

// Alias for existing code that uses trackCalculatorUse
export function trackCalculatorUse(slug: string, inputs?: Record<string, string | number>) {
  trackEvent('Calculator Used', { slug, ...inputs })
}

export function trackProConversion(calculatorName: string) {
  trackEvent('Pro Upgrade Clicked', { calculator: calculatorName })
}

export function trackPageView() {
  trackEvent('Pageview')
}

export function trackButtonClick(label: string, context?: string) {
  trackEvent('Button Click', { label, context: context ?? '' })
}