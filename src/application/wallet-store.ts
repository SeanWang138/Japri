import { create } from "zustand";
import type { JapriGateway, ZecWallet } from "@/application/japri-gateway";

type WalletState = {
  wallet: ZecWallet | null;
  connecting: boolean;
};

type WalletActions = {
  connect: () => Promise<ZecWallet>;
  disconnect: () => Promise<void>;
};

const createWalletStore = (gateway: JapriGateway) => {
  let pending: Promise<ZecWallet> | null = null;

  return create<WalletState & WalletActions>()((set, get) => ({
    wallet: null,
    connecting: false,

    connect: () => {
      const { wallet } = get();
      if (wallet) return Promise.resolve(wallet);
      pending ??= (async () => {
        set({ connecting: true });
        try {
          const connected = await gateway.connectWallet();
          set({ wallet: connected });
          return connected;
        } finally {
          pending = null;
          set({ connecting: false });
        }
      })();
      return pending;
    },

    disconnect: async () => {
      set({ wallet: null });
      await gateway.disconnectWallet().catch(() => undefined);
    },
  }));
};

const stores = new WeakMap<JapriGateway, ReturnType<typeof createWalletStore>>();

export const walletStoreFor = (gateway: JapriGateway) => {
  const store = stores.get(gateway) ?? createWalletStore(gateway);
  stores.set(gateway, store);
  return store;
};

export const onDisconnect = (gateway: JapriGateway, clear: () => void) =>
  walletStoreFor(gateway).subscribe(({ wallet }, previous) => {
    if (previous.wallet && !wallet) clear();
  });
