import { createFaucetStore } from "@/application/faucet-store";
import { testnetFaucet } from "@/infrastructure/testnet-faucet";

export const useFaucet = createFaucetStore(testnetFaucet);
