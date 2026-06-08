// src/components/CalculatorActions.tsx
"use client";

import { Button } from "@/components/ui/Button";

interface CalculatorActionsProps {
  calculatorName: string;
  resultsSummary: string;
  inputs?: Record<string, string | number>;
}

export function CalculatorActions({ calculatorName, resultsSummary, inputs = {} }: CalculatorActionsProps) {
  const handlePrint = () => {
    window.print();
  };

  const handleEmailShare = () => {
    const subject = encodeURIComponent(`${calculatorName} - GrindStack Calculator`);
    const body = encodeURIComponent(
      `${calculatorName}\n\n${resultsSummary}\n\nCalculated using GrindStack`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  return (
    <div className="flex items-center gap-3 print:hidden">
      <Button
        variant="secondary"
        size="sm"
        type="button"
        onClick={handlePrint}
        className="flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="6 9 6 2 18 2 18 9" />
          <path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2" />
          <rect x="6" y="14" width="12" height="8" />
        </svg>
        Save as PDF
      </Button>
      <Button
        variant="secondary"
        size="sm"
        type="button"
        onClick={handleEmailShare}
        className="flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
        Share via Email
      </Button>
    </div>
  );
}
