"use client";

import { type InputHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";
import { clampNumber, validatePercentage, validateCurrency } from "@/lib/validation";
import { formatInputCurrency, formatPercent } from "@/lib/numberFormat";

export type CalculatorInputType = "currency" | "percent" | "number";

export interface CalculatorInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "prefix" | "onChange" | "value"> {
  /** Input variant — controls formatting and validation */
  type?: CalculatorInputType;
  label: string;
  /** Displayed inside the input, e.g. "£" or "$" */
  prefix?: string;
  /** Displayed inside the input, e.g. "%" or "years" */
  suffix?: string;
  helper?: string;
  error?: string;
  /** Numeric value; component handles string conversion internally */
  value?: number;
  onChange?: (value: number) => void;
  /** Fractional digits to preserve (default 0) */
  decimals?: number;
}

/** Live-formats numeric inputs as the user types (commas for currency, etc.). */
export const CalculatorInput = forwardRef<HTMLInputElement, CalculatorInputProps>(
  (
    {
      type = "number",
      label,
      prefix,
      suffix,
      helper,
      error,
      value,
      onChange,
      decimals = 0,
      min,
      max,
      className,
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id ?? label.toLowerCase().replace(/\s+/g, "-");
    const numericValue = value ?? 0;

    const handleChange = (rawValue: string) => {
      if (!onChange) return;

      // Strip all non-numeric characters except decimal
      const digitsOnly = rawValue.replace(/[^0-9.]/g, "");

      // Prevent multiple decimal points
      const parts = digitsOnly.split(".");
      const cleaned =
        parts.length > 2 ? parts[0] + "." + parts.slice(1).join("") : digitsOnly;

      if (cleaned === "" || cleaned === ".") {
        onChange(0);
        return;
      }

      const parsed = parseFloat(cleaned);
      if (Number.isNaN(parsed)) return;

      // Type-specific validation before emitting
      let clamped = parsed;
      if (type === "percent") {
        clamped = validatePercentage(parsed);
      } else if (type === "currency") {
        clamped = validateCurrency(parsed);
      }

      onChange(clamped);
    };

    const handleBlur = () => {
      if (!onChange) return;
      let current = numericValue;

      // Clamp to range on blur
      const minVal = typeof min === "number" ? min : undefined;
      const maxVal = typeof max === "number" ? max : undefined;
      if (minVal !== undefined || maxVal !== undefined) {
        const result = clampNumber(current, minVal, maxVal);
        if (result !== current) {
          onChange(result);
          return;
        }
      }

      // Re-validate type-specific bounds on blur
      if (type === "percent") {
        const result = validatePercentage(current);
        if (result !== current) onChange(result);
      } else if (type === "currency") {
        const result = validateCurrency(current);
        if (result !== current) onChange(result);
      }
    };

    // Build display value for the input based on type
    const displayValue = (() => {
      if (value === undefined || value === null) return "";
      const str = String(value);

      if (type === "currency") {
        return formatInputCurrency(str);
      }
      if (type === "percent") {
        // Show as decimal input (user types "5" to mean "5%")
        return decimals > 0 ? value.toFixed(decimals) : str.replace(/\.0$/, "");
      }
      return decimals > 0 ? value.toFixed(decimals) : str.replace(/\.0$/, "");
    })();

    return (
      <div className="flex flex-col gap-1.5 w-full">
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--color-text-primary)]">
          {label}
        </label>

        <div className="relative flex items-center">
          {prefix && (
            <span className="absolute left-3.5 text-[var(--color-text-secondary)] pointer-events-none select-none text-base">
              {prefix}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            type="text"
            inputMode="decimal"
            value={displayValue}
            onChange={(e) => handleChange(e.target.value)}
            onBlur={handleBlur}
            aria-describedby={error ? `${inputId}-error` : helper ? `${inputId}-helper` : undefined}
            aria-invalid={error ? "true" : undefined}
            className={cn(
              "w-full min-h-[52px] rounded-input border bg-[var(--color-surface)] px-4",
              "text-base text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]",
              "transition-colors duration-200",
              "focus:outline-none focus:border-[var(--color-primary)] focus:shadow-input",
              error
                ? "border-[var(--color-error)] focus:border-[var(--color-error)] focus:shadow-[var(--shadow-error-focus)] pr-10"
                : "border-[var(--color-primary)]/20",
              prefix && "pl-8",
              (suffix || type === "percent") && "pr-8",
              className
            )}
            {...props}
          />

          {(suffix || type === "percent") && (
            <span className="absolute right-3.5 text-[var(--color-text-secondary)] pointer-events-none select-none text-base">
              {suffix ?? "%"}
            </span>
          )}
        </div>

        {error ? (
          <span id={`${inputId}-error`} className="text-xs text-[var(--color-error)]" role="alert">
            {error}
          </span>
        ) : helper ? (
          <span id={`${inputId}-helper`} className="text-xs text-[var(--color-text-secondary)]">
            {helper}
          </span>
        ) : null}
      </div>
    );
  }
);

CalculatorInput.displayName = "CalculatorInput";