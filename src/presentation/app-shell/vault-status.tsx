"use client";

import type { VaultStatus } from "@/domain/vault";
import { useNetwork } from "@/presentation/app-shell/workspace";

const grey = { badge: "bg-line text-mist" };
const blue = { badge: "bg-beam-tint text-beam-strong" };
const green = { badge: "bg-verified-tint text-verified-text" };

export const vaultAppearance: Record<VaultStatus, { word: string; badge: string }> = {
  prepared: { word: "Not funded", ...grey },
  funding: { word: "Funding", ...blue },
  active: { word: "Unclaimed", ...blue },
  claimed: { word: "Claimed", ...grey },
  returned: { word: "Returned to ZEC", ...green },
  swept: { word: "Swept to 0x", ...grey },
};

export const VaultStatusBadge = ({ status }: { status: VaultStatus }) => {
  const { word, badge } = vaultAppearance[status];
  const takenBack = useNetwork() === "testnet" && status === "returned";

  return (
    <span
      className={`inline-flex min-h-7 items-center px-2.5 text-[13px] font-medium whitespace-nowrap ${badge}`}
    >
      {takenBack ? "Taken back" : word}
    </span>
  );
};
