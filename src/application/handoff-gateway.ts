import type { Handoff, HandoffRequest, Receiver } from "@/domain/handoff";

export type ClaimResult =
  | { ok: true; wallet: string }
  | { ok: false; reason: "wrong-answer" };

export type HandoffGateway = {
  fund: (request: HandoffRequest) => Promise<Handoff>;
  claim: (
    handoff: Handoff,
    receiver: Receiver,
    answer: string,
  ) => Promise<ClaimResult>;
  revoke: (handoff: Handoff) => Promise<void>;
};
