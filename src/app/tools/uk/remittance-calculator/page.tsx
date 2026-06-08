import type { Metadata } from "next";
import { UkRemittanceCalculator } from "@/components/calculators/UkRemittanceCalculator";
import { CalculatorSchemaMarkup, CalculatorSchema } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "UK International Transfer & Remittance Calculator — GrindStack",
  description:
    "Compare the real cost of sending money abroad from the UK. See bank fees, Wise, Revolut, Remitly and Western Union side-by-side including hidden exchange rate spreads.",
};

const faqItems = [
  {
    question: "Why do banks add a spread to the exchange rate?",
    answer:
      "Banks add a percentage markup to the mid-market (interbank) exchange rate and keep the difference as profit. A 1% spread on a £5,000 transfer costs £50 more than sending at the true rate. Wise, Revolut, and specialist providers typically pass the mid-market rate to customers, making them much cheaper.",
  },
  {
    question: "Is Wise really the cheapest option for most transfers?",
    answer:
      "For bank-account transfers, Wise (now just Wise) is generally the lowest-cost option because it uses the mid-market rate and charges only a transparent flat fee. For cash pickup locations, Remitly and Western Union may be competitive. Revolut is free for the first £500/month and competitive above that, but fees increase at higher tiers.",
  },
  {
    question: "What's the difference between standard, express and instant transfers?",
    answer:
      "Standard transfers (2–5 days) use the cheapest network routes and often have lower fees. Express transfers (same day or 1–2 days) use priority networks and cost more. Instant transfers (minutes) use card networks or real-time rails but usually carry the highest fees and worst exchange rates. Choose based on urgency, not default.",
  },
  {
    question: "Do I need to declare large transfers to HMRC?",
    answer:
      "If you transfer more than £10,000 from a UK bank account to an overseas account regularly, you may need to complete an FB92 (International Passenger Survey) declaration. For gift transfers, there are different rules. If you're sending earnings from overseas to the UK (remittance basis), there are specific rules under the statutory residence test. Talk to a tax adviser for large or complex transfers.",
  },
  {
    question: "Does Revolut's free tier have any limits?",
    answer:
      "Revolut Free tier lets you send up to £500/month at the mid-market rate with no fees. Above £500, a 0.5% spread applies. Premium (£5.99/month) and Ultra (£45/month) tiers offer higher free allowances and lower spreads. The Plus tier for £2.99/month offers 0.5% fee on all transfers above £1,000.",
  },
  {
    question: "Are Wise and Revolut regulated in the UK?",
    answer:
      "Yes. Both Wise and Revolut are authorised and regulated by the Financial Conduct Authority (FCA) as Electronic Money Institutions. Customer funds are protected under the Electronic Money Regulations 2011. Banks like Barclays, HSBC and Lloyds are covered by the FSCS deposit protection scheme, but their exchange rate margins are typically higher.",
  },
];

export default function RemittanceCalculatorPage() {
  return (
    <main className="max-w-[1400px] mx-auto px-6 py-12">
      <CalculatorSchemaMarkup metadata={{ name: "UK International Transfer & Remittance Calculator", description: "Compare the real cost of sending money abroad from the UK. See bank fees, Wise, Revolut, Remitly and Western Union side-by-side including hidden exchange rate spreads.", url: "/tools/uk/remittance-calculator", category: "UK Finance" }} />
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

      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-[var(--color-text-secondary)]">
          🇬🇧 United Kingdom
        </span>
      </div>

      <h1 className="font-serif text-4xl text-[var(--color-text-primary)] mb-4 leading-tight">
        UK International Transfer Calculator
      </h1>
      <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl mb-10">
        See the real cost of sending money abroad from the UK. Compare Wise, high street banks, Revolut, Remitly and Western Union — including the hidden exchange rate spread that most providers don't show.
      </p>

      <div className="mb-16">
        <UkRemittanceCalculator />
      </div>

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

      <section>
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6">Related Calculators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: "Side Hustle Tax Calculator", slug: "side-hustle-tax-calculator" },
            { name: "Take-Home Pay Calculator", slug: "take-home-pay-calculator" },
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
            { name: "Self-Employed Tax Calculator", slug: "self-employed-tax-calculator" },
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