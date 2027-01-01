import { create } from "zustand";
import type { ClaimFailure, JapriGateway } from "@/application/japri-gateway";
import { GAS_CENTS, MIN_NET_CENTS, formatUsd } from "@/domain/handoff";
import { payloadFromLink, type ClaimPayload, type Vault } from "@/domain/vault";

export type DemoFailure = ClaimFailure | "damaged" | "locked" | "interrupted";

export type BootstrapResult = {
  agentAddress: string;
  usdtReceived: string;
  bnbGasReceived: string;
  bscTxHash: string;
  keystorePath: string;
};

export type DemoEntry =
  | { kind: "progress"; text: string }
  | { kind: "call"; link: string; answered: boolean }
  | { kind: "result"; result: BootstrapResult }
  | { kind: "failure"; reason: DemoFailure };

type DemoState = {
  phase: "idle" | "running" | "locked";
  link: string;
  payload: ClaimPayload | null;
  entries: DemoEntry[];
};

type DemoActions = {
  editLink: (link: string) => void;
  run: () => Promise<void>;
  runSample: () => Promise<void>;
  answer: (answer: string) => Promise<void>;
};

const blockedBy = ({ status }: Vault, expiresAt: number): ClaimFailure | null => {
  if (status === "claimed") return "already-claimed";
  if (status === "returned" || status === "swept") return "revoked";
  if (status !== "active") return "not-funded";
  return expiresAt <= Date.now() ? "expired" : null;
};

export const createMcpDemoStore = (gateway: JapriGateway) =>
  create<DemoState & DemoActions>()((set, get) => {
    const print = (entry: DemoEntry) =>
      set(({ entries }) => ({ entries: [...entries, entry] }));

    const stop = (reason: DemoFailure, phase: "idle" | "locked" = "idle") => {
      print({ kind: "failure", reason });
      set({ phase });
    };

    const bootstrap = async (payload: ClaimPayload, answer: string | null) => {
      print({ kind: "call", link: get().link, answered: answer !== null });
      try {
        print({ kind: "progress", text: "Reading the link on this machine" });
        const vault = await gateway.openLink(payload);
        const blocked = blockedBy(vault, payload.exp);
        if (blocked) return stop(blocked);
        if (payload.lock === 1 && answer === null) return stop("locked", "locked");

        print({ kind: "progress", text: "Creating a wallet for the agent" });
        const pocket = await gateway.createPocket();
        print({ kind: "progress", text: "Claiming into that wallet" });
        const outcome = await gateway.claim(payload, pocket.address, answer ?? "");
        if (!outcome.ok) {
          return stop(outcome.reason, outcome.reason === "wrong-answer" ? "locked" : "idle");
        }

        print({
          kind: "result",
          result: {
            agentAddress: pocket.address,
            usdtReceived: formatUsd(outcome.vault.netCents),
            bnbGasReceived: formatUsd(GAS_CENTS),
            bscTxHash: outcome.txHash,
            keystorePath: `~/.japri/keystore/${pocket.address}.json`,
          },
        });
        set({ phase: "idle" });
      } catch {
        stop("interrupted", answer === null ? "idle" : "locked");
      }
    };

    return {
      phase: "idle",
      link: "",
      payload: null,
      entries: [],

      editLink: (link) => {
        if (get().phase !== "running") set({ link, phase: "idle", payload: null });
      },

      run: async () => {
        if (get().phase === "running") return;
        const payload = payloadFromLink(get().link.trim());
        set({ phase: "running", payload, entries: [] });
        if (!payload) return stop("damaged");
        await bootstrap(payload, null);
      },

      runSample: async () => {
        if (get().phase === "running") return;
        set({ phase: "running", link: "", payload: null, entries: [] });
        try {
          print({
            kind: "progress",
            text: `Making a sample link for ${formatUsd(MIN_NET_CENTS)}`,
          });
          const { vault, link } = await gateway.prepareVault({
            netCents: MIN_NET_CENTS,
            challenge: null,
          });
          print({ kind: "progress", text: "Funding it with simulated ZEC" });
          await gateway.fundVault(vault.address, () => undefined);
          const payload = payloadFromLink(link);
          set({ link, payload });
          if (!payload) return stop("damaged");
          await bootstrap(payload, null);
        } catch {
          stop("interrupted");
        }
      },

      answer: async (answer) => {
        const { phase, payload } = get();
        if (phase !== "locked" || !payload) return;
        set({ phase: "running" });
        await bootstrap(payload, answer);
      },
    };
  });
