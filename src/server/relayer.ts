import {
  BaseError,
  ContractFunctionRevertedError,
  type Account,
  type Chain,
  type Hex,
  type PublicClient,
  type Transport,
  type WalletClient,
} from "viem";
import { factoryAbi, tokenAbi } from "../protocol/abi.ts";
import {
  CANCEL_FEE,
  CLAIM_FEE,
  FAUCET_LIMIT_CENTS,
  GAS_BNB,
  MAX_DEADLINE_SECONDS,
  type RelayFailure,
  type RelayRequest,
  type RelayResult,
} from "../protocol/relay.ts";
import { toCents, toTokenUnits, vaultAddress, type Deployment } from "../protocol/vault.ts";
import { MAX_NET_CENTS, fundingCents } from "../domain/handoff.ts";

type RelayerOptions = {
  deployment: Deployment;
  reader: PublicClient;
  wallet: WalletClient<Transport, Chain, Account>;
};

const reverts: Record<string, RelayFailure> = {
  Expired: "expired",
  InvalidSignature: "bad-signature",
  InvalidRecipient: "bad-request",
  BelowMinimum: "not-funded",
  FeeExceedsBalance: "not-funded",
};

const explain = (problem: unknown): RelayFailure => {
  const revert =
    problem instanceof BaseError &&
    problem.walk((cause) => cause instanceof ContractFunctionRevertedError);
  return revert instanceof ContractFunctionRevertedError
    ? (reverts[revert.data?.errorName ?? ""] ?? "bad-request")
    : "unavailable";
};

export const createRelayer = ({ deployment, reader, wallet }: RelayerOptions) => {
  const { factory, token } = deployment;
  const pending = new Set<string>();

  const balanceOf = (owner: Hex) =>
    reader.readContract({ address: token, abi: tokenAbi, functionName: "balanceOf", args: [owner] });

  const mint = async (recipient: Hex, cents: number): Promise<Hex> => {
    const txHash = await wallet.writeContract({
      address: token,
      abi: tokenAbi,
      functionName: "mint",
      args: [recipient, toTokenUnits(cents)],
    });
    const { status } = await reader.waitForTransactionReceipt({ hash: txHash, timeout: 45_000 });
    if (status !== "success") throw new Error("Minting failed");
    return txHash;
  };

  const simulate = (request: RelayRequest) => {
    const shared = {
      address: factory,
      abi: factoryAbi,
      account: wallet.account,
      chain: wallet.chain,
    } as const;
    const { cancelSigner, recipient } = request;
    const deadline = BigInt(request.deadline);

    if (request.kind === "cancel") {
      return reader.simulateContract({
        ...shared,
        functionName: "deployAndCancel",
        args: [
          {
            cancelSigner,
            token,
            isFallback: request.isFallback,
            recipient,
            exactUsdtFee: CANCEL_FEE,
            deadline,
          },
          request.cancelSig,
        ],
      });
    }
    return reader.simulateContract({
      ...shared,
      functionName: "deployAndClaim",
      value: GAS_BNB,
      args: [
        {
          cancelSigner,
          token,
          claimSigner: request.claimSigner,
          minClaimAmount: BigInt(request.minClaimAmount),
          expiresAt: BigInt(request.expiresAt),
          recipient,
          exactUsdtFee: CLAIM_FEE,
          exactBnbAmount: GAS_BNB,
          deadline,
        },
        request.delegationSig,
        request.claimSig,
      ],
    });
  };

  const send = async (request: RelayRequest, vault: Hex): Promise<RelayResult> => {
    const fee = request.kind === "claim" ? CLAIM_FEE : CANCEL_FEE;
    if ((await balanceOf(vault)) <= fee) return { ok: false, reason: "not-funded" };

    const { request: transaction } = await simulate(request);
    const txHash = await wallet.writeContract(transaction as Parameters<typeof wallet.writeContract>[0]);
    const { status } = await reader.waitForTransactionReceipt({ hash: txHash, timeout: 45_000 });
    return status === "success" ? { ok: true, txHash } : { ok: false, reason: "unavailable" };
  };

  return {
    relay: async (request: RelayRequest): Promise<RelayResult> => {
      const now = Math.floor(Date.now() / 1000);
      if (request.deadline <= now) return { ok: false, reason: "expired" };
      if (request.deadline > now + MAX_DEADLINE_SECONDS) return { ok: false, reason: "bad-request" };

      const isFallback = request.kind === "cancel" && request.isFallback;
      const vault = vaultAddress(deployment, request.cancelSigner, isFallback);
      if (pending.has(vault)) return { ok: false, reason: "busy" };

      pending.add(vault);
      try {
        return await send(request, vault);
      } catch (problem) {
        return { ok: false, reason: explain(problem) };
      } finally {
        pending.delete(vault);
      }
    },

    fundTestVault: (vault: Hex, netCents: number): Promise<Hex> => {
      if (netCents > MAX_NET_CENTS) throw new Error("Amount is over the limit");
      return mint(vault, fundingCents(netCents));
    },

    mintTest: async (recipient: Hex, cents: number) => {
      if (cents > FAUCET_LIMIT_CENTS) throw new Error("Amount is over the limit");
      const txHash = await mint(recipient, cents);
      return { txHash, balanceCents: toCents(await balanceOf(recipient)) };
    },
  };
};
