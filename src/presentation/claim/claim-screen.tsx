"use client";

import { useEffect } from "react";
import type { ClaimView } from "@/application/claim-store";
import { Panel } from "@/presentation/app-shell/boxes";
import { Disclosure } from "@/presentation/app-shell/disclosure";
import { OnChain } from "@/presentation/app-shell/on-chain";
import { useNetwork } from "@/presentation/app-shell/workspace";
import { ClaimForm } from "@/presentation/claim/claim-form";
import { ClaimNotice } from "@/presentation/claim/claim-notice";
import { ClaimReceipt } from "@/presentation/claim/claim-receipt";
import { useClaim } from "@/presentation/claim/use-claim";
import { FlightPath } from "@/presentation/ui/flight-path";

const flights: Partial<Record<ClaimView, { progress: number; caption: string }>> = {
  funding: { progress: 25, caption: "Still being funded" },
  ready: { progress: 50, caption: "Ready to claim" },
  claiming: { progress: 75, caption: "Claiming" },
  success: { progress: 100, caption: "Claimed" },
  claimed: { progress: 100, caption: "Already claimed" },
  revoked: { progress: 0, caption: "Taken back by the sender" },
  expired: { progress: 50, caption: "Expired" },
};

const Body = ({ view }: { view: ClaimView }) => {
  if (view === "ready" || view === "claiming") return <ClaimForm />;
  if (view === "success") return <ClaimReceipt />;
  return <ClaimNotice key={view} view={view} />;
};

const TechnicalDetails = () => {
  const vault = useClaim((state) => state.vault);
  const testnet = useNetwork() === "testnet";
  if (!vault) return null;

  const hash = vault.claim?.txHash;
  const rows = [
    { term: "Vault address", kind: "address" as const, value: vault.address },
    ...(hash ? [{ term: "Transaction hash", kind: "tx" as const, value: hash }] : []),
  ];

  return (
    <div className="mt-8 -mb-3 md:-mb-5">
      <Disclosure summary="Technical details">
        <dl className="space-y-3 text-sm">
          {rows.map(({ term, kind, value }) => (
            <div key={term}>
              <dt className="text-mist">{term}</dt>
              <dd className="mt-1">
                <OnChain kind={kind} value={value} full />
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-mist">
          {testnet
            ? "Real transactions on BNB testnet. Test USDT has no value."
            : "Simulated. These values do not exist on BNB Chain."}
        </p>
      </Disclosure>
    </div>
  );
};

export const ClaimScreen = () => {
  const view = useClaim((state) => state.view);
  const open = useClaim((state) => state.open);
  const flight = flights[view];

  useEffect(() => {
    const read = () => void open(location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [open]);

  return (
    <Panel className="mx-auto max-w-[480px] overflow-x-clip">
      {flight && (
        <div className="mb-10">
          <FlightPath {...flight} homebound={view === "revoked"} from="Sender" to="Your wallet" />
        </div>
      )}
      <Body view={view} />
      <TechnicalDetails />
    </Panel>
  );
};
