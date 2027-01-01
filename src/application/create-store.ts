import { create } from "zustand";
import {
  explain,
  type FundingStage,
  type JapriGateway,
  type PreparedVault,
  type Quote,
} from "@/application/japri-gateway";
import { onDisconnect, walletStoreFor } from "@/application/wallet-store";
import { reviewDraft, type Draft } from "@/domain/handoff";
import type { Vault } from "@/domain/vault";

export type CreateStep = "amount" | "backup" | "funding" | "ready";

type CreateState = {
  step: CreateStep;
  draft: Draft;
  busy: "connecting" | "preparing" | "quoting" | null;
  quote: Quote | null;
  prepared: PreparedVault | null;
  backedUp: boolean;
  fundingStage: FundingStage;
  error: { source: "amount" | "lock" | "gateway"; message: string } | null;
  links: Vault[] | null;
  linksFailed: boolean;
};

type CreateActions = {
  editDraft: (changes: Partial<Draft>) => void;
  prepare: () => Promise<void>;
  confirmBackup: () => void;
  refreshQuote: () => Promise<void>;
  pay: () => Promise<void>;
  backToAmount: () => void;
  startOver: () => void;
  loadLinks: () => Promise<void>;
};

const initialState: CreateState = {
  step: "amount",
  draft: { amount: "0.0104", unit: "ZEC", locked: false, question: "", answer: "" },
  busy: null,
  quote: null,
  prepared: null,
  backedUp: false,
  fundingStage: "sent",
  error: null,
  links: null,
  linksFailed: false,
};

const gatewayError = (message: string) => ({ source: "gateway" as const, message });

export const createCreateStore = (gateway: JapriGateway) =>
  create<CreateState & CreateActions>()((set, get) => {
    let latestLoad = 0;

    onDisconnect(gateway, () => {
      latestLoad++;
      set(({ draft }) => ({ ...initialState, draft }));
    });

    return {
      ...initialState,

      editDraft: (changes) =>
        set((state) => ({ draft: { ...state.draft, ...changes }, error: null })),

      prepare: async () => {
        const { step, busy, draft } = get();
        if (step !== "amount" || busy) return;

        const review = reviewDraft(draft);
        if (!review.ok) {
          const amountIsValid = reviewDraft({ ...draft, locked: false }).ok;
          return set({
            error: { source: amountIsValid ? "lock" : "amount", message: review.message },
          });
        }

        set({ busy: "connecting", error: null });
        try {
          const wallet = await walletStoreFor(gateway).getState().connect();
          set({ busy: "preparing" });
          const [prepared, quote] = await Promise.all([
            gateway.prepareVault(review.request),
            gateway.quote(review.request.netCents),
          ]);
          if (walletStoreFor(gateway).getState().wallet !== wallet) return;
          set({ step: "backup", prepared, quote, backedUp: false });
        } catch (problem) {
          const fallback = "That did not go through. Nothing was paid. Try again.";
          set({ error: gatewayError(explain(problem, fallback)) });
        } finally {
          set({ busy: null });
        }
      },

      confirmBackup: () => set({ backedUp: true }),

      refreshQuote: async () => {
        const { step, busy, prepared } = get();
        if (step !== "backup" || busy || !prepared) return;

        set({ busy: "quoting", error: null });
        try {
          set({ quote: await gateway.quote(prepared.vault.netCents) });
        } catch {
          set({ error: gatewayError("Could not get a new quote. Try again.") });
        } finally {
          set({ busy: null });
        }
      },

      pay: async () => {
        const { step, busy, backedUp, prepared, quote } = get();
        if (step !== "backup" || busy || !backedUp || !prepared || !quote) return;
        if (quote.expiresAt <= Date.now()) {
          return set({ error: gatewayError("This quote has expired. Refresh it to pay.") });
        }

        set({ step: "funding", fundingStage: "sent", error: null });
        try {
          await gateway.fundVault(prepared.vault.address, (fundingStage) =>
            set({ fundingStage }),
          );
          if (get().prepared !== prepared) return;
          set({ step: "ready" });
          void walletStoreFor(gateway).getState().refreshBalance(true);
          void get().loadLinks();
        } catch (problem) {
          if (get().prepared !== prepared) return;
          const fallback = "The payment did not go through. Your backup still works. Try again.";
          set({ step: "backup", error: gatewayError(explain(problem, fallback)) });
        }
      },

      backToAmount: () => {
        const { step, busy } = get();
        if (step !== "backup" || busy) return;
        set({ step: "amount", prepared: null, quote: null, backedUp: false, error: null });
      },

      startOver: () =>
        set(({ links, linksFailed }) => ({ ...initialState, links, linksFailed })),

      loadLinks: async () => {
        const load = ++latestLoad;
        set({ linksFailed: false });
        try {
          const vaults = await gateway.scanVaults();
          if (load !== latestLoad) return;
          set({ links: [...vaults].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)) });
        } catch {
          if (load === latestLoad) set({ linksFailed: true });
        }
      },
    };
  });
