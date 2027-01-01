import {
  MAX_NET_CENTS,
  MIN_NET_CENTS,
  REVOKE_FEE_CENTS,
  fundingCents,
} from "./handoff.ts";

export const SWAP_MIN_CENTS = 142;
export const DEFAULT_EXPIRY_HOURS = 72;

export type VaultStatus =
  | "prepared"
  | "funding"
  | "active"
  | "claimed"
  | "returned"
  | "swept";

export type ZecReceiver = "shielded" | "transparent" | "test-zec" | "test-usdt";

export type Vault = {
  index: number;
  address: string;
  cancelSigner: string;
  netCents: number;
  balanceCents: number;
  question: string | null;
  status: VaultStatus;
  createdAt: number | null;
  expiresAt: number | null;
  activeAt: number | null;
  claim: { recipient: string; txHash: string | null; at: number } | null;
  revoke: { zecTxId: string | null; receiver: ZecReceiver; at: number } | null;
  sweep: { recipient: string; txHash: string | null; at: number } | null;
};

export type ClaimPayload = {
  v: 1;
  cs: string;
  s: string;
  lock: 0 | 1;
  q?: string;
  min: number;
  exp: number;
  dsig: string;
};

export type RecoveryFile = {
  kind: "japri-recovery";
  version: 1;
  index: number;
  vault: string;
  cancelSigner: string;
  cancelKey: string;
  netCents: number;
  createdAt: number;
  expiresAt: number;
};

export type RevokePlan =
  | { kind: "swap"; swapCents: number }
  | { kind: "sweep"; sweepCents: number }
  | { kind: "empty" };

const MAX_TIMESTAMP = 8_640_000_000_000_000;
const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const REVOKE_COSTS = [
  { netCents: 500, costCents: 45 },
  { netCents: 1000, costCents: 56 },
  { netCents: 5000, costCents: 145 },
];

export const isAddress = (value: string): boolean => ADDRESS.test(value.trim());

export const shorten = (value: string, head = 6, tail = 4): string =>
  value.length <= head + tail + 1
    ? value
    : `${value.slice(0, head)}…${value.slice(-tail)}`;

export const normalizeAnswer = (answer: string): string =>
  answer.trim().toLowerCase();

export const planRevoke = (balanceCents: number): RevokePlan => {
  const afterFee = balanceCents - REVOKE_FEE_CENTS;
  if (afterFee <= 0) return { kind: "empty" };
  return afterFee < SWAP_MIN_CENTS
    ? { kind: "sweep", sweepCents: afterFee }
    : { kind: "swap", swapCents: afterFee };
};

export const estimateRevokeCostCents = (netCents: number): number => {
  const upper = REVOKE_COSTS.findIndex((point) => netCents <= point.netCents);
  if (upper === 0) return REVOKE_COSTS[0].costCents;
  if (upper === -1) return REVOKE_COSTS[REVOKE_COSTS.length - 1].costCents;
  const from = REVOKE_COSTS[upper - 1];
  const to = REVOKE_COSTS[upper];
  const progress = (netCents - from.netCents) / (to.netCents - from.netCents);
  return Math.round(from.costCents + progress * (to.costCents - from.costCents));
};

const toBase64Url = (text: string): string =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");

const fromBase64Url = (encoded: string): string => {
  const binary = atob(encoded.replaceAll("-", "+").replaceAll("_", "/"));
  return new TextDecoder("utf-8", { fatal: true }).decode(
    Uint8Array.from(binary, (char) => char.charCodeAt(0)),
  );
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isAmount = (value: unknown): value is number =>
  Number.isInteger(value) &&
  (value as number) >= MIN_NET_CENTS &&
  (value as number) <= MAX_NET_CENTS;

const isTimestamp = (value: unknown): value is number =>
  Number.isInteger(value) &&
  (value as number) >= 0 &&
  (value as number) <= MAX_TIMESTAMP;

const isText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= max;

export const encodePayload = (payload: ClaimPayload): string =>
  toBase64Url(JSON.stringify(payload));

export const decodePayload = (fragment: string): ClaimPayload | null => {
  try {
    const data: unknown = JSON.parse(fromBase64Url(fragment.replace(/^#/, "")));
    if (!isRecord(data) || data.v !== 1) return null;
    const { cs, s, lock, q, min, exp, dsig } = data;
    if (!isText(cs, 42) || !isAddress(cs)) return null;
    if (!isText(s, 128) || !isText(dsig, 256)) return null;
    if (lock !== 0 && lock !== 1) return null;
    if (lock === 1 && !isText(q, 200)) return null;
    if (!isAmount(min) || !isTimestamp(exp)) return null;
    return {
      v: 1,
      cs,
      s,
      lock,
      ...(lock === 1 ? { q: q as string } : {}),
      min,
      exp,
      dsig,
    };
  } catch {
    return null;
  }
};

export const payloadFromLink = (link: string): ClaimPayload | null => {
  const separator = link.indexOf("#");
  return separator === -1 ? null : decodePayload(link.slice(separator + 1));
};

export const parseRecoveryFile = (text: string): RecoveryFile | null => {
  try {
    const data: unknown = JSON.parse(text);
    if (!isRecord(data) || data.kind !== "japri-recovery" || data.version !== 1) {
      return null;
    }
    const { index, vault, cancelSigner, cancelKey, netCents, createdAt, expiresAt } = data;
    if (!Number.isInteger(index) || (index as number) < 0) return null;
    if (!isText(vault, 42) || !isAddress(vault)) return null;
    if (!isText(cancelSigner, 42) || !isAddress(cancelSigner)) return null;
    if (!isText(cancelKey, 128) || !isAmount(netCents)) return null;
    if (!isTimestamp(createdAt) || !isTimestamp(expiresAt)) return null;
    return {
      kind: "japri-recovery",
      version: 1,
      index: index as number,
      vault,
      cancelSigner,
      cancelKey,
      netCents,
      createdAt,
      expiresAt,
    };
  } catch {
    return null;
  }
};

export const nextIndex = (vaults: Pick<Vault, "index">[]): number =>
  vaults.reduce((highest, { index }) => Math.max(highest, index), -1) + 1;

export const initialBalanceCents = (netCents: number): number =>
  fundingCents(netCents);
