import type { FormEvent } from "react";
import {
  formatUsd,
  fundingCents,
  GAS_CENTS,
  parseUsd,
  revocableCents,
  type Handoff,
} from "@/domain/handoff";
import { Appear } from "@/presentation/motion/appear";
import { textField } from "@/presentation/simulator/fields";
import { useHandoff } from "@/presentation/simulator/use-handoff";
import { primaryButton, quietButton } from "@/presentation/ui/button";
import { Coin } from "@/presentation/ui/coin";

const presets = ["5", "10", "25"];

const DraftForm = () => {
  const { stage, draft, error, editDraft, fund } = useHandoff();
  const funding = stage === "funding";
  const netCents = parseUsd(draft.amount);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void fund();
  };

  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={funding} className="space-y-6">
        <div>
          <label htmlFor="amount" className="text-sm text-mist">
            They get, in <Coin symbol="USDT" />
          </label>
          <div className="mt-2 flex items-center gap-2">
            <input
              id="amount"
              inputMode="decimal"
              autoComplete="off"
              value={draft.amount}
              onChange={(event) => editDraft({ amount: event.target.value })}
              aria-describedby="draft-error"
              className={`${textField} h-14! min-w-0 flex-1 text-2xl!`}
            />
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={draft.amount === preset}
                onClick={() => editDraft({ amount: preset })}
                className="h-14 min-w-12 pixel-fill rounded-lg border border-line bg-paper transition-colors [--fill:var(--color-ink)] not-disabled:hover:text-white aria-pressed:border-ink"
              >
                ${preset}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              checked={draft.locked}
              onChange={(event) => editDraft({ locked: event.target.checked })}
              className="size-5 accent-beam"
            />
            Lock with a question
          </label>
          {draft.locked && (
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <input
                aria-label="Question"
                placeholder="Where did we meet?"
                value={draft.question}
                onChange={(event) => editDraft({ question: event.target.value })}
                className={textField}
              />
              <input
                aria-label="Answer"
                placeholder="Answer"
                autoComplete="off"
                value={draft.answer}
                onChange={(event) => editDraft({ answer: event.target.value })}
                className={textField}
              />
            </div>
          )}
        </div>

        <dl className="space-y-2 border-t border-line pt-5">
          <div className="flex justify-between gap-4">
            <dt className="text-mist">Gas included</dt>
            <dd className="tabular-nums">{formatUsd(GAS_CENTS)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-mist">You pay, in <Coin symbol="ZEC" /></dt>
            <dd className="tabular-nums">
              {netCents === null ? "$0.00" : formatUsd(fundingCents(netCents))}
            </dd>
          </div>
        </dl>

        <button type="submit" className={`${primaryButton} w-full`}>
          {funding ? "Funding" : "Create link"}
        </button>
      </fieldset>
      <p id="draft-error" role="alert" className="mt-3 min-h-6 text-alert">
        {error}
      </p>
      {funding && (
        <p className="text-mist">Takes about 5 to 8 minutes on mainnet.</p>
      )}
    </form>
  );
};

const LinkControls = ({ handoff }: { handoff: Handoff }) => {
  const stage = useHandoff((state) => state.stage);
  const revoke = useHandoff((state) => state.revoke);
  const reset = useHandoff((state) => state.reset);
  const returned = formatUsd(revocableCents(handoff.netCents));
  const finished = stage === "claimed" || stage === "revoked";

  const summary = {
    claimed: "Claimed. Nothing left to take back.",
    revoked: `${returned} returned as ZEC, minus swap fees.`,
  };

  return (
    <Appear className="space-y-6">
      <div>
        <p className="text-sm text-mist">Your link</p>
        <p
          className={`mt-2 rounded-lg bg-paper p-4 font-mono text-[15px] break-all ${
            stage === "revoked" ? "text-mist line-through" : ""
          }`}
        >
          {handoff.link}
        </p>
      </div>
      <p className="leading-relaxed text-mist">
        {stage === "claimed" || stage === "revoked"
          ? summary[stage]
          : `Changed your mind? ${returned} swaps back to ZEC.`}
      </p>
      {finished ? (
        <button type="button" onClick={reset} className={`${primaryButton} w-full`}>
          Start over
        </button>
      ) : (
        <button
          type="button"
          onClick={revoke}
          disabled={stage !== "ready"}
          className={`${quietButton} w-full`}
        >
          {stage === "revoking" ? "Taking it back" : "Take it back"}
        </button>
      )}
    </Appear>
  );
};

export const SenderPanel = () => {
  const handoff = useHandoff((state) => state.handoff);

  return (
    <div className="p-6 md:p-10">
      <h3 className="mb-6 text-2xl tracking-tight">You send</h3>
      {handoff ? <LinkControls handoff={handoff} /> : <DraftForm />}
    </div>
  );
};
