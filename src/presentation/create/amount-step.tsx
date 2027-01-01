import { useEffect, useRef, type FormEvent } from "react";
import { formatUsd, GAS_CENTS, quoteDraft, reviewDraft } from "@/domain/handoff";
import { estimateRevokeCostCents } from "@/domain/vault";
import { divider, primaryAction } from "@/presentation/app-shell/styles";
import { TestBalance } from "@/presentation/app-shell/test-balance";
import { useWallet } from "@/presentation/app-shell/use-wallet";
import { FactRow } from "@/presentation/create/fact-row";
import { LockFields } from "@/presentation/create/lock-fields";
import { useCreate } from "@/presentation/create/use-create";
import { AmountField } from "@/presentation/ui/amount-field";
import { useEarlyInput } from "@/presentation/ui/use-early-input";

const presets = [500, 1000, 2500, 5000];

const Costs = ({ netCents }: { netCents: number | null }) => (
  <dl className={`${divider} space-y-2 pt-5`}>
    <FactRow label="Gas included for them">{formatUsd(GAS_CENTS)}</FactRow>
    <FactRow label="Cost to take it back, estimated">
      {netCents === null ? "-" : formatUsd(estimateRevokeCostCents(netCents))}
    </FactRow>
  </dl>
);

export const AmountStep = () => {
  const busy = useCreate((state) => state.busy);
  const wallet = useWallet((state) => state.wallet);
  const error = useCreate((state) => state.error);
  const prepare = useCreate((state) => state.prepare);
  const draft = useCreate((state) => state.draft);
  const editDraft = useCreate((state) => state.editDraft);
  const review = reviewDraft({ ...draft, locked: false });
  const netCents = review.ok ? review.request.netCents : null;
  const form = useRef<HTMLFormElement>(null);
  useEarlyInput(form, draft, editDraft);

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
        <div className="space-y-2">
          <AmountField
            draft={draft}
            presets={presets}
            error={error?.source === "amount" ? error.message : null}
            onChange={editDraft}
          />
          <TestBalance neededCents={quoteDraft(draft)?.sendCents ?? null} />
        </div>
        <LockFields />
        <Costs netCents={netCents} />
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
