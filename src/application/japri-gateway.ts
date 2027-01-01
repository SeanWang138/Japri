import type { HandoffRequest } from "@/domain/handoff";
import type { ClaimPayload, RecoveryFile, Vault } from "@/domain/vault";

export class GatewayError extends Error {}

export const explain = (problem: unknown, fallback: string): string =>
  problem instanceof GatewayError ? problem.message : fallback;

export type ZecWallet = {
  address: string;
};

export type Quote = {
  fundCents: number;
  zecAmount: string;
  revokeCostCents: number;
  expiresAt: number;
};

export type PreparedVault = {
  vault: Vault;
  link: string;
  recovery: RecoveryFile;
};

export type FundingStage = "sent" | "routing" | "ready";

export type Pocket = {
  address: string;
  privateKey: string;
};

export type ClaimFailure =
  | "wrong-answer"
  | "already-claimed"
  | "revoked"
  | "expired"
  | "not-funded";

export type ClaimOutcome =
  | { ok: true; vault: Vault; txHash: string }
  | { ok: false; reason: ClaimFailure };

export type JapriGateway = {
  connectWallet: () => Promise<ZecWallet>;
  disconnectWallet: () => Promise<void>;
  linkEvmAddress?: () => Promise<string>;
  zecBalance?: (address: string) => Promise<number>;
  getTestZec?: (address: string) => Promise<number>;
  quote: (netCents: number) => Promise<Quote>;
  prepareVault: (request: HandoffRequest) => Promise<PreparedVault>;
  fundVault: (
    address: string,
    onStage: (stage: FundingStage) => void,
  ) => Promise<Vault>;
  openLink: (payload: ClaimPayload) => Promise<Vault>;
  createPocket: () => Promise<Pocket>;
  claim: (
    payload: ClaimPayload,
    recipient: string,
    answer: string,
  ) => Promise<ClaimOutcome>;
  scanVaults: () => Promise<Vault[]>;
  importRecovery: (file: RecoveryFile) => Promise<Vault>;
  loadSamples?: () => Promise<Vault[]>;
  revoke: (address: string) => Promise<Vault>;
  shield: (address: string) => Promise<Vault>;
  sweep: (address: string, recipient: string) => Promise<Vault>;
};
