'use client'

import Link from 'next/link'
import { trackButtonClick } from '@/lib/analytics'

interface PricingCTAProps {
  href: string
  variant: 'primary' | 'secondary'
  label: string
  trackingLabel: string
}

export function PricingCTA({ href, variant, label, trackingLabel }: PricingCTAProps) {
  return (
    <Link
      href={href}
      onClick={() => trackButtonClick(trackingLabel, 'pricing page')}
      className={
        variant === 'primary'
          ? 'block w-full text-center py-3 px-6 rounded-[8px] bg-primary text-white font-semibold text-sm no-underline transition-colors hover:bg-primary/90'
          : 'block w-full text-center py-3 px-6 rounded-[8px] border border-border text-primary font-semibold text-sm no-underline transition-colors hover:bg-surface'
      }
    >
      {label}
    </Link>
  )
}
