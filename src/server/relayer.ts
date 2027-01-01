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
  TEST_ZEC_CENTS,
  GAS_BNB,
  MAX_DEADLINE_SECONDS,
  type CancelRequest,
  type RelayFailure,
  type RelayRequest,
  type RelayResult,
  type ReturnRequest,
} from "../protocol/relay.ts";
import { testZecAbi, toZats, zatsToCents } from "../protocol/test-zec.ts";
import { vaultAddress, type Deployment } from "../protocol/vault.ts";

type RelayerOptions = {
  deployment: Deployment;
  reader: PublicClient;
  wallet: WalletClient<Transport, Chain, Account>;
  gasPrice?: bigint;
};

type SendableRequest = Parameters<
  WalletClient<Transport, Chain, Account>["writeContract"]
>[0];

const reverts: Record<string, RelayFailure> = {
  Expired: "expired",
  InvalidSignature: "bad-signature",
  InvalidRecipient: "bad-request",
  BelowMinimum: "not-funded",
  FeeExceedsBalance: "not-funded",
  ERC20InsufficientBalance: "not-enough-zec",
};

const SEND_TRIES = 5;
const SEND_WAIT_MS = 400;
const CONFIRM_MS = 40_000;
const DISPLACED_CHECKS = 5;
const DISPLACED_TRIES = 6;
const REFUSED = /txpool is full|nonce too low|underpriced|too many requests|rate limit/i;

type Sent = { txHash: Hex; nonce: number };

const pause = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

const neverSent = (problem: unknown): boolean =>
  problem instanceof Error &&
  REFUSED.test(`${problem.message} ${"details" in problem ? problem.details : ""}`);

const explain = (problem: unknown): RelayFailure => {
  const revert =
    problem instanceof BaseError &&
    problem.walk((cause) => cause instanceof ContractFunctionRevertedError);
  return revert instanceof ContractFunctionRevertedError
    ? (reverts[revert.data?.errorName ?? ""] ?? "bad-request")
    : "unavailable";
};

