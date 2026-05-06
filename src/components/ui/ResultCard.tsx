"use client";

import { type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ResultCardVariant = "primary" | "accent" | "neutral";

export interface ResultCardProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  value: string;
  sublabel?: string;
  variant?: ResultCardVariant;
}

const variantClasses: Record<ResultCardVariant, string> = {
  primary:
    "border border-primary/20 bg-primary/5",
  accent:
    "border border-accent/30 bg-accent/5",
  neutral:
    "border border-primary/20 bg-surface",
};

export function ResultCard({
  label,
  value,
  sublabel,
  variant = "neutral",
  className,
  ...props
}: ResultCardProps) {
  return (
    <div
      className={cn(
        "rounded-card p-6 text-center",
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {/* Label */}
      <p
        className="text-xs uppercase tracking-wider text-primary mb-2"
        aria-label={`Result: ${label}`}
      >
        {label}
      </p>

      {/* Value */}
      <p className="font-serif text-3xl md:text-4xl text-primary animate-count-up leading-tight mb-1">
        {value}
      </p>

      {/* Sublabel */}
      {sublabel && (
        <p className="text-sm text-secondary">{sublabel}</p>
      )}
    </div>
  );
}
