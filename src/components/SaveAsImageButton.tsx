"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { saveElementAsImage } from "@/lib/sharing";

interface SaveAsImageButtonProps {
  targetElementId: string;
  filename?: string;
  className?: string;
}

export function SaveAsImageButton({ targetElementId, filename, className }: SaveAsImageButtonProps) {
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await saveElementAsImage(targetElementId, filename);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={handleSave}
      disabled={saving}
      className={className}
    >
      {saving ? (
        <>
          <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="10" strokeOpacity="0.3" />
            <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
          </svg>
          Saving...
        </>
      ) : (
        <>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
          Save as Image
        </>
      )}
    </Button>
  );
}
