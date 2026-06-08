"use client";

import { type SelectHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label: string;
  options: SelectOption[];
  helper?: string;
  error?: string;
  placeholder?: string;
}

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(
  ({ label, options, helper, error, placeholder, className, id, ...props }, ref) => {
    const selectId = id ?? label.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-1.5 w-full">
        <label
          htmlFor={selectId}
          className="text-sm font-medium text-[var(--color-text-primary)]"
        >
          {label}
        </label>

        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-describedby={
              error ? `${selectId}-error` : helper ? `${selectId}-helper` : undefined
            }
            aria-invalid={error ? "true" : undefined}
            className={cn(
              "w-full h-[52px] rounded-input border border-[var(--color-primary)]/20 bg-[var(--color-surface)] px-4 pr-10",
              "text-base text-[var(--color-text-primary)]",
              "transition-colors duration-200 cursor-pointer",
              "focus:outline-none focus:border-[var(--color-primary)] focus:shadow-input",
              "appearance-none",
              error
                ? "border-[var(--color-error)] focus:border-[var(--color-error)] focus:shadow-[var(--shadow-error-focus)]"
                : "",
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {/* Chevron — uses currentColor so it adapts to dark mode */}
          <span
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[var(--color-text-secondary)]"
            aria-hidden="true"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 4l4 4 4-4" />
            </svg>
          </span>
        </div>

        {error ? (
          <span id={`${selectId}-error`} className="text-xs text-[var(--color-error)]" role="alert">
            {error}
          </span>
        ) : helper ? (
          <span id={`${selectId}-helper`} className="text-xs text-[var(--color-text-secondary)]">
            {helper}
          </span>
        ) : null}
      </div>
    );
  }
);

SelectField.displayName = "SelectField";
