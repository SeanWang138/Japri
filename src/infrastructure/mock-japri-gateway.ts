import { GatewayError, type JapriGateway } from "@/application/japri-gateway";
import { fundingCents } from "@/domain/handoff";
import {
  DEFAULT_EXPIRY_HOURS,
  encodePayload,
  estimateRevokeCostCents,
  initialBalanceCents,
  nextIndex,
  normalizeAnswer,
  planRevoke,
  type ClaimPayload,
  type Vault,
} from "@/domain/vault";

const HOUR = 3_600_000;
const MOCK_ZEC_USD_CENTS = 5000;
const QUOTE_TTL = 60_000;
const FUNDING_TIME = 4200;
const RECEIVED = -1;

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

const randomHex = (length: number) =>
  toHex(crypto.getRandomValues(new Uint8Array(length)));

const randomAddress = () => `0x${randomHex(20)}`;
const randomHash = () => `0x${randomHex(32)}`;

const sign = async (secret: string, answer: string) => {
  const message = new TextEncoder().encode(`${secret}:${normalizeAnswer(answer)}`);
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", message)));
};

const settle = (vault: Vault): Vault =>
  vault.status === "funding" && vault.activeAt !== null && vault.activeAt <= Date.now()
    ? { ...vault, status: "active", balanceCents: initialBalanceCents(vault.netCents) }
    : vault;

type MockOptions = {
  claimPath: string;
  storageKey: string;
};

