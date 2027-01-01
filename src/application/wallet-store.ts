import { create } from "zustand";
import type { JapriGateway, ZecWallet } from "@/application/japri-gateway";

type WalletState = {
  wallet: ZecWallet | null;
  connecting: boolean;
  evmAddress: string | null;
  linking: boolean;
  balanceCents: number | null;
  toppingUp: boolean;
};

type WalletActions = {
  connect: () => Promise<ZecWallet>;
  disconnect: () => Promise<void>;
  linkEvm: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  topUp: () => Promise<void>;
};

const createWalletStore = (gateway: JapriGateway) => {
  let pending: Promise<ZecWallet> | null = null;

  return create<WalletState & WalletActions>()((set, get) => ({
    wallet: null,
    connecting: false,
    evmAddress: null,
    linking: false,
    balanceCents: null,
    toppingUp: false,

    connect: () => {
      const { wallet } = get();
      if (wallet) return Promise.resolve(wallet);
      pending ??= (async () => {
        set({ connecting: true });
        try {
          const connected = await gateway.connectWallet();
          set({ wallet: connected });
          void get().linkEvm().catch(() => undefined);
          return connected;
        } finally {
          pending = null;
          set({ connecting: false });
        }
      })();
      return pending;
    },

    disconnect: async () => {
      set({ wallet: null, evmAddress: null, balanceCents: null });
      await gateway.disconnectWallet().catch(() => undefined);
    },

    linkEvm: async () => {
      const { wallet, linking, evmAddress } = get();
      if (!wallet || linking || evmAddress || !gateway.linkEvmAddress) return;
      set({ linking: true });
      try {
        const linked = await gateway.linkEvmAddress();
        if (get().wallet !== wallet) return;
        set({ evmAddress: linked });
        await get().refreshBalance();
      } finally {
        set({ linking: false });
      }
    },

    refreshBalance: async () => {
      const { evmAddress } = get();
      if (!evmAddress || !gateway.zecBalance) return;
      const balanceCents = await gateway.zecBalance(evmAddress).catch(() => null);
      if (balanceCents !== null && get().evmAddress === evmAddress) set({ balanceCents });
    },

    topUp: async () => {
      const { evmAddress, toppingUp } = get();
      if (!evmAddress || toppingUp || !gateway.getTestZec) return;
      set({ toppingUp: true });
      try {
        const balanceCents = await gateway.getTestZec(evmAddress);
        if (get().evmAddress === evmAddress) set({ balanceCents });
      } finally {
        set({ toppingUp: false });
      }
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
