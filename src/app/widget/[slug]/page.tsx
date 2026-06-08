import type { Metadata } from "next";
import { notFound } from "next/navigation";
import dynamic from "next/dynamic";
import { getCalculatorBySlug } from "@/lib/embed";
import { EmbedSnippetButton } from "@/components/EmbedSnippetButton";

interface WidgetPageProps {
  params: { slug: string };
  searchParams: { [key: string]: string | string[] | undefined };
}

export async function generateMetadata({ params }: WidgetPageProps): Promise<Metadata> {
  const calculator = getCalculatorBySlug(params.slug);
  if (!calculator) notFound();
  const name = calculator.name;
  return {
    title: `${name} Widget — GrindStack`,
    description: `Embed GrindStack's ${name} on your website. Free, no sign-up.`,
    robots: "noindex",
  };
}

/**
 * Maps embed slugs (uk-take-home-pay) to page slugs (take-home-pay-calculator).
 * Embed slugs are already kebab-case but omit the "-calculator" suffix.
 * Some special cases (fire, vat) map to components without the suffix.
 */
function embedToPageSlug(embedSlug: string): string {
  // Map special cases where component name ≠ page slug
  const SPECIAL_SLUGS: Record<string, string> = {
    "uk-fire": "fire-calculator",
    "uk-vat": "vat-calculator",
    "uk-state-pension-forecast": "state-pension-forecast-calculator",
    "uk-pension-salary-sacrifice": "pension-salary-sacrifice-calculator",
    "uk-salary-sacrifice-optimizer": "salary-sacrifice-optimizer",
    "uk-buy-vs-rent": "buy-vs-rent-calculator",
    "uk-sole-trader-vs-limited": "sole-trader-vs-limited-company-calculator",
    "uk-national-insurance": "national-insurance-calculator",
    "uk-national-insurance-credits": "national-insurance-credits-calculator",
    "uk-national-insurance-gap": "national-insurance-gap-calculator",
    "uk-capital-gains-loss-carryforward": "capital-gains-loss-carryforward-calculator",
    "uk-lifetime-isa": "lifetime-isa-decision-calculator",
    "uk-tax-credit": "tax-credit-checker",
    "uk-childcare-voucher-comparison": "childcare-voucher-comparison",
    "uk-free-trial-tracker": "free-trial-tracker",
    "uk-savings-account-comparison": "savings-account-comparison",
    "uk-shared-parental-leave": "shared-parental-leave-calculator",
    "uk-wedding-budget": "wedding-budget-calculator",
    "uk-debt-payoff-priority": "debt-payoff-priority-calculator",
    "uk-maternity-pay": "maternity-pay-calculator",
    "uk-remittance": "remittance-calculator",
    "uk-subscription": "subscription-calculator",
    "uk-tax-code-checker": "tax-code-checker",
    "uk-universal-credit": "universal-credit-calculator",
  };
  if (SPECIAL_SLUGS[embedSlug]) return SPECIAL_SLUGS[embedSlug]!;
  // Default: strip "uk-" prefix and add "-calculator" suffix
  return embedSlug.replace(/^uk-/, "") + "-calculator";
}

function buildEmbedUrl(slug: string, searchParams: WidgetPageProps["searchParams"]): string {
  const base = process.env.NEXT_PUBLIC_BASE_URL ?? "https://grindstack.io";
  const embedUrl = new URL(`/embed/${slug}`, base);
  const relevantParams = ["salary", "gross", "income", "country", "plan", "pension", "hours", "rate"];
  for (const key of relevantParams) {
    const val = searchParams[key];
    if (val) embedUrl.searchParams.set(key, Array.isArray(val) ? (val as string[])[0] : val);
  }
  return embedUrl.toString();
}

export default function WidgetPage({ params, searchParams }: WidgetPageProps) {
  const calculator = getCalculatorBySlug(params.slug);

  if (!calculator) notFound();

  const embedUrl = buildEmbedUrl(params.slug, searchParams);
  const fullCalcUrl = `${process.env.NEXT_PUBLIC_BASE_URL ?? "https://grindstack.io"}/tools/uk/${embedToPageSlug(params.slug)}`;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const LazyCalculator = dynamic(calculator.importFn as () => Promise<any>, {
    ssr: false,
    loading: () => (
      <div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans', system-ui, sans-serif", color: "var(--color-text-secondary)", fontSize: "14px" }}>
        Loading calculator...
      </div>
    ),
  });

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--color-bg)", padding: "16px" }}>
      {/* Widget header bar */}
      <div style={{
        maxWidth: "960px",
        margin: "0 auto 12px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}>
        <span style={{
          fontFamily: "'DM Sans', system-ui, sans-serif",
          fontSize: "12px",
          color: "var(--color-text-secondary)",
          display: "flex",
          alignItems: "center",
          gap: "4px",
        }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 9h6M9 15h6" />
          </svg>
          GrindStack Widget
        </span>
        <EmbedSnippetButton embedUrl={embedUrl} calculatorName={calculator.name} />
      </div>

      {/* Calculator */}
      <div style={{ maxWidth: "960px", margin: "0 auto" }}>
        <LazyCalculator />
      </div>

      {/* Footer link */}
      <div style={{
        maxWidth: "960px",
        margin: "16px auto 0",
        textAlign: "center",
        fontFamily: "'DM Sans', system-ui, sans-serif",
        fontSize: "11px",
        color: "var(--color-text-secondary)",
      }}>
        <a
          href={fullCalcUrl}
          style={{ color: "var(--color-primary)", textDecoration: "underline" }}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open full calculator →
        </a>
      </div>
    </div>
  );
}
