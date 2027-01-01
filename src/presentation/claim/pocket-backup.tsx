"use client";

import { useState, useSyncExternalStore } from "react";
import type { Pocket } from "@/application/japri-gateway";
import { CopyAction } from "@/presentation/app-shell/copy-action";
import { downloadJson } from "@/presentation/app-shell/download-json";
import { code, note, quietAction, textAction } from "@/presentation/app-shell/styles";
import { useClaim } from "@/presentation/claim/use-claim";
import { CheckCircleIcon, DownloadSimpleIcon } from "@/presentation/ui/icons";

const IN_APP_BROWSER = /WhatsApp|Telegram|Instagram|FBAN|FBAV/i;

const subscribe = () => () => {};
const isInAppBrowser = () => IN_APP_BROWSER.test(navigator.userAgent);

export const PocketKeyActions = ({ pocket }: { pocket: Pocket }) => {
  const confirmBackup = useClaim((state) => state.confirmBackup);
  const [shown, setShown] = useState(false);
  const inAppBrowser = useSyncExternalStore(subscribe, isInAppBrowser, () => false);

  const download = () => {
    downloadJson(`japri-wallet-${pocket.address.slice(2, 8)}.json`, {
      kind: "japri-pocket",
      version: 1,
      ...pocket,
    });
    confirmBackup();
  };

  return (
    <>
      {inAppBrowser && (
        <p className="mt-3 text-sm">
          Downloads may not work inside this chat app. Copying the key is safer.
        </p>
      )}
      <div className="mt-4 grid gap-2">
        <CopyAction
          text={pocket.privateKey}
          label="Copy key"
          className={quietAction}
          onCopied={confirmBackup}
        />
        <button type="button" onClick={download} className={quietAction}>
          <DownloadSimpleIcon size={20} aria-hidden />
          Download key file
        </button>
      </div>
      <details className="mt-2 text-sm" onToggle={(event) => setShown(event.currentTarget.open)}>
        <summary className="flex min-h-11 cursor-pointer items-center font-medium">
          Show key
        </summary>
        {shown && <p className={`${code} pb-2 break-all select-all`}>{pocket.privateKey}</p>}
      </details>
    </>
  );
};

export const PocketBackup = () => {
  const { pocket, pocketStatus, backedUp, createPocket } = useClaim();

  if (!pocket) {
    return pocketStatus === "failed" ? (
      <div role="alert">
        <p className="text-signal-text">We could not create a wallet.</p>
        <button type="button" onClick={() => void createPocket()} className={textAction}>
          Try again
        </button>
      </div>
    ) : (
      <p role="status" className="flex min-h-12 items-center gap-3">
        Creating your wallet
        <span aria-hidden className="conduit-wire conduit-wire-live h-0.5 w-10" />
      </p>
    );
  }

  return (
    <div className="rise-in">
      <h2>Your Private Pocket</h2>
      <p className={`${code} mt-2 rounded-lg bg-paper p-4 break-all`}>{pocket.address}</p>
      <p className={`${note} mt-4`}>
        This is a new wallet for this money. Its key is the only way in, and nobody can recover it
        for you. Save it somewhere safe.
      </p>
      <PocketKeyActions pocket={pocket} />
      <p role="status" className="text-sm font-medium text-verified-text">
        {backedUp && (
          <span className="flex items-center gap-2">
            <CheckCircleIcon size={20} aria-hidden />
            Keep that key safe. You can claim now.
          </span>
        )}
      </p>
    </div>
  );
};
