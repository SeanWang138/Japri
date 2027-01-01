"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { formatUsd } from "@/domain/handoff";
import { isAddress, shorten } from "@/domain/vault";
import {
  code,
  inputField,
  label,
  numeric,
  primaryAction,
  quietAction,
  textAction,
  title,
} from "@/presentation/app-shell/styles";
import { ClaimAmount } from "@/presentation/claim/claim-amount";
import { PocketBackup } from "@/presentation/claim/pocket-backup";
import { useClaim } from "@/presentation/claim/use-claim";
import { ClipboardTextIcon } from "@/presentation/ui/icons";

const errorText = "mt-2 text-sm text-signal-text";
const hintText = "mt-2 text-sm text-mist";

export const ClaimForm = () => {
  const { view, payload, vault, error, backedUp, claim, clearError, createPocket } = useClaim();
  const [answer, setAnswer] = useState("");
  const [address, setAddress] = useState("");
  const [usesPocket, setUsesPocket] = useState(false);
  const [pasteBlocked, setPasteBlocked] = useState(false);
  const answerInput = useRef<HTMLInputElement>(null);
  const addressInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (error?.field === "answer") answerInput.current?.focus();
    if (error?.field === "address") addressInput.current?.focus();
  }, [error]);

  if (!payload || !vault) return null;

  const claiming = view === "claiming";
  const needsBackup = usesPocket && !backedUp;
  const answerError = error?.field === "answer" ? error.message : null;
  const addressError = error?.field === "address" ? error.message : null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void claim(answer, usesPocket ? null : address);
  };

  const editAddress = (value: string) => {
    setAddress(value);
    setPasteBlocked(false);
    clearError();
  };

  const paste = async () => {
    try {
      editAddress((await navigator.clipboard.readText()).trim());
    } catch {
      setPasteBlocked(true);
      addressInput.current?.focus();
    }
  };

  const switchDestination = () => {
    setUsesPocket(!usesPocket);
    setPasteBlocked(false);
    clearError();
    if (!usesPocket) void createPocket();
  };

  return (
    <form onSubmit={submit} noValidate className="rise-in">
      <h1 className={title}>Someone sent you money</h1>

      <fieldset disabled={claiming} className="mt-6 min-w-0 space-y-6">
        <legend className="sr-only">Claim details</legend>

        <ClaimAmount netCents={vault.netCents} caption="You get, in" />

        {payload.lock === 1 && (
          <div>
            <label htmlFor="claim-answer" className="block wrap-anywhere">
              {payload.q}
            </label>
            <input
              ref={answerInput}
              id="claim-answer"
              value={answer}
              onChange={(event) => {
                setAnswer(event.target.value);
                clearError();
              }}
              placeholder="Your answer"
              autoComplete="off"
              autoCapitalize="none"
              aria-invalid={answerError !== null}
              aria-describedby="claim-answer-note"
              className={`${inputField} mt-2`}
            />
            <p
              id="claim-answer-note"
              role={answerError ? "alert" : undefined}
              className={answerError ? errorText : hintText}
            >
              {answerError ?? "The sender asked this to make sure it is you."}
            </p>
          </div>
        )}

        <div>
          <div className="flex min-h-11 items-center justify-between gap-3">
            {usesPocket ? (
              <p className={label}>Send it to</p>
            ) : (
              <label htmlFor="claim-address" className={label}>
                Send it to
              </label>
            )}
            <button type="button" onClick={switchDestination} className={textAction}>
              {usesPocket ? "Use my own address" : "I don\u2019t have a wallet"}
            </button>
          </div>

          {usesPocket ? (
            <div className="mt-2">
              <PocketBackup />
            </div>
          ) : (
            <>
              <div className="mt-1 flex gap-2">
                <input
                  ref={addressInput}
                  id="claim-address"
                  value={address}
                  onChange={(event) => editAddress(event.target.value)}
                  placeholder="0x"
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-invalid={addressError !== null}
                  aria-describedby="claim-address-note"
                  className={`${inputField} min-w-0 font-mono tracking-[-0.03em]`}
                />
                <button type="button" onClick={paste} className={`${quietAction} shrink-0`}>
                  <ClipboardTextIcon size={20} aria-hidden />
                  Paste
                </button>
              </div>
              <p
                id="claim-address-note"
                role={addressError || pasteBlocked ? "alert" : undefined}
                className={addressError ? errorText : hintText}
              >
                {addressError ??
                  (pasteBlocked ? (
                    "Your browser blocked the button. Press and hold the field, then choose Paste."
                  ) : isAddress(address) ? (
                    <>
                      The money goes to <span className={code}>{shorten(address.trim())}</span>.
                    </>
                  ) : (
                    "A BNB Chain address, starting with 0x."
                  ))}
              </p>
            </>
          )}
        </div>
      </fieldset>

      {error?.field === "form" && (
        <p role="alert" className="mt-4 text-sm text-signal-text">
          {error.message}
        </p>
      )}

      <button
        type="submit"
        disabled={needsBackup}
        aria-disabled={claiming}
        aria-describedby={needsBackup ? "claim-reason" : undefined}
        className={`${primaryAction} mt-6 w-full aria-disabled:cursor-progress`}
      >
        {claiming ? (
          <>
            Claiming
            <span aria-hidden className="conduit-wire conduit-wire-live h-0.5 w-10" />
          </>
        ) : (
          <span>
            Claim <span className={numeric}>{formatUsd(vault.netCents)}</span> + gas
          </span>
        )}
      </button>
      {needsBackup && (
        <p id="claim-reason" className="mt-2 text-center text-sm text-mist">
          Save your wallet key first.
        </p>
      )}
    </form>
  );
};
