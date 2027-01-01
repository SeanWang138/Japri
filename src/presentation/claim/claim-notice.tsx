import type { ClaimView } from "@/application/claim-store";
import { formatUsd } from "@/domain/handoff";
import { shorten } from "@/domain/vault";
import { Moment } from "@/presentation/app-shell/moment";
import { code, primaryAction, title } from "@/presentation/app-shell/styles";
import { ClaimFacts, type Fact } from "@/presentation/claim/claim-facts";
import { LinkForm } from "@/presentation/claim/link-form";
import { useClaim } from "@/presentation/claim/use-claim";

type NoticeView = Exclude<ClaimView, "ready" | "claiming" | "success">;

const notices: Record<NoticeView, { heading: string; text: string }> = {
  loading: {
    heading: "Opening your link",
    text: "Checking that the money is there.",
  },
  empty: {
    heading: "Open a Japri link",
    text: "Someone sends you a link, and you claim the money here. Tap the link in your chat, or paste it below.",
  },
  damaged: {
    heading: "This link is not complete",
    text: "Part of it is missing or changed. Copy the whole link from your chat and paste it below.",
  },
  failed: {
    heading: "We could not open this link",
    text: "Nothing was claimed. Check your connection and try again.",
  },
  funding: {
    heading: "The money is on its way",
    text: "The full amount has not arrived yet. Keep this link and check again in a few minutes.",
  },
  claimed: {
    heading: "Each link works once",
    text: "If it was not you who claimed it, ask the sender.",
  },
  revoked: {
    heading: "This link is empty now",
    text: "Ask the sender for a new one.",
  },
  expired: {
    heading: "It is too late to claim this",
    text: "Ask the sender for a new link.",
  },
};

const actions: Partial<Record<NoticeView, string>> = {
  failed: "Try again",
  funding: "Check again",
};

export const ClaimNotice = ({ view }: { view: NoticeView }) => {
  const { payload, vault, open } = useClaim();
  const { heading, text } = notices[view];
  const action = actions[view];
  const facts: Fact[] = [];

  if (vault) facts.push({ term: "Amount", value: `${formatUsd(vault.netCents)} USDT` });
  if (view === "expired" && payload) {
    facts.push({ term: "Ended", value: <Moment at={payload.exp} /> });
  }
  if (view === "claimed" && vault?.claim) {
    const { at, recipient } = vault.claim;
    facts.push(
      { term: "Claimed", value: <Moment at={at} /> },
      { term: "Sent to", value: <span className={code}>{shorten(recipient)}</span> },
    );
  }

  return (
    <div className="rise-in space-y-6">
      <div role={vault ? undefined : "status"}>
        <h1 className={title}>{heading}</h1>
        <p className="mt-3 leading-relaxed text-mist">{text}</p>
      </div>
      {view === "loading" && (
        <span
          aria-hidden
          className="conduit-wire conduit-wire-live block h-0.5 w-full text-beam"
        />
      )}
      {facts.length > 0 && <ClaimFacts facts={facts} />}
      {(view === "empty" || view === "damaged") && <LinkForm />}
      {action && (
        <button
          type="button"
          onClick={() => void open(location.hash)}
          className={`${primaryAction} w-full`}
        >
          {action}
        </button>
      )}
    </div>
  );
};
