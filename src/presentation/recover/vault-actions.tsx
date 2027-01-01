"use client";

import { useRef, useState, type FormEvent } from "react";
import { REVOKE_FEE_CENTS, formatUsd, formatZec } from "@/domain/handoff";
import {
  SWAP_MIN_CENTS,
  estimateRevokeCostCents,
  isAddress,
  type Vault,
} from "@/domain/vault";
import {
  dangerAction,
  divider,
  inputField,
  label,
  numeric,
  primaryAction,
  quietAction,
} from "@/presentation/app-shell/styles";
import { useWallet } from "@/presentation/app-shell/use-wallet";
import { useNetwork } from "@/presentation/app-shell/workspace";
import { Row } from "./row";
import { useRecover } from "./use-recover";

const drawer = "rise-in mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2 lg:gap-x-20";
const buttons = "mt-6 grid gap-3 sm:grid-cols-2";

type RevokeConfirmProps = {
  vault: Vault;
  swapCents: number;
  onConfirm: () => void;
  onCancel: () => void;
};

export const RevokeConfirm = ({ vault, swapCents, onConfirm, onCancel }: RevokeConfirmProps) => {
  const testnet = useNetwork() === "testnet";
  const connected = useWallet((state) => state.wallet !== null);

  return (
    <div className={drawer}>
      <div>
        <h4 className="text-lg">Revoke this link?</h4>
        <p className="mt-2 leading-relaxed text-mist">
          {testnet ? (
            connected
              ? "The link stops working and the balance is swapped back to test ZEC in your wallet."
              : "The link stops working and the test USDT moves to an address only your backup opens. Connect your wallet first to get test ZEC instead."
          ) : (
            <>
              The link stops working and the balance is swapped back to your ZEC wallet. Sending and
              taking back costs about{" "}
              <span className={numeric}>{formatUsd(estimateRevokeCostCents(vault.netCents))}</span> in
              total, including swap costs. This is an estimate from simulated rates.
            </>
          )}
        </p>
      </div>
      <div>
        <dl className="grid gap-2">
          <Row label="Vault balance">{formatUsd(vault.balanceCents)}</Row>
          <Row label="Fee">-{formatUsd(REVOKE_FEE_CENTS)}</Row>
          <div className={`${divider} mt-1 pt-3`}>
            <Row label={testnet ? "Comes back" : "Swapped to ZEC"}>
              {testnet && connected ? `${formatZec(swapCents)} ZEC` : formatUsd(swapCents)}
            </Row>
          </div>
        </dl>
        <div className={buttons}>
          <button type="button" onClick={onConfirm} className={dangerAction}>
            Confirm revoke
          </button>
          <button type="button" onClick={onCancel} className={quietAction}>
            Keep the link
          </button>
        </div>
      </div>
    </div>
  );
};

type SweepFormProps = {
  vault: Vault;
  sweepCents: number;
  running: boolean;
  onLeave: () => void;
  onCancel: () => void;
};

export const SweepForm = ({ vault, sweepCents, running, onLeave, onCancel }: SweepFormProps) => {
  const sweep = useRecover((state) => state.sweep);
  const [recipient, setRecipient] = useState("");
  const [invalid, setInvalid] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const fieldId = `recipient-${vault.address}`;
  const errorId = `${fieldId}-error`;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isAddress(recipient)) {
      setInvalid(true);
      field.current?.focus();
      return;
    }
    onLeave();
    void sweep(vault.address, recipient);
  };

  return (
    <form onSubmit={submit} noValidate className={drawer}>
      <div>
        <h4 className="text-lg">Send what is left to your address</h4>
        <p className="mt-2 leading-relaxed text-mist">
          After the <span className={numeric}>{formatUsd(REVOKE_FEE_CENTS)}</span> fee,{" "}
          <span className={numeric}>{formatUsd(sweepCents)}</span> is left. That is below the{" "}
          <span className={numeric}>{formatUsd(SWAP_MIN_CENTS)}</span> minimum for a swap to ZEC, so
          send it to a BNB Chain address you own.
        </p>
      </div>
      <div>
        <label htmlFor={fieldId} className={label}>
          Your 0x address
        </label>
        <input
          ref={field}
          id={fieldId}
          value={recipient}
          onChange={(event) => {
            setRecipient(event.target.value);
            setInvalid(false);
          }}
          disabled={running}
          placeholder="0x"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
          className={`${inputField} mt-2 font-mono tracking-[-0.03em]`}
        />
        {invalid && (
          <p id={errorId} role="alert" className="mt-2 text-sm text-signal-text">
            Enter a full address: 0x followed by 40 characters, using 0 to 9 and a to f.
          </p>
        )}
        <div className={buttons}>
          <button type="submit" disabled={running} className={primaryAction}>
            {running ? "Sweeping" : "Confirm sweep"}
          </button>
          <button type="button" onClick={onCancel} disabled={running} className={quietAction}>
            Not now
          </button>
        </div>
      </div>
    </form>
  );
};
