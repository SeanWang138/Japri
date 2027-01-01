"use client";

import { useState } from "react";
import { explain } from "@/application/japri-gateway";
import { formatZec } from "@/domain/handoff";
import { textAction } from "@/presentation/app-shell/styles";
import { useWallet } from "@/presentation/app-shell/use-wallet";
import { useNetwork } from "@/presentation/app-shell/workspace";

export const TestBalance = ({ neededCents }: { neededCents: number | null }) => {
  const testnet = useNetwork() === "testnet";
  const connected = useWallet((state) => state.wallet !== null);
  const evmAddress = useWallet((state) => state.evmAddress);
  const balanceCents = useWallet((state) => state.balanceCents);
  const busy = useWallet((state) => state.linking || state.toppingUp);
  const linkEvm = useWallet((state) => state.linkEvm);
  const topUp = useWallet((state) => state.topUp);
  const [error, setError] = useState<string | null>(null);

  if (!testnet || !connected) return null;

  const short = balanceCents !== null && neededCents !== null && balanceCents < neededCents;

  const act = async () => {
    setError(null);
    try {
      await (evmAddress ? topUp() : linkEvm());
    } catch (problem) {
      setError(explain(problem, "That did not go through. Try again."));
    }
  };

  return (
    <div>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4">
        <p role="status" className={short ? "text-signal-text" : "text-mist"}>
          {evmAddress
            ? `You have ${balanceCents === null ? "-" : formatZec(balanceCents)} test ZEC${short ? ", not enough" : ""}`
            : "Test ZEC needs the 0x address in NoirWallet"}
        </p>
        <button type="button" onClick={act} disabled={busy} className={textAction}>
          {busy ? "One moment" : evmAddress ? "Get test ZEC" : "Share it"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-signal-text">
          {error}
        </p>
      )}
    </div>
  );
};
