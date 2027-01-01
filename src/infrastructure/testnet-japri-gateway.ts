import { createPublicClient, getAddress, http, isAddress, toHex, type Address, type Hex } from "viem";
import { generatePrivateKey } from "viem/accounts";
import { bscTestnet } from "viem/chains";
import { verifyTypedData } from "viem/utils";
import {
  GatewayError,
  type ClaimFailure,
  type JapriGateway,
} from "@/application/japri-gateway";
import { REVOKE_FEE_CENTS, RELAYER_FEE_CENTS, formatZec, fundingCents } from "@/domain/handoff";
import {
  DEFAULT_EXPIRY_HOURS,
  encodePayload,
  estimateRevokeCostCents,
  type ClaimPayload,
  type Vault,
} from "@/domain/vault";
import {
  connectNoirWallet,
  disconnectNoirWallet,
  requestEvmAddress,
  signWithEvm,
} from "@/infrastructure/noir-wallet";
import { factoryAbi, tokenAbi } from "@/protocol/abi";
import { cancelKey, claimKey } from "@/protocol/keys";
import { payMessage, signReturn, testZecAbi, toZats, zatsToCents } from "@/protocol/test-zec";
import { MAX_DEADLINE_SECONDS, type RelayFailure, type RelayRequest, type RelayResult } from "@/protocol/relay";
import { signCancel, signClaim, signDelegation, signerOf } from "@/protocol/sign";
import {
  delegationData,
  toCents,
  toSeconds,
  toTokenUnits,
  vaultAddress,
  type Deployment,
} from "@/protocol/vault";

const HOUR = 3_600_000;
const QUOTE_TTL = 60_000;
const SCAN_BATCH = 10;
const RECEIVED = -1;
const NOTES_KEY = "japri.testnet.vaults.v1";
const CLAIM_PATH = "/claim";
const CLAIMED = 1;
const SETTLE_TRIES = 20;

type Note = {
  index: number;
  netCents: number;
  question: string | null;
  createdAt: number;
  expiresAt: number;
  funding?: boolean;
  cancelTx?: string;
};

type Source = { index: number; cancelSigner: Address; note?: Note; netCents?: number };

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

const readDeployment = (): Deployment => {
  const factory = process.env.NEXT_PUBLIC_VAULT_FACTORY_ADDRESS ?? "";
  const token = process.env.NEXT_PUBLIC_USDT_ADDRESS ?? "";
  const zec = process.env.NEXT_PUBLIC_TEST_ZEC_ADDRESS ?? "";
  if (!isAddress(factory) || !isAddress(token) || !isAddress(zec)) {
    throw new GatewayError("Testnet is not set up on this site yet. Try the demo instead.");
  }
  return { chainId: bscTestnet.id, factory, token, zec };
};

