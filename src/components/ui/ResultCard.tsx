"use client";

import { type HTMLAttributes, useState, useCallback } from "react";
import { cn } from "@/lib/utils";

export type ResultCardVariant = "primary" | "accent" | "neutral";

export interface ResultCardProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  value: string;
  sublabel?: string;
  variant?: ResultCardVariant;
  valueSize?: "sm" | "md" | "lg";
}

const variantClasses: Record<ResultCardVariant, string> = {
  primary:
    "border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5",
  accent:
    "border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5",
  neutral:
    "border border-[var(--color-primary)]/20 bg-[var(--color-surface)]",
};

const valueSizeClasses = {
  sm: "text-xl sm:text-2xl lg:text-3xl",
  md: "text-2xl sm:text-3xl lg:text-4xl",
  lg: "text-3xl sm:text-4xl lg:text-5xl",
};

export function ResultCard({
  label,
  value,
  sublabel,
  variant = "neutral",
  valueSize = "md",
  className,
  ...props
}: ResultCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    const text = sublabel
      ? `${label}: ${value} — ${sublabel} (via GrindStack)`
      : `${label}: ${value} (via GrindStack)`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable — silently fail
    }
  }, [label, value, sublabel]);

  return (
    <div
      className={cn(
        "flex flex-col flex-1 rounded-card p-6 text-center transition-all duration-200 hover:shadow-card hover:scale-[1.01]",
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {/* Label */}
      <p
        className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] mb-2"
        aria-label={`Result: ${label}`}
      >
        {label}
      </p>

      {/* Value */}
      <p className={`font-serif ${valueSizeClasses[valueSize]} text-[var(--color-text-primary)] animate-count-up leading-tight mb-3`}>
        {value}
      </p>

      {/* Sublabel */}
      {sublabel && (
        <p className="text-sm text-[var(--color-text-secondary)] mb-4 break-words flex-1">{sublabel}</p>
      )}

      {/* Copy button + attribution */}
      <button
        type="button"
        onClick={handleCopy}
        className={cn(
          "inline-flex items-center gap-1.5 text-xs font-medium transition-all duration-200",
          "rounded-full border px-3 py-1.5 mb-1 mt-auto",
          copied
            ? "border-[var(--color-success)]/40 text-[var(--color-success)] bg-[var(--color-success)]/10"
            : "border-[var(--color-primary)]/30 text-[var(--color-text-primary)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/5"
        )}
        aria-label="Copy result to clipboard"
      >
        {copied ? (
          <>
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 6l3 3 5-5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Copied!
          </>
        ) : (
          <>
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="1"
                y="3"
                width="7"
                height="8"
                rx="1"
                stroke="currentColor"
                strokeWidth="1.25"
              />
              <path
                d="M4 3V2a1 1 0 011-1h5a1 1 0 011 1v7a1 1 0 01-1 1H9"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
            </svg>
            Copy result
          </>
        )}
      </button>

      <p className="text-xs text-[var(--color-text-secondary)]/70 mt-0.5">via GrindStack</p>
    </div>
  );
}
