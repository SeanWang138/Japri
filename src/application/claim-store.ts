import { create } from "zustand";
import { explain, type ClaimFailure, type JapriGateway, type Pocket } from "@/application/japri-gateway";
import { decodePayload, isAddress, type ClaimPayload, type Vault } from "@/domain/vault";

export type ClaimView =
  | "loading"
  | "empty"
  | "damaged"
  | "failed"
  | "funding"
  | "ready"
  | "claiming"
  | "success"
  | "claimed"
  | "revoked"
  | "expired";

export type ClaimError = {
  field: "answer" | "address" | "form";
  message: string;
};

type ClaimState = {
  view: ClaimView;
  payload: ClaimPayload | null;
  vault: Vault | null;
  error: ClaimError | null;
  pocket: Pocket | null;
  pocketStatus: "idle" | "creating" | "failed";
  backedUp: boolean;
};

type ClaimActions = {
  open: (fragment: string) => Promise<void>;
  createPocket: () => Promise<void>;
  confirmBackup: () => void;
  clearError: () => void;
  claim: (answer: string, ownAddress: string | null) => Promise<void>;
};

const initialState: ClaimState = {
  view: "loading",
  payload: null,
  vault: null,
  error: null,
  pocket: null,
  pocketStatus: "idle",
  backedUp: false,
};

const failureViews: Record<Exclude<ClaimFailure, "wrong-answer">, ClaimView> = {
  "already-claimed": "claimed",
  revoked: "revoked",
  expired: "expired",
  "not-funded": "funding",
};

const viewFor = (vault: Vault, payload: ClaimPayload): ClaimView => {
  if (vault.status === "claimed") return "claimed";
  if (vault.status === "returned" || vault.status === "swept") return "revoked";
  if (payload.exp <= Date.now()) return "expired";
  const funded = vault.status === "active" && vault.balanceCents >= payload.min;
  return funded ? "ready" : "funding";
};

export const createClaimStore = (gateway: JapriGateway) =>
  create<ClaimState & ClaimActions>()((set, get) => ({
    ...initialState,

    open: async (fragment) => {
      if (fragment.replace(/^#/, "") === "") {
        return set({ ...initialState, view: "empty" });
      }
      const payload = decodePayload(fragment);
      if (!payload) return set({ ...initialState, view: "damaged" });

      set({ ...initialState, payload });
      try {
        const vault = await gateway.openLink(payload);
        if (get().payload === payload) set({ vault, view: viewFor(vault, payload) });
      } catch {
        if (get().payload === payload) set({ view: "failed" });
      }
    },

    createPocket: async () => {
      const { view, payload, pocket, pocketStatus } = get();
      if (view !== "ready" || pocket || pocketStatus === "creating") return;

      set({ pocketStatus: "creating", error: null });
      try {
        const created = await gateway.createPocket();
        if (get().payload === payload) set({ pocket: created, pocketStatus: "idle" });
      } catch {
        if (get().payload === payload) set({ pocketStatus: "failed" });
      }
    },

    confirmBackup: () => set({ backedUp: true }),

    clearError: () => set({ error: null }),

    claim: async (answer, ownAddress) => {
      const { view, payload, pocket, backedUp } = get();
      if (view !== "ready" || !payload) return;
      if (ownAddress === null && !backedUp) return;
      if (payload.lock === 1 && !answer.trim()) {
        return set({ error: { field: "answer", message: "Enter the answer first." } });
      }
      const recipient = (ownAddress ?? pocket?.address ?? "").trim();
      if (!isAddress(recipient)) {
        return set({
          error: {
            field: "address",
            message: "Enter a full address: 0x and then 40 letters and numbers.",
          },
        });
      }

      set({ view: "claiming", error: null });
      try {
        const outcome = await gateway.claim(payload, recipient, answer);
        if (get().payload !== payload) return;
        if (outcome.ok) return set({ view: "success", vault: outcome.vault });
        if (outcome.reason !== "wrong-answer") {
          return set({ view: failureViews[outcome.reason] });
        }
        set({
          view: "ready",
          error: { field: "answer", message: "That answer is not right. Try again." },
        });
      } catch (problem) {
        if (get().payload !== payload) return;
        const fallback = "We could not confirm the claim. Check your connection and try again.";
        set({ view: "ready", error: { field: "form", message: explain(problem, fallback) } });
      }
    },
  }));
