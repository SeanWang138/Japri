export const MIN_NET_CENTS = 500;
export const MAX_NET_CENTS = 5000;
export const GAS_CENTS = 30;
export const RELAYER_FEE_CENTS = 40;
export const REVOKE_FEE_CENTS = 8;

export type Receiver = "person" | "agent";

export type Stage =
  | "draft"
  | "funding"
  | "ready"
  | "claiming"
  | "claimed"
  | "revoking"
  | "revoked";

export type Draft = {
  amount: string;
  locked: boolean;
  question: string;
  answer: string;
};

export type Challenge = {
  question: string;
  answer: string;
};

export type HandoffRequest = {
  netCents: number;
  challenge: Challenge | null;
};

export type Handoff = HandoffRequest & {
  link: string;
  vault: string;
};

export type DraftResult =
  | { ok: true; request: HandoffRequest }
  | { ok: false; message: string };

export const parseUsd = (input: string): number | null => {
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
};

export const formatUsd = (cents: number): string =>
  `$${(cents / 100).toFixed(2)}`;

export const fundingCents = (netCents: number): number =>
  netCents + RELAYER_FEE_CENTS;

export const revocableCents = (netCents: number): number =>
  fundingCents(netCents) - REVOKE_FEE_CENTS;

const normalize = (answer: string): string => answer.trim().toLowerCase();

export const unlocks = (challenge: Challenge | null, answer: string): boolean =>
  challenge === null || normalize(challenge.answer) === normalize(answer);

export const reviewDraft = (draft: Draft): DraftResult => {
  const netCents = parseUsd(draft.amount);
  if (netCents === null) {
    return { ok: false, message: "Enter an amount like 10 or 12.50." };
  }
  if (netCents < MIN_NET_CENTS || netCents > MAX_NET_CENTS) {
    return {
      ok: false,
      message: `Choose between ${formatUsd(MIN_NET_CENTS)} and ${formatUsd(MAX_NET_CENTS)}.`,
    };
  }
  if (!draft.locked) return { ok: true, request: { netCents, challenge: null } };

  const question = draft.question.trim();
  const answer = draft.answer.trim();
  if (!question || !answer) {
    return { ok: false, message: "Add both a question and its answer." };
  }
  return { ok: true, request: { netCents, challenge: { question, answer } } };
};
