"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { shorten } from "@/domain/vault";
import { Disclosure } from "@/presentation/app-shell/disclosure";
import {
  code,
  inputField,
  label as labelText,
  primaryAction,
  quietAction,
  title,
} from "@/presentation/app-shell/styles";
import { useWallet } from "@/presentation/app-shell/use-wallet";
import { useNetwork } from "@/presentation/app-shell/workspace";
import { FileArrowUpIcon, WalletIcon } from "@/presentation/ui/icons";
import { useRecover } from "./use-recover";

export const WalletScan = () => {
  const lookup = useRecover((state) => state.lookup);
  const error = useRecover((state) => state.lookupError);
  const wallet = useWallet((state) => state.wallet);
  const count = useRecover((state) => state.vaults.length);
  const scanned = useRecover((state) => state.checkedAt > 0);
  const scan = useRecover((state) => state.scan);
  const simulated = useNetwork() === "simulation";

  const label =
    lookup === "connecting"
      ? "Connecting NoirWallet"
      : lookup === "scanning"
        ? "Scanning for links"
        : wallet && scanned
          ? "Scan again"
          : "Scan with NoirWallet";

  return (
    <div>
      <h2 className={title}>Use your wallet</h2>
      <p className="mt-3 leading-relaxed text-mist">
        Your wallet finds every link it has funded.
      </p>
      <button
        type="button"
        onClick={scan}
        disabled={lookup !== null}
        className={`${primaryAction} mt-6 w-full`}
      >
        {lookup === "connecting" || lookup === "scanning" ? (
          <span aria-hidden className="conduit-pulse mx-1.5 size-2 bg-beam" />
        ) : (
          <WalletIcon size={20} aria-hidden />
        )}
        {label}
      </button>
      <p role="status" className="mt-3 text-sm text-mist">
        {lookup ? (
          "Looking for your links."
        ) : wallet ? (
          <>
            Connected to <span className={code}>{shorten(wallet.address)}</span>
            {simulated && " (simulated)"}.{" "}
            {scanned
              ? `${count} ${count === 1 ? "link" : "links"} listed.`
              : "Scan to find your links."}
          </>
        ) : (
          simulated ? "Simulated. No real wallet is opened." : "Opens NoirWallet to sign one message. It moves no money."
        )}
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-signal-text">
          {error}
        </p>
      )}
    </div>
  );
};

export const BackupImport = () => {
  const importing = useRecover((state) => state.importing);
  const error = useRecover((state) => state.importError);
  const notice = useRecover((state) => state.importNotice);
  const importBackup = useRecover((state) => state.importBackup);
  const [dragging, setDragging] = useState(false);
  const [source, setSource] = useState<"file" | "paste">("file");
  const [pasted, setPasted] = useState("");
  const fileFailed = error !== null && source === "file";
  const pasteFailed = error !== null && source === "paste";

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSource("file");
      void importBackup(file);
    }
    event.target.value = "";
  };

  const submitPasted = async (event: FormEvent) => {
    event.preventDefault();
    setSource("paste");
    if (await importBackup(new Blob([pasted]))) setPasted("");
  };

  return (
    <div>
      <h2 className={title}>Use your backup</h2>
      <div
        className={`relative mt-6 grid min-h-48 place-items-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-beam-strong ${
          dragging ? "border-beam bg-beam-tint" : "border-[#8490b0] bg-paper hover:border-beam"
        }`}
      >
        <div>
          <FileArrowUpIcon size={24} aria-hidden className="mx-auto" />
          <label htmlFor="recovery-file" className="mt-3 block">
            {importing ? "Reading the file" : "Choose or drop a recovery file"}
          </label>
          <p id="recovery-hint" className="mt-1 text-sm text-balance text-mist">
            The JSON file you saved before paying, up to 100 KB.
          </p>
        </div>
        <input
          id="recovery-file"
          type="file"
          accept=".json,application/json"
          onChange={pick}
          onDragEnter={() => setDragging(true)}
          onDragLeave={() => setDragging(false)}
          onDrop={() => setDragging(false)}
          aria-invalid={fileFailed}
          aria-describedby={fileFailed ? "recovery-hint recovery-error" : "recovery-hint"}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </div>
      <div className="mt-4">
        <Disclosure summary="Paste backup instead">
          <form onSubmit={submitPasted}>
            <label htmlFor="pasted-backup" className={`${labelText} block`}>
              Backup text
            </label>
            <textarea
              id="pasted-backup"
              value={pasted}
              onChange={(event) => setPasted(event.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={pasteFailed}
              aria-describedby={pasteFailed ? "recovery-error" : undefined}
              className={`${inputField} font-mono mt-2 block min-h-28 resize-y py-3`}
            />
            <button
              type="submit"
              disabled={importing}
              className={`${quietAction} mt-3 w-full`}
            >
              {importing ? "Restoring backup" : "Restore backup"}
            </button>
          </form>
        </Disclosure>
      </div>
      <p role="status" className="text-sm text-verified-text">
        {notice && <span className="mt-1 block">{notice}</span>}
      </p>
      {error && (
        <p id="recovery-error" role="alert" className="mt-1 text-sm text-signal-text">
          {error}
        </p>
      )}
    </div>
  );
};
