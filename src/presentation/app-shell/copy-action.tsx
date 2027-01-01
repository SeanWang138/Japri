"use client";

import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";

type CopyActionProps = {
  text: string;
  label: string;
  className: string;
  onCopied?: () => void;
};

export const CopyAction = ({ text, label, className, onCopied }: CopyActionProps) => {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
      onCopied?.();
    } catch {
      setStatus("failed");
    }
    timer.current = setTimeout(() => setStatus("idle"), 1500);
  };

  return (
    <button type="button" onClick={copy} className={className}>
      {status === "copied" ? (
        <CheckIcon size={20} weight="bold" aria-hidden className="text-verified" />
      ) : (
        <CopyIcon size={20} aria-hidden />
      )}
      {status === "failed" ? "Copy failed" : label}
      <span role="status" className="sr-only">
        {status === "copied" ? "Copied" : ""}
      </span>
    </button>
  );
};
