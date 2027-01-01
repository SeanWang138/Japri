import { create } from "zustand";
import type { HandoffGateway } from "@/application/handoff-gateway";
import {
  reviewDraft,
  type Draft,
  type Handoff,
  type Receiver,
  type Stage,
} from "@/domain/handoff";

type HandoffState = {
  stage: Stage;
  draft: Draft;
  receiver: Receiver;
  handoff: Handoff | null;
  wallet: string | null;
  error: string | null;
};

type HandoffActions = {
  editDraft: (changes: Partial<Draft>) => void;
  selectReceiver: (receiver: Receiver) => void;
  fund: () => Promise<void>;
  claim: (answer: string) => Promise<void>;
  revoke: () => Promise<void>;
  reset: () => void;
};

const RETRY_MESSAGE = "That didn't go through. Try again.";

const initialState: HandoffState = {
  stage: "draft",
  draft: { amount: "0.0104", unit: "ZEC", locked: false, question: "", answer: "" },
  receiver: "person",
  handoff: null,
  wallet: null,
  error: null,
};

export const createHandoffStore = (gateway: HandoffGateway) =>
  create<HandoffState & HandoffActions>()((set, get) => ({
    ...initialState,

    editDraft: (changes) =>
      set((state) => ({ draft: { ...state.draft, ...changes }, error: null })),

    selectReceiver: (receiver) => set({ receiver, error: null }),

    fund: async () => {
      if (get().stage !== "draft") return;
      const review = reviewDraft(get().draft);
      if (!review.ok) return set({ error: review.message });

      set({ stage: "funding", error: null });
      try {
        set({ handoff: await gateway.fund(review.request), stage: "ready" });
      } catch {
        set({ stage: "draft", error: RETRY_MESSAGE });
      }
    },

    claim: async (answer) => {
      const { stage, handoff, receiver } = get();
      if (stage !== "ready" || !handoff) return;

      set({ stage: "claiming", error: null });
      try {
        const result = await gateway.claim(handoff, receiver, answer);
        set(
          result.ok
            ? { stage: "claimed", wallet: result.wallet }
            : { stage: "ready", error: "Wrong answer. The link stays locked." },
        );
      } catch {
        set({ stage: "ready", error: RETRY_MESSAGE });
      }
    },

    revoke: async () => {
      const { stage, handoff } = get();
      if (stage !== "ready" || !handoff) return;

      set({ stage: "revoking", error: null });
      try {
        await gateway.revoke(handoff);
        set({ stage: "revoked" });
      } catch {
        set({ stage: "ready", error: RETRY_MESSAGE });
      }
    },

    reset: () => set(initialState),
  }));
