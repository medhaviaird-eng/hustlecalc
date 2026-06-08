"use client";

import { type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type CardVariant = "default" | "elevated" | "bordered";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
}

const variantClasses: Record<CardVariant, string> = {
  default:
    "border border-[var(--color-primary)]/20",
  elevated:
    "shadow-card",
  bordered:
    "border-2 border-[var(--color-primary)]/20",
};

export function Card({ variant = "default", className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "bg-[var(--color-surface)] rounded-card p-6 transition-all duration-200 hover:shadow-card hover:scale-[1.01]",
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
