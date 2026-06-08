import type { Metadata } from "next";
import { UkFreeTrialTracker } from "@/components/calculators/UkFreeTrialTracker";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Free Trial Tracker — GrindStack",
  description:
    "Track your free trials and see how much you'll pay if you don't cancel in time. Includes UK presets like Netflix, Spotify, Disney+, Amazon Prime, and more.",
};

export default function FreeTrialTrackerPage() {
  return (
    <main className="max-[1100px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK Free Trial Tracker", description: "Track your free trials and see how much you'll pay if you don't cancel in time. Includes UK presets like Netflix, Spotify, Disney+, Amazon Prime, and more.", url: "/tools/uk/free-trial-tracker", category: "UK Finance" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK Free Trial Tracker
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Lost track of free trials? This calculator tracks when each trial expires, shows how much you&apos;d pay if you don&apos;t cancel, and alerts you before you get charged.
      </p>
      <div className="mb-16">
        <UkFreeTrialTracker />
      </div>

      {/* FAQ */}
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Frequently Asked Questions</h2>
        <div className="flex flex-col gap-4">
          {[
            {
              q: "How does a free trial charge work?",
              a: "When you sign up for a free trial, you typically provide payment details. At the end of the trial period, you are automatically charged the standard subscription fee unless you cancel before the deadline. The charge recurs monthly or annually depending on the plan.",
            },
            {
              q: "How do I cancel a free trial?",
              a: "Go to the service's website, sign in, and find Account or Subscription settings. Look for 'Cancel subscription' or 'End membership'. Most services allow cancellation online without speaking to anyone. Do this before the trial ends — some services require you to cancel a day or two before the deadline to avoid being charged.",
            },
            {
              q: "Can I get a refund if I was charged after a free trial?",
              a: "Some services offer a short grace period (typically 3-7 days) during which you can request a refund if you were accidentally charged. Contact the service's customer support. For payments made through Apple App Store or Google Play, you can request a refund through their respective refund systems.",
            },
            {
              q: "Do free trial counts count as subscriptions for VAT?",
              a: "Free trials themselves do not incur VAT since no payment is made. However, once the trial converts to a paid subscription, VAT may be included in the price for digital services — most streaming and software services show prices inclusive of 20% UK VAT.",
            },
            {
              q: "Should I cancel free trials I'm not using?",
              a: "Yes — if you're not using a service during its free trial, cancel it immediately. You can always sign up again later when you actually want to use it (though you may not get the same trial offer). Cancel first, sign up again when needed.",
            },
            {
              q: "What's the average free trial length in the UK?",
              a: "Most UK streaming and music services offer 30-day free trials (Netflix, Spotify, Amazon Prime). Some software services offer 7-day trials (Adobe Creative Cloud). Sports and betting services sometimes offer shorter 48-72 hour trials. Always check the exact end date in your account.",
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
            { name: "Subscription Calculator", slug: "subscription-calculator" },
            { name: "Budget Calculator", slug: "budget-calculator" },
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
                name: "How does a free trial charge work?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "When you sign up for a free trial, you typically provide payment details. At the end of the trial period, you are automatically charged the standard subscription fee unless you cancel before the deadline.",
                },
              },
              {
                "@type": "Question",
                name: "How do I cancel a free trial?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Go to the service's website, sign in, and find Account or Subscription settings. Most services allow cancellation online without speaking to anyone. Cancel before the trial ends.",
                },
              },
              {
                "@type": "Question",
                name: "Can I get a refund if I was charged after a free trial?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Some services offer a short grace period during which you can request a refund. Contact the service's customer support, or request a refund through Apple App Store or Google Play if you paid via those platforms.",
                },
              },
            ],
          }),
        }}
      />
    </main>
  );
}