const readNotes = (): Record<string, Note> => {
  try {
    return JSON.parse(localStorage.getItem(NOTES_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
};

const writeNote = (address: string, note: Note) =>
  localStorage.setItem(NOTES_KEY, JSON.stringify({ ...readNotes(), [address]: note }));

const checkRecipient = (recipient: string): Address => {
  if (isAddress(recipient)) return recipient;
  throw new GatewayError("That address has a typo in it. Copy it again from your wallet.");
};

const post = async <Result>(path: string, body: unknown): Promise<Result> => {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await response.json()) as Result;
};

type MintResult = { ok: true; balanceCents: number } | { ok: false; reason: RelayFailure };

const relayMessages: Partial<Record<RelayFailure, string>> = {
  "not-enough-zec": "You do not have enough test ZEC for this link. Get some first, it is free.",
  expired: "That took too long to sign, so nothing was paid. Try again.",
  busy: "Too many requests right now. Wait a minute and try again.",
  unavailable: "The testnet relayer did not answer. Nothing was lost. Try again in a moment.",
};

export const createTestnetJapriGateway = (): JapriGateway => {
  const deployment = readDeployment();
  const reader = createPublicClient({
    chain: bscTestnet,
    transport: http(process.env.NEXT_PUBLIC_BSC_RPC_URL, { batch: true }),
  });
  const importedKeys = new Map<string, { key: Hex; index: number }>();
  let seed: Hex | null = null;

  const requireSeed = (): Hex => {
    if (!seed) throw new GatewayError("Connect NoirWallet first.");
    return seed;
  };

  const readChain = async (address: Address) => {
    const [balance, nonce, settlement] = await Promise.all([
      reader.readContract({ address: deployment.token, abi: tokenAbi, functionName: "balanceOf", args: [address] }),
      reader.readContract({ address: deployment.factory, abi: factoryAbi, functionName: "nonces", args: [address] }),
      reader.readContract({ address: deployment.factory, abi: factoryAbi, functionName: "settlements", args: [address] }),
    ]);
    const [recipient, settledAt, outcome, amount] = settlement;
    return { balance, nonce, recipient, settledAt: Number(settledAt) * 1000, outcome, amount };
  };

  type Chain = Awaited<ReturnType<typeof readChain>>;

  const toVault = ({ index, cancelSigner, note, netCents }: Source, chain: Chain): Vault => {
    const balanceCents = toCents(chain.balance);
    const claimed = chain.outcome === CLAIMED;
    const settled = chain.outcome !== 0 && balanceCents === 0;
    const takenBack = settled && !claimed;
    const asZec = chain.recipient.toLowerCase() === deployment.zec.toLowerCase();
    const toSelf = asZec || chain.recipient.toLowerCase() === cancelSigner.toLowerCase();
    const paidCents = toCents(chain.amount);
    const guess = settled
      ? claimed
        ? paidCents
        : paidCents + REVOKE_FEE_CENTS - RELAYER_FEE_CENTS
      : balanceCents - RELAYER_FEE_CENTS;
    const status = settled
      ? claimed
        ? "claimed"
        : toSelf
          ? "returned"
          : "swept"
      : balanceCents > 0
        ? "active"
        : note?.funding
          ? "funding"
          : "prepared";

    return {
      index,
      address: vaultAddress(deployment, cancelSigner),
      cancelSigner,
      netCents: note?.netCents ?? netCents ?? Math.max(0, guess),
      balanceCents,
      question: note?.question ?? null,
      status,
      createdAt: note?.createdAt ?? null,
      expiresAt: note?.expiresAt ?? null,
      activeAt: null,
      claim:
        settled && claimed ? { recipient: chain.recipient, txHash: null, at: chain.settledAt } : null,
      revoke:
        takenBack && toSelf
          ? { zecTxId: note?.cancelTx ?? null, receiver: asZec ? "test-zec" : "test-usdt", at: chain.settledAt }
          : null,
      sweep:
        takenBack && !toSelf
          ? { recipient: chain.recipient, txHash: note?.cancelTx ?? null, at: chain.settledAt }
          : null,
    };
  };

  const load = async (source: Source): Promise<Vault> =>
    toVault(source, await readChain(vaultAddress(deployment, source.cancelSigner)));

  const sourceAt = (index: number): Source => {
    const cancelSigner = signerOf(cancelKey(requireSeed(), index));
    return { index, cancelSigner, note: readNotes()[vaultAddress(deployment, cancelSigner)] };
  };

  const discover = async (): Promise<Vault[]> => {
    const found: Vault[] = [];
    for (let start = 0; ; start += SCAN_BATCH) {
      const batch = await Promise.all(
        Array.from({ length: SCAN_BATCH }, (_, offset) => load(sourceAt(start + offset))),
      );
      const used = batch.filter(
        ({ status, createdAt }) =>
          status !== "prepared" || (createdAt !== null && createdAt > Date.now() - HOUR),
      );
      found.push(...used);
      if (used.length === 0) return found;
    }
  };

  const importedVaults = () =>
    Promise.all(
      [...importedKeys].map(([address, { key, index }]) =>
        load({ index, cancelSigner: signerOf(key), note: readNotes()[address] }),
      ),
    );

  const keyFor = (address: string): { key: Hex; source: Source } => {
    const imported = importedKeys.get(address);
    const note = readNotes()[address];
    if (imported) {
      return {
        key: imported.key,
        source: { index: imported.index, cancelSigner: signerOf(imported.key), note },
      };
    }
    const from = note ? note.index : 0;
    for (let index = from; index < from + 200; index++) {
      const key = cancelKey(requireSeed(), index);
      const cancelSigner = signerOf(key);
      if (vaultAddress(deployment, cancelSigner) === address) {
        return { key, source: { index, cancelSigner, note } };
      }
      if (note) break;
    }
    throw new GatewayError("This link belongs to another wallet. Use its backup file.");
  };

  const settled = async (source: Source): Promise<Vault> => {
    for (let attempt = 0; attempt < SETTLE_TRIES; attempt++) {
      const vault = await load(source);
      if (vault.claim || vault.revoke || vault.sweep) return vault;
      await wait(750);
    }
    throw new GatewayError("The network is slow to confirm. Scan again in a minute.");
  };

  const deadline = async () =>
    (await reader.getBlock()).timestamp + BigInt(MAX_DEADLINE_SECONDS - 60);

  const relay = (request: RelayRequest) => post<RelayResult>("/api/relay", request);

  const takeBack = async (address: string, recipient?: string): Promise<Vault> => {
    const { key, source } = keyFor(address);
    const { nonce } = await readChain(address as Address);
    const payout =
      recipient === undefined && seed ? await requestEvmAddress().catch(() => null) : null;
    const cancel = await signCancel(deployment, key, {
      recipient:
        recipient === undefined
          ? payout
            ? deployment.zec
            : source.cancelSigner
          : checkRecipient(recipient),
      nonce,
      deadline: await deadline(),
    });
    const result = await relay(
      payout ? await signReturn(deployment, key, cancel, payout) : cancel,
    );
    if (!result.ok) throw new GatewayError(relayMessages[result.reason] ?? "That did not go through.");
    if (source.note) writeNote(address, { ...source.note, cancelTx: result.txHash });
    return settled({
      ...source,
      note: source.note && { ...source.note, cancelTx: result.txHash },
    });
  };

  const zecBalanceOf = async (owner: Address) =>
    zatsToCents(
      await reader.readContract({
        address: deployment.zec,
        abi: testZecAbi,
        functionName: "balanceOf",
        args: [owner],
      }),
    );

  const payWithTestZec = async (vault: Address, cents: number) => {
    const owner = await requestEvmAddress();
    const [balance, nonce, until] = await Promise.all([
      zecBalanceOf(owner),
      reader.readContract({
        address: deployment.zec,
        abi: testZecAbi,
        functionName: "payNonces",
        args: [owner],
      }),
      deadline(),
    ]);
    if (balance < cents) throw new GatewayError(relayMessages["not-enough-zec"]);
    const signature = await signWithEvm(
      owner,
      payMessage(deployment, { vault, zats: toZats(cents), nonce, deadline: until }),
    );
    const result = await relay({
      kind: "pay",
      owner,
      vault,
      cents,
      deadline: Number(until),
      signature,
    });
    if (!result.ok) {
      throw new GatewayError(relayMessages[result.reason] ?? "The payment did not go through. Try again.");
    }
  };

  const received = (payload: ClaimPayload): Source => ({
    index: RECEIVED,
    cancelSigner: getAddress(payload.cs.toLowerCase()),
    netCents: payload.min,
  });

  const openVault = async (payload: ClaimPayload): Promise<Vault> => ({
    ...(await load(received(payload))),
    question: payload.q ?? null,
    expiresAt: payload.exp,
  });

  const failureFor = (vault: Vault, payload: ClaimPayload): ClaimFailure | null => {
    if (vault.status === "claimed") return "already-claimed";
    if (vault.status === "returned" || vault.status === "swept") return "revoked";
    if (payload.exp <= Date.now()) return "expired";
    return vault.balanceCents < payload.min ? "not-funded" : null;
  };

  return {
    connectWallet: async () => {
      const wallet = await connectNoirWallet();
      seed = wallet.seed;
      return { address: wallet.address };
    },

    disconnectWallet: async () => {
      seed = null;
      importedKeys.clear();
      await disconnectNoirWallet();
    },

    linkEvmAddress: requestEvmAddress,

    zecBalance: (address) => zecBalanceOf(address as Address),

    getTestZec: async (recipient) => {
      const result = await post<MintResult>("/api/testnet/mint", { recipient });
      if (!result.ok) {
        throw new GatewayError(
          relayMessages[result.reason] ?? "The test ZEC did not arrive. Try again.",
        );
      }
      return result.balanceCents;
    },

    quote: async (netCents) => ({
      fundCents: fundingCents(netCents),
      zecAmount: formatZec(fundingCents(netCents)),
      revokeCostCents: estimateRevokeCostCents(netCents),
      expiresAt: Date.now() + QUOTE_TTL,
    }),

    prepareVault: async ({ netCents, challenge }) => {
      const used = await discover();
      const index = used.reduce((highest, vault) => Math.max(highest, vault.index), -1) + 1;
      const key = cancelKey(requireSeed(), index);
      const cancelSigner = signerOf(key);
      const address = vaultAddress(deployment, cancelSigner);
      const createdAt = Date.now();
      const expiresAt = createdAt + DEFAULT_EXPIRY_HOURS * HOUR;
      const secret = toHex(crypto.getRandomValues(new Uint8Array(32)));
      const claimSigner = signerOf(await claimKey(secret, challenge?.answer ?? null));
      const dsig = await signDelegation(deployment, key, claimSigner, {
        minClaimAmount: toTokenUnits(netCents),
        expiresAt: toSeconds(expiresAt),
      });
      const payload: ClaimPayload = {
        v: 1,
        cs: cancelSigner,
        s: secret,
        lock: challenge ? 1 : 0,
        ...(challenge ? { q: challenge.question } : {}),
        min: netCents,
        exp: expiresAt,
        dsig,
      };
      const note: Note = { index, netCents, question: challenge?.question ?? null, createdAt, expiresAt };
      writeNote(address, note);
      return {
        vault: await load({ index, cancelSigner, note }),
        link: `${location.origin}${CLAIM_PATH}#${encodePayload(payload)}`,
        recovery: {
          kind: "japri-recovery",
          version: 1,
          index,
          vault: address,
          cancelSigner,
          cancelKey: key,
          netCents,
          createdAt,
          expiresAt,
        },
      };
    },

    fundVault: async (address, onStage) => {
      const { source } = keyFor(address);
      const note = source.note;
      if (!note) throw new GatewayError("This link was not prepared in this browser.");
      const goal = fundingCents(note.netCents);

      if ((await load(source)).balanceCents < goal) {
        await payWithTestZec(address as Address, goal);
      }
      onStage("sent");
      const funded = { ...note, funding: true };
      writeNote(address, funded);
      onStage("routing");
      for (let attempt = 0; attempt < SETTLE_TRIES; attempt++) {
        const vault = await load({ ...source, note: funded });
        if (vault.balanceCents >= goal) {
          onStage("ready");
          return vault;
        }
        await wait(750);
      }
      throw new GatewayError("The network is slow to confirm. Try again, you will not pay twice.");
    },

    openLink: openVault,

    createPocket: async () => {
      const privateKey = generatePrivateKey();
      return { address: signerOf(privateKey), privateKey };
    },

    claim: async (payload, recipient, answer) => {
      const destination = checkRecipient(recipient);
      const vault = await openVault(payload);
      const early = failureFor(vault, payload);
      if (early) return { ok: false, reason: early };

      const cancelSigner = received(payload).cancelSigner;
      const key = await claimKey(payload.s, payload.lock ? answer : null);
      const terms = { minClaimAmount: toTokenUnits(payload.min), expiresAt: toSeconds(payload.exp) };
      const delegationSig = payload.dsig as Hex;
      const delegated = await verifyTypedData({
        ...delegationData(deployment, {
          vault: vault.address as Address,
          claimSigner: signerOf(key),
          ...terms,
        }),
        address: cancelSigner,
        signature: delegationSig,
      }).catch(() => false);
      if (!delegated) {
        if (payload.lock) return { ok: false, reason: "wrong-answer" };
        throw new GatewayError("This link was changed on the way. Ask the sender for a new one.");
      }

      const { nonce } = await readChain(vault.address as Address);
      const result = await relay(
        await signClaim(deployment, key, {
          ...terms,
          cancelSigner,
          delegationSig,
          recipient: destination,
          nonce,
          deadline: await deadline(),
        }),
      );
      if (!result.ok) {
        const reason = failureFor(await openVault(payload), payload);
        if (reason) return { ok: false, reason };
        throw new GatewayError(relayMessages[result.reason] ?? "The claim did not go through. Try again.");
      }
      return {
        ok: true,
        txHash: result.txHash,
        vault: {
          ...vault,
          status: "claimed",
          balanceCents: 0,
          claim: { recipient, txHash: result.txHash, at: Date.now() },
        },
      };
    },

    scanVaults: async () => {
      const [own, imported] = await Promise.all([seed ? discover() : [], importedVaults()]);
      const known = new Set(own.map(({ address }) => address));
      return [...own, ...imported.filter(({ address }) => !known.has(address))].filter(
        ({ status }) => status !== "prepared",
      );
    },

    importRecovery: async (file) => {
      const key = file.cancelKey as Hex;
      if (!/^0x[0-9a-fA-F]{64}$/.test(key) ) {
        throw new GatewayError("This backup is from the demo, so it holds no testnet link.");
      }
      const cancelSigner = signerOf(key);
      const address = vaultAddress(deployment, cancelSigner);
      if (address.toLowerCase() !== file.vault.toLowerCase()) {
        throw new GatewayError("This backup does not match a link on this network.");
      }
      const { index, netCents, createdAt, expiresAt } = file;
      importedKeys.set(address, { key, index });
      const note = readNotes()[address] ?? { index, netCents, question: null, createdAt, expiresAt };
      writeNote(address, note);
      return load({ index, cancelSigner, note });
    },

    revoke: (address) => takeBack(address),

    shield: async () => {
      throw new GatewayError("Shielding needs real ZEC, so it is not part of testnet.");
    },

    sweep: (address, recipient) => takeBack(address, recipient),
  };
};
