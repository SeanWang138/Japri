export const MIN_NET_CENTS = 500;
export const MAX_NET_CENTS = 5000;
export const GAS_CENTS = 30;
export const RELAYER_FEE_CENTS = 40;
export const REVOKE_FEE_CENTS = 8;
export const ZEC_CENTS = 100_000;

export type Receiver = "person" | "agent";

export type Stage =
  | "draft"
  | "funding"
  | "ready"
  | "claiming"
  | "claimed"
  | "revoking"
  | "revoked";

export type AmountUnit = "ZEC" | "USDT";

export type Draft = {
  amount: string;
  unit: AmountUnit;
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

export const parseZec = (input: string): number | null => {
  const match = /^(\d{0,4})(?:\.(\d{0,8}))?$/.exec(input.trim());
  if (!match || !(match[1] || match[2])) return null;
  return Number(match[1]) * ZEC_CENTS + Number((match[2] ?? "").padEnd(5, "0").slice(0, 5));
};

export const formatZec = (cents: number): string => {
  const fraction = String(cents % ZEC_CENTS).padStart(5, "0").replace(/0+$/, "");
  const whole = Math.floor(cents / ZEC_CENTS);
  return fraction ? `${whole}.${fraction}` : String(whole);
};

export const formatUsd = (cents: number): string =>
  `$${(cents / 100).toFixed(2)}`;

export const fundingCents = (netCents: number): number =>
  netCents + RELAYER_FEE_CENTS;

export const revocableCents = (netCents: number): number =>
  fundingCents(netCents) - REVOKE_FEE_CENTS;

export const draftNetCents = ({ amount, unit }: Pick<Draft, "amount" | "unit">): number | null => {
  if (unit === "USDT") return parseUsd(amount);
  const paid = parseZec(amount);
  return paid === null ? null : paid - RELAYER_FEE_CENTS;
};

export type LiveQuote = { sendCents: number; getCents: number };

export const quoteDraft = (draft: Pick<Draft, "amount" | "unit">): LiveQuote | null => {
  const netCents = draftNetCents(draft);
  if (netCents === null) return null;
  const sendCents = fundingCents(netCents);
  const typedNothing = draft.unit === "ZEC" ? sendCents === 0 : netCents === 0;
  return typedNothing ? null : { sendCents, getCents: Math.max(0, netCents) };
};

export const amountIn = (unit: AmountUnit, netCents: number): string =>
  unit === "ZEC"
    ? formatZec(fundingCents(netCents))
    : (netCents / 100).toFixed(2).replace(/\.00$/, "");

const normalize = (answer: string): string => answer.trim().toLowerCase();

export const unlocks = (challenge: Challenge | null, answer: string): boolean =>
  challenge === null || normalize(challenge.answer) === normalize(answer);

export const describeLimit = (unit: AmountUnit, netCents: number): string =>
  unit === "ZEC" ? `${amountIn(unit, netCents)} ZEC` : formatUsd(netCents);

export const reviewDraft = (draft: Draft): DraftResult => {
  const netCents = draftNetCents(draft);
  const zec = draft.unit === "ZEC";
  if (netCents === null) {
    return { ok: false, message: `Enter an amount like ${zec ? "0.0104" : "10 or 12.50"}.` };
  }
  if (netCents < MIN_NET_CENTS) {
    return { ok: false, message: `The least per link is ${describeLimit(draft.unit, MIN_NET_CENTS)}.` };
  }
  if (netCents > MAX_NET_CENTS) {
    return { ok: false, message: `The most per link is ${describeLimit(draft.unit, MAX_NET_CENTS)}.` };
  }
  if (!draft.locked) return { ok: true, request: { netCents, challenge: null } };

  const question = draft.question.trim();
  const answer = draft.answer.trim();
  if (!question || !answer) {
    return { ok: false, message: "Add both a question and its answer." };
  }
  return { ok: true, request: { netCents, challenge: { question, answer } } };
};
