import type { Metadata } from "next";
import Link from "next/link";
import { GigVehicleCostCalculator } from "@/components/calculators/GigVehicleCostCalculator";

export const metadata: Metadata = {
  title: "Gig Vehicle Cost Calculator — True Cost Per Mile for Rideshare & Delivery",
  description:
    "Calculate the real cost of using your personal vehicle for gig work. See your true cost per mile, effective hourly rate after all vehicle costs, and how you compare to IRS 2026 mileage deductions.",
};

const faqItems = [
  {
    question: "What counts as a gig vehicle cost?",
    answer:
      "All costs associated with using your personal vehicle for gig work: fuel, insurance (including any rideshare gap coverage), maintenance, repairs, tires, washing, and depreciation. Many gig workers underestimate these costs — the true cost per mile is often 2-3x what people think after accounting for depreciation and accelerated wear.",
  },
  {
    question: "How do I calculate my true hourly rate from gig work?",
    answer:
      "Subtract all vehicle costs (fuel, insurance, maintenance, depreciation) from your gross earnings, then divide by total hours worked (including driving time between trips). Most gig workers find their effective hourly rate after vehicle costs is significantly lower than their gross per-trip income suggests — often $8-15/hr after real costs instead of $20-30/hr gross.",
  },
  {
    question: "What is the IRS 2026 standard mileage rate?",
    answer:
      "The IRS standard mileage rate for business use in 2026 is 70 cents per mile. This rate covers all vehicle operating costs (fuel, maintenance, depreciation) and is used to calculate your tax deduction if you use the standard mileage method. If your true cost per mile exceeds this rate, gig work is effectively subsidized by you — a meaningful signal to optimize your costs or strategy.",
  },
  {
    question: "Does insurance cost more for gig work?",
    answer:
      "Yes. Standard personal auto policies typically exclude commercial use, including rideshare and delivery driving. Most major insurers offer a rideshare endorsement or rideshare-specific policy that adds coverage for a relatively low additional premium. If you drive a lot for gig work, this add-on is essential — and its cost should be factored into your true cost calculations. Not having proper coverage can result in a denied claim if you're in an accident while working.",
  },
];

const relatedTools = [
  {
    name: "Side Hustle Profit Calculator",
    slug: "side-hustle-profit",
    description: "Model profit after all expenses for any side gig or freelance work",
  },
  {
    name: "Real Hourly Rate Calculator",
    slug: "real-hourly-rate",
    description: "Factor in all the hidden costs and time to find your true hourly wage",
  },
];

export default function GigVehicleCostPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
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

      {/* Category badge */}
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          Income &amp; Freelance
        </span>
      </div>

      {/* Page header */}
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        Gig Vehicle Cost Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Gig work hides its true costs in your vehicle. This calculator shows your real cost per mile,
        effective hourly rate after all vehicle costs, and how you compare to IRS 2026 mileage deductions
        — so you can make an honest call on whether gig work pays.
      </p>

      {/* Calculator */}
      <div className="mb-16">
        <GigVehicleCostCalculator />
      </div>

      {/* FAQ Section */}
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">
          Frequently Asked Questions
        </h2>
        <div className="flex flex-col gap-6">
          {faqItems.map((item, i) => (
            <div key={i} className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{item.question}</h3>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{item.answer}</p>
              {i < faqItems.length - 1 && (
                <div className="border-t border-[var(--color-primary)]/10 mt-2" />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Related Tools */}
      <section>
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {relatedTools.map((tool) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
            >
              <div className="flex items-start justify-between gap-3 mb-1.5">
                <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)] leading-snug">
                  {tool.name}
                </h3>
                <svg
                  className="flex-shrink-0 mt-0.5 text-[var(--color-text-secondary)] group-hover:text-[var(--color-primary)] transition-colors"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 8h10M9 4l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">{tool.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