export const createRelayer = ({ deployment, reader, wallet, gasPrice }: RelayerOptions) => {
  const { factory, token, zec } = deployment;
  const pending = new Set<string>();

  const balanceOf = (owner: Hex) =>
    reader.readContract({ address: token, abi: tokenAbi, functionName: "balanceOf", args: [owner] });

  const zecOf = (owner: Hex) =>
    reader.readContract({ address: zec, abi: testZecAbi, functionName: "balanceOf", args: [owner] });

  let nextNonce = 0;
  let queue: Promise<unknown> = Promise.resolve();

  const submit = (request: SendableRequest): Promise<Sent> => {
    const sent = queue.then(async () => {
      for (let attempt = 1; ; attempt++) {
        const counted = await reader.getTransactionCount({
          address: wallet.account.address,
          blockTag: "pending",
        });
        const nonce = Math.max(counted, nextNonce);
        try {
          const txHash = await wallet.writeContract({ ...request, nonce, gasPrice } as SendableRequest);
          nextNonce = nonce + 1;
          return { txHash, nonce };
        } catch (problem) {
          if (attempt === SEND_TRIES || !neverSent(problem)) throw problem;
          await pause(SEND_WAIT_MS * attempt * (1 + Math.random()));
        }
      }
    });
    queue = sent.catch(() => undefined);
    return sent;
  };

  const outcomeOf = async ({ txHash, nonce }: Sent): Promise<"success" | "reverted" | "displaced"> => {
    const giveUpAt = Date.now() + CONFIRM_MS;
    let passed = 0;
    while (Date.now() < giveUpAt) {
      const [receipt, mined] = await Promise.all([
        reader.getTransactionReceipt({ hash: txHash }).catch(() => null),
        reader.getTransactionCount({ address: wallet.account.address }).catch(() => 0),
      ]);
      if (receipt) return receipt.status;
      if (mined > nonce && ++passed >= DISPLACED_CHECKS) return "displaced";
      await pause(reader.pollingInterval);
    }
    nextNonce = 0;
    throw new Error("The transaction was not confirmed in time");
  };

  const execute = async (prepare: () => Promise<SendableRequest>): Promise<Hex | null> => {
    for (let attempt = 1; attempt <= DISPLACED_TRIES; attempt++) {
      const sent = await submit(await prepare());
      const outcome = await outcomeOf(sent);
      if (outcome !== "displaced") return outcome === "success" ? sent.txHash : null;
    }
    throw new Error("Other transactions kept taking this one's place");
  };

  const cancelOf = (request: CancelRequest | ReturnRequest) => ({
    cancelSigner: request.cancelSigner,
    token,
    isFallback: request.isFallback,
    recipient: request.recipient,
    exactUsdtFee: CANCEL_FEE,
    deadline: BigInt(request.deadline),
  });

  const sender = { account: wallet.account, chain: wallet.chain } as const;
  const onFactory = { ...sender, address: factory, abi: factoryAbi } as const;
  const onZec = { ...sender, address: zec, abi: testZecAbi } as const;

  const simulate = async (request: RelayRequest): Promise<SendableRequest> => {
    switch (request.kind) {
      case "pay":
        return (
          await reader.simulateContract({
            ...onZec,
            functionName: "pay",
            args: [
              request.owner,
              request.vault,
              toZats(request.cents),
              BigInt(request.deadline),
              request.signature,
            ],
          })
        ).request as SendableRequest;
      case "return":
        return (
          await reader.simulateContract({
            ...onZec,
            functionName: "returnToZec",
            args: [cancelOf(request), request.cancelSig, request.payout, request.payoutSig],
          })
        ).request as SendableRequest;
      case "cancel":
        return (
          await reader.simulateContract({
            ...onFactory,
            functionName: "deployAndCancel",
            args: [cancelOf(request), request.cancelSig],
          })
        ).request as SendableRequest;
      case "claim":
        return (
          await reader.simulateContract({
            ...onFactory,
            functionName: "deployAndClaim",
            value: GAS_BNB,
            args: [
              {
                cancelSigner: request.cancelSigner,
                token,
                claimSigner: request.claimSigner,
                minClaimAmount: BigInt(request.minClaimAmount),
                expiresAt: BigInt(request.expiresAt),
                recipient: request.recipient,
                exactUsdtFee: CLAIM_FEE,
                exactBnbAmount: GAS_BNB,
                deadline: BigInt(request.deadline),
              },
              request.delegationSig,
              request.claimSig,
            ],
          })
        ).request as SendableRequest;
    }
  };

  const shortfall = async (request: RelayRequest, vault: Hex): Promise<RelayFailure | null> => {
    if (request.kind === "pay") {
      return (await zecOf(request.owner)) < toZats(request.cents) ? "not-enough-zec" : null;
    }
    const fee = request.kind === "claim" ? CLAIM_FEE : CANCEL_FEE;
    return (await balanceOf(vault)) <= fee ? "not-funded" : null;
  };

  const send = async (request: RelayRequest, vault: Hex): Promise<RelayResult> => {
    const missing = await shortfall(request, vault);
    if (missing) return { ok: false, reason: missing };
    const txHash = await execute(() => simulate(request));
    return txHash ? { ok: true, txHash } : { ok: false, reason: "unavailable" };
  };

  const vaultFor = (request: RelayRequest): Hex =>
    request.kind === "pay"
      ? request.vault
      : vaultAddress(
          deployment,
          request.cancelSigner,
          request.kind !== "claim" && request.isFallback,
        );

  return {
    relay: async (request: RelayRequest): Promise<RelayResult> => {
      const now = Math.floor(Date.now() / 1000);
      if (request.deadline <= now) return { ok: false, reason: "expired" };
      if (request.deadline > now + MAX_DEADLINE_SECONDS) return { ok: false, reason: "bad-request" };

      const vault = vaultFor(request);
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

    giveTestZec: async (recipient: Hex) => {
      const before = zatsToCents(await zecOf(recipient));
      const txHash = await execute(
        async () =>
          ({
            address: zec,
            abi: testZecAbi,
            functionName: "mint",
            args: [recipient, toZats(TEST_ZEC_CENTS)],
          }) as SendableRequest,
      );
      if (!txHash) throw new Error("Minting failed");
      return { txHash, balanceCents: before + TEST_ZEC_CENTS };
    },
  };
};
