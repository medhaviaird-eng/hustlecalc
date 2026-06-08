"use client";

import dynamic from "next/dynamic";

// Re-export types for consumers
export type { AmortizationEntry } from "@/components/ui/AmortizationChart";
export type { TaxBreakdownData } from "@/components/ui/TaxBreakdownChart";

/**
 * Lazy-loaded chart components using Next.js dynamic imports with SSR disabled.
 *
 * These components are heavy (recharts) and change frequently (user input).
 * Dynamic importing with ssr: false defers loading until client-side hydration,
 * reducing initial bundle size and improving Time to Interactive on slower connections.
 *
 * Each chart is code-split into its own chunk — only charts on the current page load.
 */

export const LazyTaxBreakdownChart = dynamic(
  () => import("@/components/ui/TaxBreakdownChart").then((mod) => mod.TaxBreakdownChart),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Where Your Money Goes
        </p>
        <div className="h-52 animate-pulse rounded-xl bg-[var(--color-primary)]/5" />
      </div>
    ),
  }
);

export const LazyAmortizationChart = dynamic(
  () => import("@/components/ui/AmortizationChart").then((mod) => mod.AmortizationChart),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
          Amortization Schedule
        </p>
        <div className="h-80 animate-pulse rounded-xl bg-[var(--color-primary)]/5" />
      </div>
    ),
  }
);
