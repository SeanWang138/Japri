"use client";

import { useState } from "react";

const labels = { idle: "Copy", copied: "Copied", failed: "Copy failed" };

export const CopyButton = ({ text }: { text: string }) => {
  const [status, setStatus] = useState<keyof typeof labels>("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), 2000);
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className="min-h-9 px-3 pixel-fill rounded-lg bg-paper text-sm font-medium transition-colors [--fill:var(--color-ink)] hover:text-white"
    >
      {labels[status]}
    </button>
  );
};
