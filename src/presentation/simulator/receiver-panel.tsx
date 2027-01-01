import { useState, type FormEvent } from "react";
import { formatUsd, GAS_CENTS, type Handoff, type Receiver } from "@/domain/handoff";
import { Appear } from "@/presentation/motion/appear";
import { textField } from "@/presentation/simulator/fields";
import { useHandoff } from "@/presentation/simulator/use-handoff";
import { primaryButton } from "@/presentation/ui/button";

const receivers: { value: Receiver; label: string }[] = [
  { value: "person", label: "Person" },
  { value: "agent", label: "AI agent" },
];

const shorten = (value: string) => `${value.slice(0, 8)}…${value.slice(-6)}`;

const ReceiverSwitch = () => {
  const { stage, receiver, selectReceiver } = useHandoff();
  const settled = stage === "claiming" || stage === "claimed";

  return (
    <fieldset disabled={settled} className="flex rounded-lg bg-line p-1">
      <legend className="sr-only">Who claims the link</legend>
      {receivers.map(({ value, label }) => (
        <label
          key={value}
          className="flex min-h-9 items-center rounded-md px-4 text-mist transition-colors has-checked:bg-paper has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-beam"
        >
          <input
            type="radio"
            name="receiver"
            value={value}
            checked={receiver === value}
            onChange={() => selectReceiver(value)}
            className="sr-only"
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
};

const Message = ({ handoff, receiver }: { handoff: Handoff; receiver: Receiver }) =>
  receiver === "person" ? (
    <div className="max-w-sm rounded-2xl rounded-bl-none bg-beam p-4 text-white">
      <p>{formatUsd(handoff.netCents)} for you.</p>
      <p className="mt-2 font-mono text-sm break-all">{handoff.link}</p>
    </div>
  ) : (
    <div className="rounded-lg bg-ink p-4 font-mono text-sm leading-relaxed">
      <p className="text-white">&gt; Claim this and set up your wallet</p>
      <p className="mt-2 break-all text-[#a9c4ff]">{handoff.link}</p>
    </div>
  );

const ClaimForm = ({ handoff, receiver }: { handoff: Handoff; receiver: Receiver }) => {
  const { stage, error, claim } = useHandoff();
  const [answer, setAnswer] = useState("");
  const claiming = stage === "claiming";
  const action = receiver === "person" ? "Claim" : "Run claim tool";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void claim(answer);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {handoff.challenge && (
        <label className="block">
          <span>{handoff.challenge.question}</span>
          <input
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            disabled={claiming}
            autoComplete="off"
            aria-describedby="claim-error"
            className={`${textField} mt-2`}
          />
        </label>
      )}
      <button type="submit" disabled={stage !== "ready"} className={`${primaryButton} w-full`}>
        {claiming ? "Claiming" : action}
      </button>
      <p id="claim-error" role="alert" className="min-h-6 text-alert">
        {error}
      </p>
    </form>
  );
};

const Receipt = ({ handoff, wallet }: { handoff: Handoff; wallet: string }) => (
  <dl className="space-y-3 border-t border-line pt-5">
    {[
      ["USDT received", formatUsd(handoff.netCents)],
      ["BNB for gas", formatUsd(GAS_CENTS)],
      ["New wallet", shorten(wallet)],
    ].map(([term, value]) => (
      <div key={term} className="flex justify-between gap-4">
        <dt className="text-mist">{term}</dt>
        <dd className="font-mono">{value}</dd>
      </div>
    ))}
  </dl>
);

export const ReceiverPanel = () => {
  const { stage, receiver, handoff, wallet } = useHandoff();

  return (
    <div className="p-6 md:p-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-2xl tracking-tight">They claim</h3>
        <ReceiverSwitch />
      </div>
      {!handoff && (
        <p className="leading-relaxed text-mist">
          Your link lands here.
        </p>
      )}
      {handoff && stage === "revoked" && (
        <p className="leading-relaxed text-mist">
          This link is empty now.
        </p>
      )}
      {handoff && stage !== "revoked" && (
        <div className="space-y-6">
          <Appear key={receiver}>
            <Message handoff={handoff} receiver={receiver} />
          </Appear>
          {wallet ? (
            <Appear>
              <Receipt handoff={handoff} wallet={wallet} />
            </Appear>
          ) : (
            <ClaimForm handoff={handoff} receiver={receiver} />
          )}
        </div>
      )}
    </div>
  );
};
