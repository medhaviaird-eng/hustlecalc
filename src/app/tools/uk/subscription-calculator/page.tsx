import type { Metadata } from "next";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";
import { UkSubscriptionCalculator } from "@/components/calculators/UkSubscriptionCalculator";

export const metadata: Metadata = {
  title: "UK Subscription Calculator — GrindStack",
  description:
    "Track your monthly subscriptions, see total annual spend, identify unused subscriptions, and find potential savings. Includes UK presets like Netflix, Spotify, Amazon Prime, and gym memberships.",
};

export default function SubscriptionCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Subscription Calculator", description: "Track and calculate the annual cost of your UK subscriptions including streaming, software, and membership services.", url: "/tools/uk/subscription-calculator", category: "UK Finance" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK Subscription Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Keep track of every subscription — from streaming to software to gym memberships. See your total monthly and annual spend, and find subscriptions you can cancel to save money.
      </p>
      <div className="mb-16">
        <UkSubscriptionCalculator />
      </div>

      {/* FAQ */}
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Frequently Asked Questions</h2>
        <div className="flex flex-col gap-4">
          {[
            {
              q: "Why does subscription management matter?",
              a: "The average UK household spends over £1,000 per year on subscriptions — and many of those are forgotten or rarely used. Tracking them helps you cut waste and redirect money to savings or investments.",
            },
            {
              q: "What counts as an 'unused' subscription?",
              a: "The calculator flags any subscription you have not used in the last 60 days. You can update the 'last used' date for each subscription at any time — for example, if you use your gym regularly but forgot to mark it.",
            },
            {
              q: "How do I cancel a subscription?",
              a: "For streaming services (Netflix, Spotify, Disney+, etc.), log into your account, go to Account settings, and use the cancellation flow. Gym memberships typically require written notice — check your contract for the cancellation period (often 1-3 months). Software subscriptions can usually be cancelled via the provider's website.",
            },
            {
              q: "Are annual subscriptions cheaper?",
              a: "Often yes — many providers offer a discount when you pay annually instead of monthly. For example, Amazon Prime costs £95/year (£7.92/mo) versus £8.99/month. The calculator tracks monthly cost regardless of billing frequency.",
            },
            {
              q: "Should I cancel all unused subscriptions?",
              a: "Not necessarily — consider whether you might need the service again (e.g., streaming apps during a holiday) and whether the monthly cost is genuinely wasted. Some subscriptions (like cloud storage) may be worth keeping even if you do not use them daily.",
            },
            {
              q: "Do UK subscriptions include VAT?",
              a: "Most digital services (streaming, software, gaming) include VAT at 20% in the price shown. Physical goods and some services may have VAT added on top. The prices in this calculator are the prices you pay — approximate for budgeting purposes.",
            },
          ].map(({ q, a }) => (
            <div
              key={q}
              className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-5 flex flex-col gap-2"
            >
              <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">{q}</h3>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Related calculators */}
      <section>
        <h2 className="font-serif text-xl text-[var(--color-text-primary)] mb-4">Related Calculators</h2>
        <div className="flex flex-wrap gap-3">
          {[
            { name: "Budget Calculator", slug: "budget-calculator" },
            { name: "Cost of Living Calculator", slug: "cost-of-living-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Emergency Fund Calculator", slug: "emergency-fund-calculator" },
          ].map(({ name, slug }) => (
            <a
              key={slug}
              href={`/tools/uk/${slug}`}
              className="text-sm px-4 py-2 rounded-full border border-[var(--color-primary)]/30 bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-primary)] hover:text-white transition-colors"
            >
              {name}
            </a>
          ))}
        </div>
      </section>

      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              {
                "@type": "Question",
                name: "How much does the average UK household spend on subscriptions?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "The average UK household spends over £1,000 per year on subscriptions, though many of these go unused or are forgotten. Tracking them is the first step to reducing waste.",
                },
              },
              {
                "@type": "Question",
                name: "What counts as an unused subscription?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "The calculator flags subscriptions not used in the last 60 days. You can update the last-used date manually to reflect your actual usage pattern.",
                },
              },
              {
                "@type": "Question",
                name: "Are annual subscriptions cheaper than monthly?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Often yes. Many providers offer a discount when you pay annually. For example, Amazon Prime is £95/year versus £8.99/month.",
                },
              },
              {
                "@type": "Question",
                name: "Do UK subscription prices include VAT?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Most digital services include 20% VAT in the displayed price. Physical goods and some services may have VAT added separately.",
                },
              },
            ],
          }),
        }}
      />
    </main>
  );
}