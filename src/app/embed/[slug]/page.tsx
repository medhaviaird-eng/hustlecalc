import type { Metadata } from "next";
import { notFound } from "next/navigation";
import dynamic from "next/dynamic";
import { getCalculatorBySlug } from "@/lib/embed";

interface EmbedPageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: EmbedPageProps): Promise<Metadata> {
  const calculator = getCalculatorBySlug(params.slug);
  if (!calculator) notFound();
  const name = calculator.name;
  return {
    title: `${name} — GrindStack Embed`,
    description: `Calculate with GrindStack's ${name}. Free, fast, no sign-up.`,
    robots: "noindex",
  };
}

export default function EmbedPage({ params }: EmbedPageProps) {
  const calculator = getCalculatorBySlug(params.slug);
  if (!calculator) notFound();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const LazyCalculator = dynamic(calculator.importFn as () => Promise<any>, {
    ssr: false,
    loading: () => (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'DM Sans', system-ui, sans-serif",
          color: "var(--color-text-secondary)",
          fontSize: "14px",
        }}
      >
        Loading calculator...
      </div>
    ),
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "var(--color-bg)",
        padding: "16px",
      }}
    >
      <div style={{ maxWidth: "960px", margin: "0 auto" }}>
        <LazyCalculator />
      </div>
      <footer
        style={{
          textAlign: "center",
          fontSize: "12px",
          color: "var(--color-text-secondary)",
          marginTop: "24px",
          fontFamily: "'DM Sans', system-ui, sans-serif",
        }}
      >
        Powered by{" "}
        <a
          href="https://grindstack.io"
          style={{ color: "var(--color-primary)", textDecoration: "underline" }}
        >
          GrindStack
        </a>
      </footer>
    </div>
  );
}