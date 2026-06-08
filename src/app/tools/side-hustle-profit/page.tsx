import type { Metadata } from "next";
import Link from "next/link";
import { SideHustleProfitCalculator } from "@/components/calculators/SideHustleProfitCalculator";

export const metadata: Metadata = {
  title: "Side Hustle Profit Calculator — GrindStack",
  description:
    "Calculate your true net profit from any side hustle. Account for platform fees, vehicle costs, equipment, and taxes to see if it's worth your time.",
};

const faqItems = [
  {
    question: "How do I calculate my side hustle's true profit?",
    answer:
      "Start with your gross revenue, then subtract platform fees (Uber takes 25%, Upwork takes 10%, etc.), vehicle or equipment expenses, and estimated taxes. The result is your true net profit. GrindStack's calculator does all of this automatically.",
  },
  {
    question: "What platform fee should I use?",
    answer:
      "Most gig platforms take a cut of each transaction. Uber and Lyft typically take around 25%, DoorDash around 20%, Upwork and Fiverr around 10%, and Etsy around 6%. Select your platform from the dropdown to auto-fill the fee, or choose 'Other' to enter a custom percentage.",
  },
  {
    question: "How do I estimate my tax rate as a freelancer?",
    answer:
      "Freelancers typically owe both federal income tax and self-employment tax (15.3% for FICA). A combined federal + state marginal rate of 20–30% is common for most income levels. If you're in a higher bracket, use 30–35%. The calculator uses your estimate to show after-tax net income.",
  },
  {
    question: "Is my side hustle 'worth it' if the net hourly rate is low?",
    answer:
      "A low net hourly rate doesn't automatically mean a side hustle isn't worth it — consider flexibility, enjoyment, skill development, and tax advantages (like writing off equipment). But if your goal is pure income maximization, a net hourly rate below $15–20/hr for pure labor may be hard to justify over alternatives.",
  },
];

const relatedTools = [
  { name: "Real Hourly Rate", slug: "real-hourly-rate" },
  { name: "Gig Vehicle Cost", slug: "gig-vehicle-cost" },
  { name: "Salary → Hourly", slug: "salary-hourly-converter" },
  { name: "1099 Tax Calculator", slug: "freelance-tax-calculator" },
];

export default function SideHustleProfitPage() {
  return (
    <main className="max-w-[960px] mx-auto px-6 py-12">
      {/* Category badge */}
      <div className="mb-4">
        <span className="inline-block text-xs font-medium px-2.5 py-1 rounded-full bg-[var(--color-accent)]/30 text-[var(--color-text-primary)]">
          Income &amp; Freelance
        </span>
      </div>

      {/* Page title */}
      <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-3">
        Side Hustle Profit Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Most side hustles look more profitable than they are. Plug in your revenue, platform fees,
        vehicle and equipment costs, and estimated taxes to see your true net — and whether it&apos;s
        actually worth your time.
      </p>

      {/* Calculator */}
      <div className="bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 shadow-card p-6 md:p-8 mb-12">
        <SideHustleProfitCalculator />
      </div>

      {/* Related tools */}
      <section className="mb-12">
        <h2 className="font-serif text-xl text-[var(--color-text-primary)] mb-4">Related Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {relatedTools.map((tool) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="group flex items-center justify-between gap-3 bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-4 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
            >
              <span className="font-sans font-semibold text-sm text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)]">
                {tool.name}
              </span>
              <svg
                className="flex-shrink-0 text-[var(--color-text-secondary)] group-hover:text-[var(--color-primary)] transition-colors"
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2 7h10M8 3l4 4-4 4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqItems.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: item.answer,
              },
            })),
          }),
        }}
      />
    </main>
  );
}
