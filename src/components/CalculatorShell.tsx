"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";

interface CalculatorShellProps {
  /** Full decorative header — icon, title, description */
  header: ReactNode;
  /** Left column: input fields */
  left: ReactNode;
  /** Right column: result cards and breakdowns */
  right: ReactNode;
  /** Slug used for analytics tracking. Auto-tracks on mount. */
  calculatorSlug?: string;
  /** Gap between left inputs. Default 6 (gap-6). */
  leftGap?: 4 | 5 | 6;
  /** Animation delay for header. Default 0. */
  headerDelay?: number;
  /** Animation delay for first left item. Default 50. */
  leftStartDelay?: number;
  /** Step between left item delays in ms. Default 50. */
  leftDelayStep?: number;
  /** Animation delay for first right item. Default 100. */
  rightStartDelay?: number;
  /** Step between right item delays in ms. Default 50. */
  rightDelayStep?: number;
}

/**
 * Shared two-column layout shell for UK calculators.
 * Provides consistent grid structure, sticky results column, and animation delays.
 * Auto-tracks calculator usage via Plausible analytics.
 */
export function CalculatorShell({
  header,
  left,
  right,
  calculatorSlug,
  leftGap = 6,
  headerDelay = 0,
  leftStartDelay = 50,
  leftDelayStep = 50,
  rightStartDelay = 100,
  rightDelayStep = 50,
}: CalculatorShellProps) {
  useEffect(() => {
    if (!calculatorSlug) return;

    // Only track once per session
    const key = `calc_used_${calculatorSlug}`;
    if (sessionStorage.getItem(key)) return;

    if (typeof window !== "undefined" && (window as Window & { plausible?: Function }).plausible) {
      (window as Window & { plausible: (event: string, opts?: { props?: Record<string, string> }) => void }).plausible("Calculator Used", {
        props: { slug: calculatorSlug },
      });
    }
    sessionStorage.setItem(key, "true");
  }, [calculatorSlug]);

  return (
    <div className="flex flex-col gap-6">
      {/* Decorative header */}
      <div
        className="flex items-center gap-3 animate-slide-up"
        style={{ animationDelay: `${headerDelay}ms` }}
      >
        {header}
      </div>

      {/* Two-column layout: inputs (left) + results (right, sticky) */}
      {/* Mobile: single column stacked. md+: 55/45 split. lg+: sticky results column. */}
      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-6 lg:gap-8 items-start max-w-[1400px] mx-auto">
        {/* Left: Inputs */}
        <div className={cn("flex flex-col", {
          "gap-4": leftGap === 4,
          "gap-5": leftGap === 5,
          "gap-6": leftGap === 6,
        })}>{left}</div>

        {/* Right: Results — sticky on large screens, stacked below inputs on mobile/tablet */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">{right}</div>
      </div>
    </div>
  );
}

/**
 * Helper to generate animation delay inline style for a given index.
 * Use this when the shell's automatic delays don't match your layout.
 *
 * @example
 * <div style={animationDelay(3, 50, 50)} className="animate-slide-up">
 */
export function animationDelay(
  index: number,
  startDelay: number,
  step: number
): React.CSSProperties {
  return { animationDelay: `${startDelay + index * step}ms` };
}
