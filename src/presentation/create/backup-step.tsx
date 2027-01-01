import { useCallback, useSyncExternalStore } from "react";
import type { PreparedVault, Quote } from "@/application/japri-gateway";
import { formatUsd } from "@/domain/handoff";
import { shorten, type RecoveryFile } from "@/domain/vault";
import { CopyAction } from "@/presentation/app-shell/copy-action";
import { downloadJson } from "@/presentation/app-shell/download-json";
import {
  code,
  divider,
  payAction,
  primaryAction,
  quietAction,
  textAction,
} from "@/presentation/app-shell/styles";
import { TestBalance } from "@/presentation/app-shell/test-balance";
import { useWallet } from "@/presentation/app-shell/use-wallet";
import { useNetwork } from "@/presentation/app-shell/workspace";
import { FactRow } from "@/presentation/create/fact-row";
import { useCreate } from "@/presentation/create/use-create";
import { Coin } from "@/presentation/ui/coin";
import { ArrowLeftIcon, DownloadSimpleIcon } from "@/presentation/ui/icons";

const subscribeToClock = (tick: () => void) => {
  const timer = setInterval(tick, 250);
  return () => clearInterval(timer);
};

const useSecondsUntil = (time: number) =>
  useSyncExternalStore(
    subscribeToClock,
    useCallback(() => Math.max(0, Math.ceil((time - Date.now()) / 1000)), [time]),
    () => 0,
  );

const RecoveryBackup = ({ recovery }: { recovery: RecoveryFile }) => {
  const confirmBackup = useCreate((state) => state.confirmBackup);
  const action = `${quietAction} grow px-3!`;

  const download = () => {
    downloadJson(`japri-recovery-${recovery.vault.slice(0, 10)}.json`, recovery);
    confirmBackup();
  };

  return (
    <div>
      <p className="leading-relaxed">
        Save this backup before you pay. It lets you take the money back even if you lose the link.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={download} className={action}>
          <DownloadSimpleIcon size={20} aria-hidden />
          Download recovery file
        </button>
        <CopyAction
          text={JSON.stringify(recovery, null, 2)}
          label="Copy backup"
          className={action}
          onCopied={confirmBackup}
        />
      </div>
    </div>
  );
};

const Payment = ({ quote, netCents }: { quote: Quote; netCents: number }) => {
  const wallet = useWallet((state) => state.wallet);
  const { busy, backedUp, error, refreshQuote, pay } = useCreate();
  const testnet = useNetwork() === "testnet";
  const balanceCents = useWallet((state) => state.balanceCents);
  const short = testnet && balanceCents !== null && balanceCents < quote.fundCents;
  const secondsLeft = useSecondsUntil(quote.expiresAt);
  const expired = secondsLeft === 0;
  const hint = expired
    ? "This quote has expired. Get a new one to pay."
    : short
      ? "Get more test ZEC first. It is free."
      : backedUp
      ? "Backup saved. Keep it somewhere private."
      : "Download or copy the backup first to turn this on.";

  return (
    <>
      <dl className={`${divider} space-y-2 pt-5`}>
        <FactRow
          label={
            <>
              They get, in <Coin symbol="USDT" />
            </>
          }
        >
          {formatUsd(netCents)}
        </FactRow>
        <FactRow label={testnet ? "You send, at a fixed test rate" : "You send, at a simulated rate"}>
          {quote.zecAmount} <Coin symbol="ZEC" />
        </FactRow>
        <FactRow label="Quote valid for">{expired ? "Expired" : `${secondsLeft}s`}</FactRow>
        {wallet && (
          <FactRow label={testnet ? "NoirWallet" : "Simulated wallet"}>
            <span className={code}>{shorten(wallet.address)}</span>
          </FactRow>
        )}
      </dl>
      <TestBalance neededCents={quote.fundCents} />
      <div>
        {expired ? (
          <button
            type="button"
            onClick={refreshQuote}
            disabled={busy !== null}
            aria-describedby="pay-hint"
            className={`${primaryAction} w-full disabled:opacity-100!`}
          >
            {busy ? "Refreshing quote" : "Refresh quote"}
          </button>
        ) : (
          <button
            type="button"
            onClick={pay}
            disabled={!backedUp || busy !== null || short}
            aria-describedby="pay-hint"
            className={`${payAction} w-full disabled:bg-line disabled:text-mist disabled:opacity-100!`}
          >
            {testnet ? "Pay with test ZEC" : "Pay from shielded ZEC"}
          </button>
        )}
        <p id="pay-hint" role="status" className="mt-3 text-sm text-mist">
          {hint}
        </p>
        {error && (
          <p role="alert" className="mt-2 text-sm text-signal-text">
            {error.message}
          </p>
        )}
      </div>
    </>
  );
};

const BackupContent = ({ prepared, quote }: { prepared: PreparedVault; quote: Quote }) => {
  const { busy, backToAmount } = useCreate();

  return (
    <div className="space-y-6">
      <RecoveryBackup recovery={prepared.recovery} />
      <Payment quote={quote} netCents={prepared.vault.netCents} />
      <button
        type="button"
        onClick={backToAmount}
        disabled={busy !== null}
        className={textAction}
      >
        <ArrowLeftIcon size={16} aria-hidden />
        Change amount
      </button>
    </div>
  );
};

export const BackupStep = () => {
  const { prepared, quote } = useCreate();
  return prepared && quote ? <BackupContent prepared={prepared} quote={quote} /> : null;
};
