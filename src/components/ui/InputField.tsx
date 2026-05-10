"use client";

import { type InputHTMLAttributes, forwardRef, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { clampNumber } from "@/lib/validation";

export interface InputFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "prefix" | "onChange" | "value"> {
  label: string;
  prefix?: string;
  suffix?: string;
  helper?: string;
  error?: string;
  /** Real-time validation - called on every change, returns error message or null */
  validate?: (value: string) => string | null;
  value?: string | number;
  onChange?: (value: string) => void;
  onValidate?: (isValid: boolean, error: string | null) => void;
}

export const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
  ({ label, prefix, suffix, helper, error: errorProp, validate, className, id, value, onChange, onValidate, min, max, ...props }, ref) => {
    const inputId = id ?? label.toLowerCase().replace(/\s+/g, "-");
    const [liveError, setLiveError] = useState<string | null>(null);
    const [wasTouched, setWasTouched] = useState(false);

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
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
          onChange(String(parsed));

          // Real-time validation if provided
          if (validate) {
            const err = validate(cleaned);
            setLiveError(err);
            onValidate?.(err === null, err);
          }
        }
      },
      [onChange, validate, onValidate]
    );

    const handleBlur = useCallback(() => {
      setWasTouched(true);
      // Clamp to min/max when user finishes typing (blur)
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
      // Final validation on blur
      if (validate) {
        const err = validate(String(value ?? ""));
        setLiveError(err);
        onValidate?.(err === null, err);
      }
    }, [onChange, min, max, value, validate, onValidate]);

    // Use live error if touched and has error, otherwise use prop error
    const displayError = wasTouched ? (liveError ?? errorProp) : errorProp;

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
            onChange={handleChange}
            onBlur={handleBlur}
            aria-describedby={
              displayError ? `${inputId}-error` : helper ? `${inputId}-helper` : undefined
            }
            aria-invalid={displayError ? "true" : undefined}
            className={cn(
              "w-full min-h-[52px] rounded-input border bg-surface px-4",
              "text-base text-primary placeholder:text-secondary",
              "transition-colors duration-200",
              "focus:outline-none focus:border-primary focus:shadow-input",
              displayError
                ? "border-error focus:border-error focus:shadow-[0_0_0_3px_rgba(192,57,43,0.12)] pr-10"
                : "border-primary/20",
              prefix && "pl-8",
              suffix && "pr-8",
              className
            )}
            {...props}
          />

          {/* Suffix */}
          {suffix && (
            <span className="absolute right-3.5 text-secondary pointer-events-none select-none text-base">
              {suffix}
            </span>
          )}
        </div>

        {/* Error or helper message */}
        {displayError ? (
          <span id={`${inputId}-error`} className="text-xs text-error" role="alert">
            {displayError}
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