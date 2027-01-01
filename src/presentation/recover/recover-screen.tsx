"use client";

import { Panel } from "@/presentation/app-shell/boxes";
import { headline, label, quietAction, title } from "@/presentation/app-shell/styles";
import { useWallet } from "@/presentation/app-shell/use-wallet";
import { useNetwork } from "@/presentation/app-shell/workspace";
import { FlightPath } from "@/presentation/ui/flight-path";
import { BackupImport, WalletScan } from "./find-links";
import { useRecover } from "./use-recover";
import { VaultRow } from "./vault-row";

const flights = {
  idle: { progress: 50, caption: "Find a link to take back", homebound: false },
  flying: { progress: 25, caption: "Flying back to you", homebound: true },
  home: { progress: 0, caption: "Home again", homebound: true },
};

const RecoverFlight = () => {
  const flight = useRecover(({ jobs, vaults }) => {
    const revokes = vaults.filter(({ address }) => jobs[address]?.action === "revoke");
    if (revokes.some(({ address }) => jobs[address]?.phase === "running")) return "flying";
    if (revokes.some(({ status }) => status === "active")) return "idle";
    return vaults.some(({ address, status }) => status === "returned" && address in jobs)
      ? "home"
      : "idle";
  });

  return <FlightPath {...flights[flight]} />;
};

const EmptyList = () => {
  const lookup = useRecover((state) => state.lookup);
  const loadSamples = useRecover((state) => state.loadSamples);

  if (useNetwork() === "testnet") {
    return (
      <p className="mt-6 max-w-[60ch] leading-relaxed text-mist">
        No links were found for this wallet on testnet. Add a backup, or create a link first.
      </p>
    );
  }

  return (
    <div className="mt-6 grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_220px] md:gap-10">
      <p className="max-w-[60ch] leading-relaxed text-mist">
        No links were found. This wallet has not funded one in this browser. Add a backup, or load
        sample links to try the simulation.
      </p>
      <button
        type="button"
        onClick={loadSamples}
        disabled={lookup !== null}
        className={`${quietAction} w-full`}
      >
        {lookup === "samples" ? "Loading samples" : "Load sample links"}
      </button>
    </div>
  );
};

export const RecoverScreen = () => {
  const vaults = useRecover((state) => state.vaults);
  const scanned = useRecover((state) => state.checkedAt > 0);
  const wallet = useWallet((state) => state.wallet);

  return (
    <div className="mx-auto grid w-full max-w-[1000px] gap-4">
      <Panel className="overflow-clip">
        <RecoverFlight />
        <h1 className={`${headline} mt-10 md:mt-12`}>Take back a link</h1>
        <p className="mt-2 leading-relaxed text-pretty text-mist">
          You do not need the original link or the lock answer.
        </p>
        <div className="mt-10 grid gap-12 md:grid-cols-2 lg:gap-20">
          <WalletScan />
          <BackupImport />
        </div>
      </Panel>

      {((wallet && scanned) || vaults.length > 0) && (
        <Panel className="rise-in">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className={title}>Your links</h2>
            {vaults.length > 0 && (
              <span className={label}>
                {vaults.length} {vaults.length === 1 ? "link" : "links"}
              </span>
            )}
          </div>
          {vaults.length > 0 ? (
            <ul className="mt-8 divide-y divide-line">
              {vaults.map((vault, index) => (
                <VaultRow key={vault.address} vault={vault} order={index} />
              ))}
            </ul>
          ) : (
            <EmptyList />
          )}
        </Panel>
      )}
    </div>
  );
};
