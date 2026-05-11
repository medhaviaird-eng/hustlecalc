// Plausible Analytics helpers
// Data-domain is configured via NEXT_PUBLIC_PLAUSIBLE_DOMAIN env var

const USER_ID_KEY = 'gs_user_id'

export function getOrCreateUserId(): string | undefined {
  if (typeof window === 'undefined') return undefined

  const stored = localStorage.getItem(USER_ID_KEY)
  if (stored) return stored

  const newId = crypto.randomUUID()
  localStorage.setItem(USER_ID_KEY, newId)
  return newId
}

function buildEventProps(props?: Record<string, string | number | boolean>) {
  const userId = getOrCreateUserId()
  if (!userId) return props
  return { ...props, userId }
}

export function trackEvent(eventName: string, props?: Record<string, string | number | boolean>) {
  if (typeof window === 'undefined') return
  const win = window as unknown as { plausible?: (name: string, opts?: { props?: Record<string, string | number | boolean> }) => void }
  if (win.plausible) {
    win.plausible(eventName, { props: buildEventProps(props) })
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