"use client";

import { useCallback } from "react";

declare global {
  interface Window {
    plausible?: (
      event: string,
      opts?: { props?: Record<string, string | number | boolean> }
    ) => void;
  }
}

export function useAnalytics() {
  const track = useCallback(
    (event: string, props?: Record<string, string | number | boolean>) => {
      if (typeof window !== "undefined" && window.plausible) {
        window.plausible(event, { props });
      }
    },
    []
  );

  return {
    track,
    trackCalculator: (name: string) => track("Calculator Used", { name }),
    trackProConversion: (calculator: string) => track("Pro Upgrade Clicked", { calculator }),
    trackPageView: () => track("Pageview"),
    trackButtonClick: (label: string, context?: string) =>
      track("Button Click", context ? { label, context } : { label }),
  };
}