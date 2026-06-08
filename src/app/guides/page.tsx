import type { Metadata } from "next";
import Link from "next/link";
import { GuideCard } from "@/components/ui/GuideCard";

export const metadata: Metadata = {
  title: "All Guides — GrindStack",
  description:
    "Supporting guides for GrindStack calculators covering FIRE, income optimization, debt elimination, and investing foundations.",
};

const guides = [
  {
    slug: "fire",
    title: "The FIRE Framework",
    category: "FIRE",
    readingTime: "12 min read",
    excerpt:
      "A complete guide to Financial Independence, Retire Early — covering the 4% rule, withdrawal strategies, different FIRE flavors (Coast, Barista, Lean, Fat), and how to build a plan built to last decades.",
  },
  {
    slug: "income",
    title: "Know Your Real Number",
    category: "Income",
    readingTime: "9 min read",
    excerpt:
      "Most people dramatically miscalculate what they actually earn. This guide walks through the hidden costs of employment, how to calculate your true hourly rate, and the levers that actually move the needle on your income.",
  },
  {
    slug: "debt",
    title: "The Debt Playbook",
    category: "Debt",
    readingTime: "11 min read",
    excerpt:
      "A strategic, no-nonsense framework for eliminating debt — covering the snowball vs avalanche debate, when to refinance, how PSLF works, and the psychology of staying motivated while paying off debt.",
  },
  {
    slug: "investing",
    title: "Investing for Humans",
    category: "Investing",
    readingTime: "14 min read",
    excerpt:
      "A practical guide to building a sensible, low-maintenance investment portfolio — from asset allocation and fund selection to tax-advantaged accounts and the behavior traps that derail most investors.",
  },
  {
    slug: "mental-models",
    title: "Money Mental Models",
    category: "Mental Models",
    readingTime: "8 min read",
    excerpt:
      "The mental models and frameworks that separate good financial thinkers from the rest — including opportunity cost, the Latane Temptation, and how to make decisions under uncertainty.",
  },
  {
    slug: "retirement",
    title: "Retirement at Every Age",
    category: "Retirement",
    readingTime: "10 min read",
    excerpt:
      "Retirement looks different depending on when you pursue it. This guide covers traditional retirement planning, early retirement strategies, and how to stay mentally and financially healthy in retirement.",
  },
];

export default function GuidesPage() {
  return (
    <main className="max-w-[960px] mx-auto px-6 py-12">
      {/* Page header */}
      <div className="mb-10">
        <p className="text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-widest mb-3">
          All Guides
        </p>
        <h1 className="font-serif text-3xl text-[var(--color-text-primary)] mb-4">
          Supporting Guides
        </h1>
        <p className="text-[var(--color-text-secondary)] text-base leading-relaxed max-w-2xl">
          Six guides that go deeper than any calculator can — covering the concepts, strategies,
          and mental models behind smart financial decisions.
        </p>
      </div>

      {/* Guide grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12">
        {guides.map((guide) => (
          <GuideCard
            key={guide.slug}
            href={`/guides/${guide.slug}`}
            title={guide.title}
            category={guide.category}
            readingTime={guide.readingTime}
            excerpt={guide.excerpt}
          />
        ))}
      </div>

      {/* CTA */}
      <div className="bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-card p-6 text-center">
        <p className="text-[var(--color-text-secondary)] text-sm mb-3">
          Ready to calculate?
        </p>
        <Link
          href="/tools"
          className="btn-primary inline-flex items-center gap-2 text-sm"
        >
          Browse All Calculators
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M2 7h10M8 3l4 4-4 4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </div>

      {/* FAQ schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              {
                "@type": "Question",
                name: "Do I need to read the guides before using the calculators?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Not at all — the calculators stand on their own and give you a clear answer in seconds. The guides are there for when you want to understand the 'why' behind the numbers and build a more complete mental model.",
                },
              },
              {
                "@type": "Question",
                name: "How long does it take to read the guides?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "The guides are designed to be read in 8-14 minutes each. They're focused and practical — no fluff, no padding.",
                },
              },
            ],
          }),
        }}
      />
    </main>
  );
}
