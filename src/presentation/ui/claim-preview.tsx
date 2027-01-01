import type { ReactNode } from "react";
import { formatUsd, GAS_CENTS, reviewDraft, type Draft, type Receiver } from "@/domain/handoff";
import { DEFAULT_EXPIRY_HOURS } from "@/domain/vault";
import { Coin } from "@/presentation/ui/coin";

type ClaimPreviewProps = {
  receiver: Receiver;
  draft: Draft;
  arriving?: boolean;
};

const copy = {
  person: { heading: "What they will see", wallet: "Their own, or a new one" },
  agent: { heading: "What your agent will get", wallet: "Made on its machine" },
};

const Slot = ({ arriving }: { arriving: boolean }) =>
  arriving ? (
    <span className="conduit-wire conduit-wire-live my-[9px] block h-0.5" />
  ) : (
    <span className="block">Your link lands here</span>
  );

const Message = ({
  receiver,
  amount,
  children,
}: {
  receiver: Receiver;
  amount: string | null;
  children: ReactNode;
}) =>
  receiver === "person" ? (
    <div className="max-w-sm rounded-2xl rounded-bl-none border border-dashed border-beam bg-beam-tint p-4">
      <p>{amount ?? "Money"} for you.</p>
      <div className="mt-2 font-mono text-sm text-beam-strong">{children}</div>
    </div>
  ) : (
    <div className="rounded-lg bg-ink p-4 font-mono text-sm leading-relaxed">
      <p className="text-white">&gt; Claim this and set up your wallet</p>
      <div className="mt-2 text-[#a9c4ff]">{children}</div>
    </div>
  );

export const ClaimPreview = ({ receiver, draft, arriving = false }: ClaimPreviewProps) => {
  const review = reviewDraft({ ...draft, locked: false });
  const amount = review.ok ? formatUsd(review.request.netCents) : null;
  const { heading, wallet } = copy[receiver];
  const facts: [string, ReactNode][] = [
    ["They get", amount ? <>{amount} <Coin symbol="USDT" /></> : "-"],
    ["For gas", `${formatUsd(GAS_CENTS)} in BNB`],
    ["Wallet", wallet],
    ...(draft.locked
      ? [["They must answer", draft.question.trim() || "Your question"] as [string, ReactNode]]
      : []),
    ["Open for", `${DEFAULT_EXPIRY_HOURS} hours`],
  ];

  return (
    <div className="flex flex-col justify-between gap-8 rounded-2xl bg-paper p-5 md:min-h-[23rem] md:p-6">
      <div>
        <p className="mb-4 text-sm text-mist">{heading}</p>
        <div key={receiver} className="rise-in">
          <Message receiver={receiver} amount={amount}>
            <Slot arriving={arriving} />
          </Message>
        </div>
      </div>
      <dl className="space-y-2.5 border-t border-line pt-5">
        {facts.map(([term, value]) => (
          <div key={term} className="flex items-baseline justify-between gap-4">
            <dt className="shrink-0 text-mist">{term}</dt>
            <dd className="min-w-0 text-right wrap-anywhere tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};
