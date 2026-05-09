"use client";

import { type InputHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";
import { clampNumber } from "@/lib/validation";

export interface InputFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "prefix" | "onChange" | "value"> {
  label: string;
  prefix?: string;
  suffix?: string;
  helper?: string;
  error?: string;
  value?: string | number;
  onChange?: (value: string) => void;
}

export const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
  ({ label, prefix, suffix, helper, error, className, id, value, onChange, min, max, ...props }, ref) => {
    const inputId = id ?? label.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {/* Always-visible label above the input (accessibility) */}
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-primary"
        >
          {label}
        </label>

        {/* Input wrapper — relative for prefix/suffix positioning */}
        <div className="relative flex items-center">
          {/* Prefix */}
          {prefix && (
            <span className="absolute left-3.5 text-secondary pointer-events-none select-none text-base">
              {prefix}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            type="text"
            inputMode="decimal"
            value={value ?? ""}
            onChange={(e) => {
              if (onChange) {
                const rawValue = e.target.value;
                // Strip all non-numeric characters for security and UX
                const sanitized = rawValue.replace(/[^0-9.]/g, "");
                // Prevent multiple decimal points
                const parts = sanitized.split(".");
                const cleaned = parts.length > 2
                  ? parts[0] + "." + parts.slice(1).join("")
                  : sanitized;
                // Empty input treated as 0
                if (cleaned === "" || cleaned === ".") {
                  onChange("0");
                  return;
                }
                const parsed = Number(cleaned);
                if (Number.isNaN(parsed)) {
                  // Defensive: shouldn't happen after sanitization, but guard anyway
                  return;
                }
                // No clamping here — allow partial typing (e.g. typing "25" in an age field)
                onChange(String(parsed));
              }
            }}
            aria-describedby={
              error ? `${inputId}-error` : helper ? `${inputId}-helper` : undefined
            }
            aria-invalid={error ? "true" : undefined}
            className={cn(
              "w-full h-[52px] rounded-input border bg-surface px-4",
              "text-base text-primary placeholder:text-secondary",
              "transition-colors duration-200",
              "focus:outline-none focus:border-primary focus:shadow-input",
              error
                ? "border-error focus:border-error focus:shadow-[0_0_0_3px_rgba(192,57,43,0.12)] pr-10"
                : "border-primary/20",
              prefix && "pl-8",
              suffix && "pr-8",
              className
            )}
            {...props}
            onBlur={() => {
              // Clamp to min/max only when user finishes typing (blur)
              if (onChange && (typeof min === "number" || typeof max === "number")) {
                const current = Number(value);
                if (!Number.isNaN(current)) {
                  const clamped = clampNumber(
                    current,
                    typeof min === "number" ? min : undefined,
                    typeof max === "number" ? max : undefined
                  );
                  if (clamped !== current) {
                    onChange(String(clamped));
                  }
                }
              }
            }}
          />

          {/* Suffix */}
          {suffix && (
            <span className="absolute right-3.5 text-secondary pointer-events-none select-none text-base">
              {suffix}
            </span>
          )}
        </div>

        {/* Error or helper message */}
        {error ? (
          <span id={`${inputId}-error`} className="text-xs text-error" role="alert">
            {error}
          </span>
        ) : helper ? (
          <span id={`${inputId}-helper`} className="text-xs text-secondary">
            {helper}
          </span>
        ) : null}
      </div>
    );
  }
);

InputField.displayName = "InputField";