export const createMockJapriGateway = ({ claimPath, storageKey }: MockOptions): JapriGateway => {
  const readVaults = (): Vault[] => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      return Array.isArray(stored) ? (stored as Vault[]).map(settle) : [];
    } catch {
      return [];
    }
  };

  const saveVault = (vault: Vault): Vault => {
    const others = readVaults().filter(({ address }) => address !== vault.address);
    localStorage.setItem(storageKey, JSON.stringify([...others, vault]));
    return vault;
  };

  const requireVault = (address: string): Vault => {
    const vault = readVaults().find((candidate) => candidate.address === address);
    if (!vault) throw new Error("Vault not found");
    return vault;
  };

  const newVault = (overrides: Partial<Vault> & Pick<Vault, "netCents">): Vault => ({
    index: nextIndex(readVaults()),
    address: randomAddress(),
    cancelSigner: randomAddress(),
    balanceCents: 0,
    question: null,
    status: "prepared",
    createdAt: Date.now(),
    expiresAt: Date.now() + DEFAULT_EXPIRY_HOURS * HOUR,
    activeAt: null,
    claim: null,
    revoke: null,
    sweep: null,
    ...overrides,
  });

  const sentVaults = (): Vault[] =>
    readVaults().filter(({ index, status }) => index !== RECEIVED && status !== "prepared");

  const vaultForPayload = (payload: ClaimPayload): Vault =>
    readVaults().find(({ cancelSigner }) => cancelSigner === payload.cs) ??
    saveVault(
      newVault({
        index: RECEIVED,
        netCents: payload.min,
        balanceCents: initialBalanceCents(payload.min),
        cancelSigner: payload.cs,
        question: payload.q ?? null,
        status: "active",
        expiresAt: payload.exp,
        activeAt: Date.now(),
      }),
    );

  return {
    connectWallet: async () => {
      await wait(900);
      return { address: `u1${randomHex(30)}` };
    },

    disconnectWallet: async () => undefined,

    quote: async (netCents) => {
      await wait(500);
      const fundCents = fundingCents(netCents);
      return {
        fundCents,
        zecAmount: (fundCents / MOCK_ZEC_USD_CENTS).toFixed(5),
        revokeCostCents: estimateRevokeCostCents(netCents),
        expiresAt: Date.now() + QUOTE_TTL,
      };
    },

    prepareVault: async ({ netCents, challenge }) => {
      await wait(700);
      const secret = randomHex(16);
      const createdAt = Date.now();
      const expiresAt = createdAt + DEFAULT_EXPIRY_HOURS * HOUR;
      const vault = saveVault(
        newVault({ netCents, question: challenge?.question ?? null, createdAt, expiresAt }),
      );
      const payload: ClaimPayload = {
        v: 1,
        cs: vault.cancelSigner,
        s: secret,
        lock: challenge ? 1 : 0,
        ...(challenge ? { q: challenge.question } : {}),
        min: netCents,
        exp: expiresAt,
        dsig: await sign(secret, challenge?.answer ?? ""),
      };
      return {
        vault,
        link: `${location.origin}${claimPath}#${encodePayload(payload)}`,
        recovery: {
          kind: "japri-recovery",
          version: 1,
          index: vault.index,
          vault: vault.address,
          cancelSigner: vault.cancelSigner,
          cancelKey: `mock-${randomHex(32)}`,
          netCents,
          createdAt,
          expiresAt,
        },
      };
    },

    fundVault: async (address, onStage) => {
      saveVault({
        ...requireVault(address),
        status: "funding",
        activeAt: Date.now() + FUNDING_TIME,
      });
      onStage("sent");
      await wait(FUNDING_TIME * 0.4);
      onStage("routing");
      await wait(FUNDING_TIME * 0.6 + 50);
      const vault = saveVault(requireVault(address));
      onStage("ready");
      return vault;
    },

    openLink: async (payload) => {
      await wait(600);
      if (payload.s.startsWith("0x")) throw new GatewayError("This is a testnet link.");
      return vaultForPayload(payload);
    },

    createPocket: async () => {
      await wait(400);
      return { address: randomAddress(), privateKey: `mock-${randomHex(32)}` };
    },

    claim: async (payload, recipient, answer) => {
      await wait(1900);
      const vault = vaultForPayload(payload);
      if (vault.status === "claimed") return { ok: false, reason: "already-claimed" };
      if (vault.status === "returned" || vault.status === "swept") {
        return { ok: false, reason: "revoked" };
      }
      if (vault.status !== "active") return { ok: false, reason: "not-funded" };
      if (payload.exp <= Date.now()) return { ok: false, reason: "expired" };
      if ((await sign(payload.s, answer)) !== payload.dsig) {
        return { ok: false, reason: "wrong-answer" };
      }
      const txHash = randomHash();
      return {
        ok: true,
        txHash,
        vault: saveVault({
          ...vault,
          status: "claimed",
          balanceCents: 0,
          claim: { recipient, txHash, at: Date.now() },
        }),
      };
    },

    scanVaults: async () => {
      await wait(1100);
      return sentVaults();
    },

    importRecovery: async (file) => {
      await wait(800);
      const known = readVaults().find(({ cancelSigner }) => cancelSigner === file.cancelSigner);
      if (known) return saveVault({ ...known, index: file.index });
      return saveVault(
        newVault({
          index: file.index,
          address: file.vault,
          cancelSigner: file.cancelSigner,
          netCents: file.netCents,
          balanceCents: initialBalanceCents(file.netCents),
          status: "active",
          createdAt: file.createdAt,
          expiresAt: file.expiresAt,
          activeAt: file.createdAt,
        }),
      );
    },

    loadSamples: async () => {
      await wait(600);
      const now = Date.now();
      saveVault(
        newVault({
          netCents: 500,
          balanceCents: 540,
          status: "active",
          createdAt: now - 5 * HOUR,
          activeAt: now - 5 * HOUR,
        }),
      );
      saveVault(
        newVault({
          netCents: 500,
          balanceCents: 120,
          status: "active",
          createdAt: now - 30 * HOUR,
          activeAt: now - 30 * HOUR,
        }),
      );
      saveVault(
        newVault({
          netCents: 1000,
          status: "claimed",
          createdAt: now - 50 * HOUR,
          activeAt: now - 50 * HOUR,
          claim: { recipient: randomAddress(), txHash: randomHash(), at: now - 48 * HOUR },
        }),
      );
      return sentVaults();
    },

    revoke: async (address) => {
      await wait(3200);
      const vault = requireVault(address);
      if (vault.status !== "active") throw new Error("Vault is not active");
      if (planRevoke(vault.balanceCents).kind !== "swap") {
        throw new Error("Balance is below the swap minimum");
      }
      return saveVault({
        ...vault,
        status: "returned",
        balanceCents: 0,
        revoke: {
          zecTxId: randomHex(32),
          receiver: vault.index % 2 === 0 ? "transparent" : "shielded",
          at: Date.now(),
        },
      });
    },

    shield: async (address) => {
      await wait(1500);
      const vault = requireVault(address);
      if (!vault.revoke) throw new Error("Nothing to shield");
      return saveVault({ ...vault, revoke: { ...vault.revoke, receiver: "shielded" } });
    },

    sweep: async (address, recipient) => {
      await wait(1500);
      const vault = requireVault(address);
      if (vault.status !== "active") throw new Error("Vault is not active");
      return saveVault({
        ...vault,
        status: "swept",
        balanceCents: 0,
        sweep: { recipient, txHash: randomHash(), at: Date.now() },
      });
    },
  };
};
