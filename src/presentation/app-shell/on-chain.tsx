"use client";

import { shorten } from "@/domain/vault";
import { code } from "@/presentation/app-shell/styles";
import { useNetwork } from "@/presentation/app-shell/workspace";

type OnChainProps = {
  kind: "tx" | "address";
  value: string;
  full?: boolean;
};

export const OnChain = ({ kind, value, full = false }: OnChainProps) => {
  const text = full ? value : shorten(value);
  const style = `${code} ${full ? "break-all" : ""}`;

  return useNetwork() === "testnet" ? (
    <a
      href={`https://testnet.bscscan.com/${kind}/${value}`}
      target="_blank"
      rel="noopener noreferrer"
      className={`${style} underline decoration-[#9fb0d8] underline-offset-4 hover:decoration-ink`}
    >
      {text}
    </a>
  ) : (
    <span className={style}>{text}</span>
  );
};
