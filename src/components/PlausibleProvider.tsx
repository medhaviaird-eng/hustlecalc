"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

declare global {
  interface Window {
    plausible?: (event: string, opts?: { props?: Record<string, string | number | boolean> }) => void;
  }
}

export function PlausibleProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    // Fire pageview on route change
    if (window.plausible) {
      window.plausible("pageview");
    }
  }, [pathname]);

  return <>{children}</>;
}