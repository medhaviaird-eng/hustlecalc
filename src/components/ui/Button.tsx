"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "accent";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary)]/90",
  secondary:
    "border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary)]/5",
  ghost:
    "text-[var(--color-primary)] hover:bg-[var(--color-primary)]/5",
  accent:
    "bg-[var(--color-accent)] text-black hover:bg-[var(--color-accent)]/90",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-w-[80px] px-4 py-2 text-sm",
  md: "min-w-[120px] px-5 py-3 text-base",
  lg: "min-w-[160px] px-6 py-3.5 text-lg",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", className, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-[8px]",
          "font-sans font-semibold transition-colors duration-200",
          "active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
