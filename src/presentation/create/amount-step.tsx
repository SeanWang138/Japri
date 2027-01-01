import { useEffect, useRef, type FormEvent } from "react";
import {
  formatUsd,
  fundingCents,
  GAS_CENTS,
  MAX_NET_CENTS,
  MIN_NET_CENTS,
  parseUsd,
  reviewDraft,
} from "@/domain/handoff";
import { estimateRevokeCostCents } from "@/domain/vault";
import {
  chip,
  divider,
  inputField,
  label,
  numeric,
  primaryAction,
} from "@/presentation/app-shell/styles";
import { useWallet } from "@/presentation/app-shell/use-wallet";
import { FactRow } from "@/presentation/create/fact-row";
import { LockFields } from "@/presentation/create/lock-fields";
import { useCreate } from "@/presentation/create/use-create";
import { Coin } from "@/presentation/ui/coin";

const presets = ["5", "10", "25", "50"];

const AmountField = () => {
  const amount = useCreate((state) => state.draft.amount);
  const error = useCreate((state) => state.error);
  const editDraft = useCreate((state) => state.editDraft);
  const invalid = error?.source === "amount";

  return (
    <div className="@container">
      <label htmlFor="amount" className={label}>
        They get, in <Coin symbol="USDT" />
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          id="amount"
          inputMode="decimal"
          autoComplete="off"
          maxLength={9}
          value={amount}
          onChange={(event) => editDraft({ amount: event.target.value.replace(",", ".") })}
          aria-invalid={invalid}
          aria-describedby="amount-hint"
          className={`${inputField} ${numeric} h-14! min-w-0 basis-full text-2xl! @sm:flex-1`}
        />
        <div role="group" aria-label="Quick amounts" className="flex grow gap-2 @sm:grow-0">
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={parseUsd(amount) === parseUsd(preset)}
              onClick={() => editDraft({ amount: preset })}
              className={`${chip} h-14 min-w-12 flex-1`}
            >
              ${preset}
            </button>
          ))}
        </div>
      </div>
      <p
        id="amount-hint"
        role={invalid ? "alert" : undefined}
        className={`mt-2 text-sm ${invalid ? "text-signal-text" : "text-mist"}`}
      >
        {invalid
          ? error.message
          : `From ${formatUsd(MIN_NET_CENTS)} to ${formatUsd(MAX_NET_CENTS)} per link.`}
      </p>
    </div>
  );
};

const Costs = () => {
  const amount = useCreate((state) => state.draft.amount);
  const review = reviewDraft({ amount, locked: false, question: "", answer: "" });
  const netCents = review.ok ? review.request.netCents : null;

  return (
    <dl className={`${divider} space-y-2 pt-5`}>
      <FactRow label="Gas included">{formatUsd(GAS_CENTS)}</FactRow>
      <FactRow
        label={
          <>
            You pay, in <Coin symbol="ZEC" />
          </>
        }
      >
        {netCents === null ? "-" : formatUsd(fundingCents(netCents))}
      </FactRow>
      <FactRow label="Cost to take it back, estimated">
        {netCents === null ? "-" : formatUsd(estimateRevokeCostCents(netCents))}
      </FactRow>
    </dl>
  );
};

export const AmountStep = () => {
  const busy = useCreate((state) => state.busy);
  const wallet = useWallet((state) => state.wallet);
  const error = useCreate((state) => state.error);
  const prepare = useCreate((state) => state.prepare);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (error) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [error]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void prepare();
  };

  const idleLabel = wallet ? "Continue" : "Connect NoirWallet";
  const busyLabel = busy === "connecting" ? "Connecting NoirWallet" : "Preparing your vault";

  return (
    <form ref={form} onSubmit={submit} noValidate>
      <fieldset disabled={busy !== null} className="min-w-0 space-y-6">
        <AmountField />
        <LockFields />
        <Costs />
        <div>
          <button type="submit" className={`${primaryAction} w-full disabled:opacity-100!`}>
            {busy ? busyLabel : idleLabel}
          </button>
          <p role="status" className="sr-only">
            {busy && busyLabel}
          </p>
          {error?.source === "gateway" && (
            <p role="alert" className="mt-3 text-sm text-signal-text">
              {error.message}
            </p>
          )}
        </div>
      </fieldset>
    </form>
  );
};
