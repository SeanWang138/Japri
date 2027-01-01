"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { explain } from "@/application/japri-gateway";
import { formatZec } from "@/domain/handoff";
import { shorten } from "@/domain/vault";
import { CopyAction } from "@/presentation/app-shell/copy-action";
import { code, label, quietAction } from "@/presentation/app-shell/styles";
import { useWallet } from "@/presentation/app-shell/use-wallet";
import { useNetwork } from "@/presentation/app-shell/workspace";
import { primaryButton, quietButton } from "@/presentation/ui/button";
import zec from "@/presentation/ui/coins/zec.svg";
import { PixelGlyph } from "@/presentation/ui/pixel-glyph";

const emptyWallet = "M1 1h7v1h-7zM0 2h1v1h-1zM8 2h1v1h-1zM0 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM6 4h3v1h-3zM0 5h1v1h-1zM6 5h3v1h-3zM0 6h1v1h-1zM8 6h1v1h-1zM1 7h7v1h-7z";

const fullWallet = "M1 1h4v1h-4zM0 2h5v1h-5zM0 3h5v1h-5zM0 4h6v1h-6zM8 4h1v1h-1zM0 5h6v1h-6zM8 5h1v1h-1zM0 6h9v1h-9zM1 7h7v1h-7z";

const connectedMark = "M6 0h3v1h-3zM6 1h3v1h-3zM6 2h3v1h-3z";

const card =
  "absolute top-16 right-4 left-auto z-30 m-0 w-[min(340px,calc(100vw-32px))] rounded-2xl border border-line bg-paper p-5 text-ink shadow-[0_12px_40px_rgb(10_15_36/0.16)] md:right-6";

const AddressLine = ({ network, address }: { network: string; address: string }) => (
  <div>
    <p className={label}>{network}</p>
    <p className={`${code} mt-1 break-all`}>{address}</p>
    <CopyAction
      text={address}
      label={`Copy ${network} address`}
      className={`${quietAction} mt-3 w-full`}
    />
  </div>
);

const Account = ({ address }: { address: string }) => {
  const disconnect = useWallet((state) => state.disconnect);
  const evmAddress = useWallet((state) => state.evmAddress);
  const balanceCents = useWallet((state) => state.balanceCents);
  const refreshBalance = useWallet((state) => state.refreshBalance);
  const simulated = useNetwork() === "simulation";
  const balance = balanceCents === null ? null : formatZec(balanceCents);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    const reload = () => {
      if (!document.hidden) void refreshBalance();
    };
    document.addEventListener("visibilitychange", reload);
    return () => document.removeEventListener("visibilitychange", reload);
  }, [refreshBalance]);

  return (
    <>
      <button
        type="button"
        popoverTarget={menuId}
        aria-label={`Wallet connected: ${shorten(address)}${balance ? `, ${balance} test ZEC` : ""}`}
        className={`${quietButton} gap-2.5 px-4! normal-case!`}
      >
        {balance && (
          <span className="flex items-center gap-2 border-r border-current/25 pr-3 max-sm:hidden">
            <Image src={zec} alt="" className="size-[18px] rounded-full ring-1 ring-current/50" />
            <span className="tabular-nums">{balance} ZEC</span>
          </span>
        )}
        <PixelGlyph d={fullWallet} mark={connectedMark} />
        {shorten(address)}
      </button>
      <div ref={menu} id={menuId} popover="auto" className={card}>
        <p className={label}>{simulated ? "Connected, simulated" : "Connected with NoirWallet"}</p>
        {balance && (
          <p className="mt-2 text-2xl tracking-tight tabular-nums">
            {balance} <span className="text-base text-mist">test ZEC</span>
          </p>
        )}
        <div className="mt-4 grid gap-4">
          <AddressLine network="Zcash" address={address} />
          {evmAddress && <AddressLine network="BNB" address={evmAddress} />}
          <button
            type="button"
            onClick={() => {
              menu.current?.hidePopover();
              void disconnect();
            }}
            className={quietAction}
          >
            Disconnect
          </button>
        </div>
      </div>
    </>
  );
};

export const WalletButton = () => {
  const wallet = useWallet((state) => state.wallet);
  const connecting = useWallet((state) => state.connecting);
  const connect = useWallet((state) => state.connect);
  const [error, setError] = useState<string | null>(null);

  const open = async () => {
    setError(null);
    try {
      await connect();
    } catch (problem) {
      setError(explain(problem, "The wallet did not connect. Try again."));
    }
  };

  if (wallet) return <Account address={wallet.address} />;

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={connecting}
        className={`${primaryButton} gap-2.5 px-4!`}
      >
        <PixelGlyph d={emptyWallet} />
        {connecting ? "Connecting" : "Connect wallet"}
      </button>
      {error && (
        <div role="alert" className={`${card} rise-in`}>
          <p className="text-[15px] leading-normal">{error}</p>
          <button type="button" onClick={() => setError(null)} className={`${quietAction} mt-4 w-full`}>
            Close
          </button>
        </div>
      )}
    </>
  );
};
