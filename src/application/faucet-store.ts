import { create } from "zustand";
import { explain } from "@/application/japri-gateway";
import { isAddress } from "@/domain/vault";

export type FaucetReceipt = { txHash: string; balanceCents: number };

export type FaucetGateway = {
  mint: (recipient: string, cents: number) => Promise<FaucetReceipt>;
};

export const FAUCET_AMOUNTS = [1_000, 5_000, 10_000];

type FaucetState = {
  recipient: string;
  cents: number;
  minting: boolean;
  receipt: (FaucetReceipt & { recipient: string; cents: number }) | null;
  error: { field: "address" | "form"; message: string } | null;
};

type FaucetActions = {
  editRecipient: (recipient: string) => void;
  chooseAmount: (cents: number) => void;
  mint: () => Promise<void>;
};

export const createFaucetStore = (gateway: FaucetGateway) =>
  create<FaucetState & FaucetActions>()((set, get) => ({
    recipient: "",
    cents: FAUCET_AMOUNTS[1],
    minting: false,
    receipt: null,
    error: null,

    editRecipient: (recipient) => set({ recipient, error: null }),

    chooseAmount: (cents) => set({ cents }),

    mint: async () => {
      const { minting, cents } = get();
      const recipient = get().recipient.trim();
      if (minting) return;
      if (!isAddress(recipient)) {
        return set({
          error: {
            field: "address",
            message: "Enter a full address: 0x and then 40 letters and numbers.",
          },
        });
      }

      set({ minting: true, error: null, receipt: null });
      try {
        const receipt = await gateway.mint(recipient, cents);
        set({ receipt: { ...receipt, recipient, cents } });
      } catch (problem) {
        const message = explain(problem, "The test USDT did not arrive. Try again.");
        set({ error: { field: "form", message } });
      } finally {
        set({ minting: false });
      }
    },
  }));
