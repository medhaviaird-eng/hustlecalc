"use client";

interface EmbedSnippetButtonProps {
  embedUrl: string;
  calculatorName: string;
}

export function EmbedSnippetButton({ embedUrl, calculatorName }: EmbedSnippetButtonProps) {
  const snippet = `<iframe src="${embedUrl}" width="100%" height="600" frameborder="0" style="border:none;max-width:960px;display:block;margin:0 auto;" title="${calculatorName}"></iframe>`;

  return (
    <button
      id="copy-embed"
      type="button"
      aria-label={`Copy embed code for ${calculatorName}`}
      onClick={() => {
        navigator.clipboard.writeText(snippet).catch(() => {});
        const btn = document.getElementById("copy-embed");
        if (btn) {
          const original = btn.textContent;
          btn.textContent = "Copied!";
          setTimeout(() => { if (btn) btn.textContent = original; }, 2000);
        }
      }}
      style={{
        fontFamily: "'DM Sans', system-ui, sans-serif",
        fontSize: "11px",
        padding: "4px 10px",
        backgroundColor: "var(--color-primary)",
        color: "#F7F5F2",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: "4px",
      }}
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="9" y="9" width="13" height="13" rx="2" />
        <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
      </svg>
      Embed This
    </button>
  );
}
