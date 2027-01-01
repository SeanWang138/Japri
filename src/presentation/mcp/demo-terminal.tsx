"use client";

import type { DemoEntry, DemoFailure } from "@/application/mcp-demo-store";
import { darkBlock } from "@/presentation/app-shell/styles";
import { useMcpDemo } from "./use-mcp-demo";

export const failureId = "mcp-run-failure";

const failures: Record<DemoFailure, string> = {
  damaged: "This is not a complete Japri link. Paste all of it, including the part after #.",
  locked: "This link is locked. Answer its question to continue.",
  "wrong-answer": "Wrong answer. The link stays locked, so you can try again.",
  "already-claimed": "Already claimed. A link pays out once.",
  revoked: "Taken back. The sender has returned these funds.",
  expired: "Expired. This link can no longer be claimed.",
  "not-funded": "Not funded yet. Run it again in a moment.",
  interrupted: "The call did not go through. Run it again.",
};

const shortLink = (link: string): string => {
  const end = link.indexOf("#") + 9;
  return link.length > end ? `${link.slice(0, end)}…` : link;
};

const describeCall = ({ link, answered }: Extract<DemoEntry, { kind: "call" }>): string =>
  JSON.stringify(
    {
      capabilityUrl: shortLink(link),
      ...(answered ? { challengeAnswer: "•••••" } : {}),
      walletMode: "ephemeral_pocket",
    },
    null,
    2,
  );

const Entry = ({ entry, last }: { entry: DemoEntry; last: boolean }) => {
  switch (entry.kind) {
    case "progress":
      return <p className="text-white/70">{entry.text}</p>;
    case "call":
      return (
        <pre className="my-2 font-mono">
          <span className="text-[#a9c4ff]">japri_claim_bootstrap</span>({describeCall(entry)})
        </pre>
      );
    case "result":
      return <pre className="rise-in my-2 font-mono">{JSON.stringify(entry.result, null, 2)}</pre>;
    case "failure":
      return (
        <p id={last ? failureId : undefined} className="my-2">
          <span className="text-[#ff8a7d]">error</span> {failures[entry.reason]}
        </p>
      );
  }
};

export const DemoTerminal = () => {
  const { phase, entries } = useMcpDemo();
  const started = entries.length > 0;
  const claimed = entries.at(-1)?.kind === "result";
  const status =
    phase === "running"
      ? "Running"
      : claimed
        ? "Claimed"
        : phase === "locked"
          ? "Needs an answer"
          : "Stopped";

  return (
    <div>
      <div className={darkBlock}>
        {started && (
          <div className="mb-4 flex justify-between gap-4 text-white/70">
            <h3>Your agent</h3>
            <p role="status">{status}</p>
          </div>
        )}
        <div
          role="log"
          aria-label="Agent output"
          tabIndex={0}
          className="grid grid-cols-1 gap-1 overflow-x-auto scheme-dark"
        >
          {!started && <p className="text-white/70">Waiting for a link</p>}
          {entries.map((entry, index) => (
            <Entry key={index} entry={entry} last={index === entries.length - 1} />
          ))}
        </div>
      </div>
      {started && (
        <p className="mt-3 text-sm leading-normal text-mist">
          Simulated. The address and hash are not real, and no file is written.
        </p>
      )}
    </div>
  );
};
