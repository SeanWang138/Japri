import { GatewayError } from "@/application/japri-gateway";
import { SEED_MESSAGE, masterSeed } from "@/protocol/keys";
import { keccak256, type Hex } from "viem";

const SEEDS_KEY = "japri.testnet.seeds.v1";
const DETECT_MS = 1_500;

export type ConnectedWallet = { address: string; seed: Hex };

const knownPrints = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(SEEDS_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
};

const assertSameSeed = (address: string, seed: Hex) => {
  const prints = knownPrints();
  const print = keccak256(seed);
  if (prints[address] && prints[address] !== print) {
    throw new GatewayError(
      "NoirWallet signed differently from last time, so your links cannot be found this way. Use your backup files instead.",
    );
  }
  localStorage.setItem(SEEDS_KEY, JSON.stringify({ ...prints, [address]: print }));
};

export const connectNoirWallet = async (): Promise<ConnectedWallet> => {
  const { ZcashClient, detectProvider } = await import("@noir-wallet/sdk/chains/zcash");
  const provider = await detectProvider(DETECT_MS).catch(() => {
    throw new GatewayError(
      "NoirWallet was not found in this browser. Install it, unlock it, then reload this page.",
    );
  });
  const wallet = new ZcashClient(provider);
  try {
    const { shielded, transparent } = (await wallet.getAccounts()) ?? (await wallet.connect());
    const address = shielded || transparent;
    const { signature } = await wallet.signMessage(SEED_MESSAGE, { signingMode: "derived" });
    const seed = masterSeed(new TextEncoder().encode(signature));
    assertSameSeed(address, seed);
    return { address, seed };
  } catch (problem) {
    if (problem instanceof GatewayError) throw problem;
    throw new GatewayError("NoirWallet did not approve the connection. Unlock it and try again.");
  }
};

export const disconnectNoirWallet = async (): Promise<void> => {
  const { ZcashClient, getZcashProvider } = await import("@noir-wallet/sdk/chains/zcash");
  const provider = getZcashProvider();
  if (provider) await new ZcashClient(provider).disconnect();
};
