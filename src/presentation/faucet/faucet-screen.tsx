"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { FAUCET_AMOUNTS } from "@/application/faucet-store";
import { formatUsd } from "@/domain/handoff";
import { Panel } from "@/presentation/app-shell/boxes";
import { CopyAction } from "@/presentation/app-shell/copy-action";
import { OnChain } from "@/presentation/app-shell/on-chain";
import {
  chip,
  divider,
  headline,
  inputField,
  label,
  numeric,
  primaryAction,
  quietAction,
} from "@/presentation/app-shell/styles";
import { useFaucet } from "@/presentation/faucet/use-faucet";
import { Coin } from "@/presentation/ui/coin";

const token = process.env.NEXT_PUBLIC_USDT_ADDRESS;

const Receipt = () => {
  const receipt = useFaucet((state) => state.receipt);
  if (!receipt) return null;

  return (
    <div role="status" className={`${divider} rise-in mt-8 pt-6`}>
      <p className="text-lg">{formatUsd(receipt.cents)} in test USDT has arrived.</p>
      <dl className="mt-4 space-y-2">
        {[
          { term: "Sent to", value: <OnChain kind="address" value={receipt.recipient} /> },
          { term: "Balance now", value: formatUsd(receipt.balanceCents) },
          { term: "Transaction", value: <OnChain kind="tx" value={receipt.txHash} /> },
        ].map(({ term, value }) => (
          <div key={term} className="flex items-baseline justify-between gap-4">
            <dt className="text-mist">{term}</dt>
            <dd className={numeric}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

export const FaucetScreen = () => {
  const recipient = useFaucet((state) => state.recipient);
  const cents = useFaucet((state) => state.cents);
  const minting = useFaucet((state) => state.minting);
  const error = useFaucet((state) => state.error);
  const editRecipient = useFaucet((state) => state.editRecipient);
  const chooseAmount = useFaucet((state) => state.chooseAmount);
  const mint = useFaucet((state) => state.mint);
  const field = useRef<HTMLInputElement>(null);
  const invalid = error?.field === "address";

  useEffect(() => {
    if (invalid) field.current?.focus();
  }, [invalid]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void mint();
  };

  return (
    <Panel className="mx-auto max-w-[560px]">
      <h1 className={headline}>Get test USDT</h1>
      <p className="mt-2 leading-relaxed text-pretty text-mist">
        Free play money for BNB testnet. It has no value, and you need no BNB to receive it.
      </p>

      <form onSubmit={submit} noValidate className="mt-8">
        <fieldset disabled={minting} className="min-w-0 space-y-6">
          <div>
            <label htmlFor="faucet-address" className={label}>
              Your 0x address
            </label>
            <input
              ref={field}
              id="faucet-address"
              value={recipient}
              onChange={(event) => editRecipient(event.target.value)}
              placeholder="0x"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={invalid}
              aria-describedby={invalid ? "faucet-address-error" : undefined}
              className={`${inputField} mt-2 font-mono tracking-[-0.03em]`}
            />
            {invalid && (
              <p id="faucet-address-error" role="alert" className="mt-2 text-sm text-signal-text">
                {error.message}
              </p>
            )}
          </div>
          <div>
            <p id="faucet-amount" className={label}>
              Amount, in <Coin symbol="USDT" />
            </p>
            <div role="group" aria-labelledby="faucet-amount" className="mt-2 flex gap-2">
              {FAUCET_AMOUNTS.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  aria-pressed={amount === cents}
                  onClick={() => chooseAmount(amount)}
                  className={`${chip} h-14 flex-1`}
                >
                  ${amount / 100}
                </button>
              ))}
            </div>
          </div>
        </fieldset>
        <button type="submit" disabled={minting} className={`${primaryAction} mt-6 w-full`}>
          {minting ? "Minting test USDT" : "Mint test USDT"}
        </button>
        {error?.field === "form" && (
          <p role="alert" className="mt-3 text-sm text-signal-text">
            {error.message}
          </p>
        )}
      </form>

      <Receipt />

      {token && (
        <div className={`${divider} mt-8 pt-6`}>
          <p className="leading-relaxed text-mist">
            Not showing in your wallet? Add this token contract on BNB testnet.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <OnChain kind="address" value={token} />
            <CopyAction text={token} label="Copy contract" className={quietAction} />
          </div>
        </div>
      )}
    </Panel>
  );
};
