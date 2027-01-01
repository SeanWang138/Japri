"use client";

import { formatUsd, MAX_NET_CENTS, MIN_NET_CENTS } from "@/domain/handoff";
import { useNetwork } from "@/presentation/app-shell/workspace";

const notices = {
  simulation: "Simulation. Never send real funds to an address shown here.",
  testnet: "BNB testnet. Test ZEC and USDT have no value. Never send real funds here.",
};

const facts = [
  `Links: ${formatUsd(MIN_NET_CENTS)} to ${formatUsd(MAX_NET_CENTS)}`,
  "Contracts: unaudited",
];

export const StatusBar = () => (
  <footer className="fixed inset-x-0 bottom-0 z-20 flex min-h-9 items-center gap-x-6 bg-void px-4 py-1.5 font-mono text-[12px] leading-snug tracking-[-0.02em] text-void-ink/75 pb-[max(6px,env(safe-area-inset-bottom))]">
    <p className="flex items-center gap-2.5 text-void-ink">
      <span aria-hidden className="size-2 shrink-0 bg-[#8fb0ff]" />
      {notices[useNetwork()]}
    </p>
    <ul className="ml-auto hidden gap-6 uppercase lg:flex">
      {facts.map((fact) => (
        <li key={fact}>{fact}</li>
      ))}
    </ul>
  </footer>
);
