import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { getCalculatorBySlug } from "@/lib/embed";
import { EmbedSnippetButton } from "@/components/EmbedSnippetButton";

interface WidgetPageProps {
  params: { slug: string };
  searchParams: { [key: string]: string | string[] | undefined };
}

export async function generateMetadata({ params }: WidgetPageProps): Promise<Metadata> {
  const calculator = getCalculatorBySlug(params.slug);
  if (!calculator) return { title: "Calculator Not Found — GrindStack Widget" };
  return {
    title: `${calculator.name} Widget — GrindStack`,
    description: `Embed GrindStack's ${calculator.name} on your website. Free, no sign-up.`,
    robots: "noindex",
  };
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

  if (!calculator) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'DM Sans', system-ui, sans-serif",
        color: "#5C6B7A",
        fontSize: "16px",
        backgroundColor: "#F7F5F2",
      }}>
        Calculator not found
      </div>
    );
  }

  const embedUrl = buildEmbedUrl(params.slug, searchParams);
  const fullCalcUrl = `${process.env.NEXT_PUBLIC_BASE_URL ?? "https://grindstack.io"}/tools/uk/${params.slug.replace(/([A-Z])/g, "-$1").toLowerCase()}`;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const LazyCalculator = dynamic(calculator.importFn as () => Promise<any>, {
    ssr: false,
    loading: () => (
      <div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans', system-ui, sans-serif", color: "#5C6B7A", fontSize: "14px" }}>
        Loading calculator...
      </div>
    ),
  });

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F7F5F2", padding: "16px" }}>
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
          color: "#5C6B7A",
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
        color: "#9AA5B1",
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
