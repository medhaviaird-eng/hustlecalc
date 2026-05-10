'use client'

export function PlausibleAnalytics() {
  const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ?? 'grindstack.io'

  return (
    <script
      defer
      data-domain={domain}
      src="https://plausible.io/js/script.tagged-events.js"
    />
  )
}
