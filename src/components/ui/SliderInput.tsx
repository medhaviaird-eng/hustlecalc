"use client";

import { type ChangeEvent, useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface SliderInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  formatValue?: (value: number) => string;
  helper?: string;
  className?: string;
}

export function SliderInput({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  formatValue = String,
  helper,
  className,
}: SliderInputProps) {
  const rangeRef = useRef<HTMLInputElement>(null);
  const safeValue = value ?? min;

  // Compute the percentage fill for the visual track.
  const percent = ((safeValue - min) / (max - min)) * 100;

  // Sync CSS custom property for the filled track.
  useEffect(() => {
    if (rangeRef.current) {
      rangeRef.current.style.setProperty("--fill", `${percent}%`);
    }
  }, [percent]);

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const raw = Number(e.target.value);
      const clamped = Math.max(min, Math.min(max, raw));
      onChange(clamped);
    },
    [onChange, min, max]
  );

  return (
    <div className={cn("flex flex-col gap-2 w-full", className)}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-primary">{label}</span>
        <span
          className="text-base font-semibold text-primary tabular-nums"
          aria-live="polite"
          aria-atomic="true"
        >
          {formatValue(value ?? min)}
        </span>
      </div>

      {/* Dual-track slider: invisible range input on top, visual track below */}
      <div className="relative h-6 flex items-center">
        {/* Visual track — always rendered beneath */}
        <div className="relative w-full h-1.5 bg-primary/20 rounded-full overflow-hidden">
          <div
            className="absolute top-0 left-0 h-full bg-primary rounded-full transition-all duration-75"
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* Invisible range input for interaction */}
        <input
          ref={rangeRef}
          type="range"
          min={min}
          max={max}
          step={step}
          value={safeValue}
          onChange={handleChange}
          aria-label={label}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          style={{ margin: 0 }}
        />

        {/* Hit area thumb — visible drag affordance */}
        <div
          className="absolute w-4 h-4 bg-primary rounded-full shadow-md pointer-events-none z-20 border-2 border-surface"
          style={{
            left: `calc(${percent}% - 8px)`,
            top: "50%",
            transform: "translateY(-50%)",
          }}
          aria-hidden="true"
        />
      </div>

      {/* Min / Max labels */}
      <div className="flex justify-between">
        <span className="text-xs text-secondary">{formatValue(min)}</span>
        <span className="text-xs text-secondary">{formatValue(max)}</span>
      </div>

      {/* Optional helper text */}
      {helper && (
        <span className="text-xs text-secondary">{helper}</span>
      )}
    </div>
  );
}
