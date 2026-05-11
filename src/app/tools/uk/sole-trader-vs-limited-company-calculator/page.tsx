import type { Metadata } from "next";
import { CalculatorSchemaMarkup } from "@/components/structured-data/CalculatorSchemaMarkup";
import { UkSoleTraderVsLimitedCalculator } from "@/components/calculators/UkSoleTraderVsLimitedCalculator";
import { CalculatorSchema } from "@/components/structured-data/CalculatorSchemaMarkup";

export const metadata: Metadata = {
  title: "UK Sole Trader vs Limited Company Calculator — GrindStack",
  description: "Compare the total tax bill of running your business as a sole trader vs limited company. See which structure saves you more.",
};

export default function SoleTraderVsLimitedPage() {
  const faqItems = [
    {
      question: "Is a limited company always more tax-efficient than a sole trader?",
      answer: "Not always. For profits under around £50,000, sole trader status is often simpler and comparably efficient. Above that threshold, a limited company typically saves more through the lower corporation tax rate (25%) and the dividend allowance. Your specific circumstances — including whether you need to reinvest profits — matter significantly.",
    },
    {
      question: "What is the dividend tax rate in the UK?",
      answer: "Dividends within the nil-rate band (currently £500/year) are tax-free. Above that, basic-rate taxpayers pay 8.75%, higher-rate taxpayers pay 33.75%, and additional-rate taxpayers pay 39.35%. This is typically lower than the income tax rates you'd pay as a sole trader on the same profit.",
    },
    {
      question: "Do I have to register for VAT as a sole trader or limited company?",
      answer: "You must register for VAT once your taxable turnover exceeds £90,000 per year (the current threshold). Both sole traders and limited companies have the same VAT obligations. Below this threshold, registration is optional but can be beneficial depending on your client base.",
    },
    {
      question: "What record-keeping is required for a limited company vs sole trader?",
      answer: "A limited company must file annual accounts with Companies House and keep detailed company records. A sole trader only needs to maintain self-assessment records for HMRC. Running a limited company involves more admin and typically higher accountant fees — typically £500–£1,500/year compared to £200–£600 for a sole trader.",
    },
  ];

  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
<<<<<<< Updated upstream
      <CalculatorSchemaMarkup metadata={{ name: "UK Sole Trader vs Limited Company Calculator", description: "Compare your take-home pay and tax efficiency as a sole trader versus operating through a UK limited company.", url: "/tools/uk/sole-trader-vs-limited-company-calculator", category: "UK Finance" }} />
=======
      <CalculatorSchema metadata={{ name: "UK Sole Trader vs Limited Company Calculator", description: "Compare your take-home pay and tax efficiency as a sole trader versus operating through a UK limited company.", url: "/tools/uk/sole-trader-vs-limited-company-calculator", category: "UK Finance" }} />
>>>>>>> Stashed changes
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
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">🇬🇧 United Kingdom</span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">Sole Trader vs Limited Company</h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See which business structure saves you the most in taxes. Compares sole trader (income tax + NIC) vs limited company (corporation tax + dividend tax).
      </p>
      <div className="mb-16"><UkSoleTraderVsLimitedCalculator /></div>
      <section className="max-w-2xl mb-16">
        <h2 className="font-serif text-2xl text-primary mb-6">
          Frequently Asked Questions
        </h2>
        <div className="flex flex-col gap-6">
          {faqItems.map((item, i) => (
            <div key={i} className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-primary">{item.question}</h3>
              <p className="text-sm text-secondary leading-relaxed">{item.answer}</p>
              {i < faqItems.length - 1 && (
                <div className="border-t border-primary/10 mt-2" />
              )}
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="font-serif text-2xl text-primary mb-6">Related Calculators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { name: "Self-Employed Tax Calculator", slug: "self-employed-tax-calculator" },
            { name: "Dividend Tax Calculator", slug: "dividend-tax-calculator" },
            { name: "Income Tax Calculator", slug: "income-tax-calculator" },
          ].map((tool) => (
            <a
              key={tool.slug}
              href={`/tools/uk/${tool.slug}`}
              className="group block bg-surface rounded-card border border-primary/20 p-5 no-underline transition-all duration-200 hover:border-primary/40 hover:shadow-card"
            >
              <h3 className="font-sans font-semibold text-base text-primary leading-snug mb-1">
                {tool.name}
              </h3>
              <p className="text-xs text-secondary">→ Explore</p>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}