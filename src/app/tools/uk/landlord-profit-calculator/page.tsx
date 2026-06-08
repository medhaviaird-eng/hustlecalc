import type { Metadata } from "next";
import { UkLandlordProfitCalculator } from "@/components/calculators/UkLandlordProfitCalculator";
import { PremiumGate } from "@/components/PremiumGate";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK Landlord Profit Calculator — GrindStack",
  description: "Calculate your rental property profit after mortgage, maintenance, insurance, letting fees, and void periods. See your net yield.",
};

const faqItems = [
  {
    question: "Do I pay tax on my rental income as a UK landlord?",
    answer: "Yes. Rental income is taxed as plain income at your marginal rate. You can deduct allowable expenses such as mortgage interest (capped at the basic rate since 2017), maintenance, insurance, and letting agent fees to reduce your taxable profit.",
  },
  {
    question: "What is a reasonable void period for a rental property?",
    answer: "A typical void period averages 3–4 weeks between tenants for reletting. Properties in high-demand areas may let within days, while those in slower markets or requiring significant repairs can sit vacant for several months. Always budget at least one month's rent as a contingency.",
  },
  {
    question: "How is net yield different from gross yield?",
    answer: "Gross yield is annual rental income divided by property value. Net yield deducts all costs — mortgage interest, maintenance, void periods, management fees, and insurance — giving you a far more accurate picture of actual returns. Most UK landlords target a net yield of 5–7%.",
  },
  {
    question: "Can I use an Airbnb calculator for short-let properties?",
    answer: "Short-let and holiday let rules differ significantly from standard lettings. Income can be higher but so can costs: cleaning, utilities, platform fees, and higher council tax in some areas. The furnished holiday lets tax regime also offers different allowances and is being phased out from April 2026.",
  },
];

export default function LandlordProfitPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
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
      <CalculatorSchemaMarkup metadata={{ name: "UK Landlord Profit Calculator", description: "Calculate your rental property profit after mortgage, maintenance, insurance, letting fees, and void periods. See your net yield.", url: "/tools/uk/landlord-profit-calculator", category: "UK Property" }} />
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">UK Landlord Profit Calculator</h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        Calculate your rental property's true profitability. Enter all costs — mortgage, maintenance, insurance, void periods — to see your net yield after tax.
      </p>
      <div className="mb-16"><PremiumGate title="UK Landlord Profit Calculator"><UkLandlordProfitCalculator /></PremiumGate></div>
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Frequently Asked Questions</h2>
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
      <section>
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Calculators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: "Airbnb Calculator", slug: "airbnb-calculator" },
            { name: "Buy vs Rent Calculator", slug: "buy-vs-rent-calculator" },
            { name: "ISA Calculator", slug: "isa-calculator" },
          ].map((tool) => (
            <a
              key={tool.slug}
              href={`/tools/uk/${tool.slug}`}
              className="group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5 no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card"
            >
              <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)] leading-snug mb-1">
                {tool.name}
              </h3>
              <p className="text-xs text-[var(--color-text-secondary)]">→ Explore</p>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}