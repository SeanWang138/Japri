import { walletStoreFor } from "@/application/wallet-store";
import { bindStore } from "@/presentation/app-shell/workspace";

export const useWallet = bindStore(walletStoreFor);
