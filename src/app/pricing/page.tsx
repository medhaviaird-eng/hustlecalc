import type { Metadata } from 'next'
import Link from 'next/link'
import { Check } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Pricing — GrindStack Pro',
  description: 'Upgrade to GrindStack Pro for £5/month. Get access to premium UK calculators including Visa Salary, Landlord Profit, and Crypto Tax.',
}

const freeFeatures = [
  'Access to all free calculators',
  'Screenshottable results',
  'Shareable calculation URLs',
  'Rule-based financial advice',
  'Educational guides',
]

const proFeatures = [
  'Everything in Free',
  'Visa Salary Calculator (UK)',
  'Landlord Profit Calculator (UK)',
  'Crypto Tax Calculator (UK)',
  'Priority support',
  'Early access to new calculators',
]

export default function PricingPage() {
  return (
    <main className="max-w-[960px] mx-auto px-6 py-12">
      {/* Category badge */}
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          Pricing
        </span>
      </div>

      {/* Page title */}
      <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-3">
        Simple, transparent pricing
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-12">
        Start free. Upgrade when you need the tools that matter for your financial situation.
      </p>

      {/* Pricing cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
        {/* Free tier */}
        <div className="bg-[var(--color-surface)] rounded-card border border-[var(--color-border)] p-8">
          <div className="mb-6">
            <h2 className="font-sans font-semibold text-xl text-[var(--color-text-primary)] mb-2">Free</h2>
            <p className="text-[var(--color-text-secondary)] text-sm">For everyone</p>
          </div>

          <div className="mb-8">
            <span className="font-serif text-4xl text-[var(--color-text-primary)]">£0</span>
            <span className="text-[var(--color-text-secondary)] text-sm ml-1">/month</span>
          </div>

          <Link
            href="/"
            className="block w-full text-center py-3 px-6 rounded-[8px] border border-[var(--color-border)] text-[var(--color-text-primary)] font-semibold text-sm no-underline transition-colors hover:bg-[var(--color-surface)]"
          >
            Get Started Free
          </Link>

          <ul className="mt-8 space-y-3">
            {freeFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-3 text-sm">
                <Check className="w-4 h-4 text-[var(--color-text-primary)] flex-shrink-0 mt-0.5" />
                <span className="text-[var(--color-text-secondary)]">{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Pro tier */}
        <div className="bg-[var(--color-surface)] rounded-card border-2 border-primary p-8 relative">
          {/* Pro badge */}
          <div className="absolute -top-3 left-6">
            <span className="inline-block bg-[var(--color-primary)] text-[var(--color-white)] text-xs font-semibold px-3 py-1 rounded-full">
              PRO
            </span>
          </div>

          <div className="mb-6">
            <h2 className="font-sans font-semibold text-xl text-[var(--color-text-primary)] mb-2">Pro</h2>
            <p className="text-[var(--color-text-secondary)] text-sm">For UK professionals</p>
          </div>

          <div className="mb-8">
            <span className="font-serif text-4xl text-[var(--color-text-primary)]">£5</span>
            <span className="text-[var(--color-text-secondary)] text-sm ml-1">/month</span>
          </div>

          <Link
            href="/api/stripe/checkout"
            className="block w-full text-center py-3 px-6 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-white)] font-semibold text-sm no-underline transition-colors hover:bg-[var(--color-primary)]/90"
          >
            Upgrade to Pro
          </Link>

          <ul className="mt-8 space-y-3">
            {proFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-3 text-sm">
                <Check className="w-4 h-4 text-[var(--color-text-primary)] flex-shrink-0 mt-0.5" />
                <span className={feature.startsWith('Everything') || feature.startsWith('Priority') || feature.startsWith('Early') ? 'text-[var(--color-text-secondary)]' : 'text-[var(--color-text-primary)] font-medium'}>
                  {feature}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* FAQ */}
      <section className="mt-16 max-w-2xl mx-auto">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6 text-center">
          Frequently asked questions
        </h2>

        <div className="space-y-6">
          <div>
            <h3 className="font-sans font-semibold text-[var(--color-text-primary)] text-base mb-2">
              What calculators are Pro-only?
            </h3>
            <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
              The three Pro calculators are the Visa Salary Calculator (for Skilled Worker visa applications),
              Landlord Profit Calculator (for UK property investors), and Crypto Tax Calculator
              (for HMRC Capital Gains Tax on crypto assets). All other calculators remain free.
            </p>
          </div>

          <div>
            <h3 className="font-sans font-semibold text-[var(--color-text-primary)] text-base mb-2">
              Is there a yearly discount?
            </h3>
            <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
              Yearly billing is not yet available. We will add this option soon.
            </p>
          </div>

          <div>
            <h3 className="font-sans font-semibold text-[var(--color-text-primary)] text-base mb-2">
              Can I cancel anytime?
            </h3>
            <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
              Yes, you can cancel your subscription at any time. You will retain access
              until the end of your billing period.
            </p>
          </div>

          <div>
            <h3 className="font-sans font-semibold text-[var(--color-text-primary)] text-base mb-2">
              How do I access Pro calculators after subscribing?
            </h3>
            <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
              After subscribing, you will receive an email with a link to activate your Pro access.
              The Pro calculators will unlock automatically.
            </p>
          </div>
        </div>
      </section>

      {/* Back link */}
      <div className="mt-12 text-center">
        <Link href="/" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] no-underline">
          &larr; Back to calculators
        </Link>
      </div>
    </main>
  )
}
