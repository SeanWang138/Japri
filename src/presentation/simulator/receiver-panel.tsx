import { useState, type FormEvent } from "react";
import { formatUsd, GAS_CENTS, type Handoff, type Receiver } from "@/domain/handoff";
import { Appear } from "@/presentation/motion/appear";
import { textField } from "@/presentation/simulator/fields";
import { useHandoff } from "@/presentation/simulator/use-handoff";
import { primaryButton } from "@/presentation/ui/button";
import { LinkMessage } from "@/presentation/ui/link-message";
import { Segmented } from "@/presentation/ui/segmented";

const receivers: { value: Receiver; label: string }[] = [
  { value: "person", label: "Person" },
  { value: "agent", label: "AI agent" },
];

const shorten = (value: string) => `${value.slice(0, 8)}…${value.slice(-6)}`;

const ReceiverSwitch = () => {
  const { stage, receiver, selectReceiver } = useHandoff();

  return (
    <Segmented
      name="receiver"
      legend="Who claims the link"
      options={receivers}
      value={receiver}
      onChange={selectReceiver}
      disabled={stage === "claiming" || stage === "claimed"}
    />
  );
};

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
            <LinkMessage receiver={receiver} netCents={handoff.netCents} link={handoff.link} />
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
