import { isAddress, isHex, type Address, type Hex } from "viem";
import { RELAYER_FEE_CENTS, REVOKE_FEE_CENTS } from "../domain/handoff.ts";
import { toTokenUnits } from "./vault.ts";

export const CLAIM_FEE = toTokenUnits(RELAYER_FEE_CENTS);
export const CANCEL_FEE = toTokenUnits(REVOKE_FEE_CENTS);
export const GAS_BNB = BigInt("500000000000000");
export const MAX_DEADLINE_SECONDS = 300;
export const FAUCET_LIMIT_CENTS = 10_000;

export type ClaimRequest = {
  kind: "claim";
  cancelSigner: Address;
  claimSigner: Address;
  minClaimAmount: string;
  expiresAt: number;
  recipient: Address;
  deadline: number;
  delegationSig: Hex;
  claimSig: Hex;
};

export type CancelRequest = {
  kind: "cancel";
  cancelSigner: Address;
  isFallback: boolean;
  recipient: Address;
  deadline: number;
  cancelSig: Hex;
};

export type RelayRequest = ClaimRequest | CancelRequest;

export type RelayFailure =
  | "bad-request"
  | "expired"
  | "not-funded"
  | "bad-signature"
  | "busy"
  | "unavailable";

export type RelayResult =
  | { ok: true; txHash: Hex }
  | { ok: false; reason: RelayFailure };

const SIGNATURE_LENGTH = 132;
const AMOUNT = /^\d{1,30}$/;

const address = (value: unknown): value is Address =>
  typeof value === "string" && isAddress(value, { strict: false });

const signature = (value: unknown): value is Hex =>
  typeof value === "string" && value.length === SIGNATURE_LENGTH && isHex(value);

const seconds = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) > 0;

export const parseRelayRequest = (input: unknown): RelayRequest | null => {
  if (typeof input !== "object" || input === null) return null;
  const data = input as Record<string, unknown>;
  const { cancelSigner, recipient, deadline } = data;
  if (!address(cancelSigner) || !address(recipient) || !seconds(deadline)) return null;

  if (data.kind === "cancel") {
    const { isFallback, cancelSig } = data;
    if (typeof isFallback !== "boolean" || !signature(cancelSig)) return null;
    return { kind: "cancel", cancelSigner, isFallback, recipient, deadline, cancelSig };
  }
  if (data.kind !== "claim") return null;

  const { claimSigner, minClaimAmount, expiresAt, delegationSig, claimSig } = data;
  if (!address(claimSigner) || !seconds(expiresAt)) return null;
  if (typeof minClaimAmount !== "string" || !AMOUNT.test(minClaimAmount)) return null;
  if (!signature(delegationSig) || !signature(claimSig)) return null;
  return {
    kind: "claim",
    cancelSigner,
    claimSigner,
    minClaimAmount,
    expiresAt,
    recipient,
    deadline,
    delegationSig,
    claimSig,
  };
};
