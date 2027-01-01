"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "@/presentation/ui/icons";

type CopyTextProps = {
  label: string;
  className?: string;
} & ({ text: string; from?: never } | { from: string; text?: never });

export const CopyText = ({ text, from, label, className = "" }: CopyTextProps) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text ?? (await (await fetch(from)).text()));
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      title={label}
      className={`grid size-8 place-items-center rounded-md text-[#8a91a8] transition-colors hover:bg-white/8 hover:text-white ${className}`}
    >
      {copied ? (
        <CheckIcon size={16} aria-hidden className="text-[#5fe0a8]" />
      ) : (
        <CopyIcon size={16} aria-hidden />
      )}
      <span role="status" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
};
