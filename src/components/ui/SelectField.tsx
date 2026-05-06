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

const DROPDOWN_ARROW_URI =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2012%2012%22%20fill%3D%22none%22%3E%3Cpath%20d%3D%22M2%204l4%204%204-4%22%20stroke%3D%22%235C6B7A%22%20stroke-width%3D%221.5%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E";

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(
  ({ label, options, helper, error, placeholder, className, id, ...props }, ref) => {
    const selectId = id ?? label.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-1.5 w-full">
        <label
          htmlFor={selectId}
          className="text-sm font-medium text-primary"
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
              "w-full h-[52px] rounded-input border border-primary/20 bg-surface px-4",
              "text-base text-primary appearance-none",
              "transition-colors duration-200 cursor-pointer",
              "focus:outline-none focus:border-primary focus:shadow-input",
              "bg-[right_12px_center] bg-no-repeat pr-10",
              error
                ? "border-error focus:border-error focus:shadow-[0_0_0_3px_rgba(192,57,43,0.12)]"
                : "",
              className
            )}
            style={{ backgroundImage: `url("${DROPDOWN_ARROW_URI}")` }}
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
        </div>

        {error ? (
          <span id={`${selectId}-error`} className="text-xs text-error" role="alert">
            {error}
          </span>
        ) : helper ? (
          <span id={`${selectId}-helper`} className="text-xs text-secondary">
            {helper}
          </span>
        ) : null}
      </div>
    );
  }
);

SelectField.displayName = "SelectField";
