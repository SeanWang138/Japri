import "server-only";
import { createPublicClient, createWalletClient, fallback, http, isAddress, isHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { bscTestnet } from "viem/chains";
import { createLimiter } from "./limiter.ts";
import { createRelayer } from "./relayer.ts";

const MINUTE = 60_000;
const GAS_PRICE = BigInt(1_000_000_000);
const BACKUP_RPCS = [
  "https://data-seed-prebsc-1-s1.bnbchain.org:8545",
  "https://data-seed-prebsc-2-s1.bnbchain.org:8545",
];
const MAX_BODY_BYTES = 4_096;

type Relayer = ReturnType<typeof createRelayer>;

let cached: Relayer | null = null;

export const getRelayer = (): Relayer | null => {
  if (cached) return cached;
  const factory = process.env.NEXT_PUBLIC_VAULT_FACTORY_ADDRESS;
  const token = process.env.NEXT_PUBLIC_USDT_ADDRESS;
  const zec = process.env.NEXT_PUBLIC_TEST_ZEC_ADDRESS;
  const key = process.env.RELAYER_PRIVATE_KEY;
  if (process.env.NEXT_PUBLIC_CHAIN_ID !== String(bscTestnet.id)) return null;
  if (!factory || !token || !isAddress(factory) || !isAddress(token)) return null;
  if (!zec || !isAddress(zec)) return null;
  if (!isHex(key) || key.length !== 66) return null;

  const transport = fallback(
    [process.env.NEXT_PUBLIC_BSC_RPC_URL, ...BACKUP_RPCS].map((url) => http(url, { timeout: 8_000 })),
  );
  cached = createRelayer({
    gasPrice: GAS_PRICE,
    deployment: { chainId: bscTestnet.id, factory, token, zec },
    reader: createPublicClient({ chain: bscTestnet, transport, pollingInterval: 1_000 }),
    wallet: createWalletClient({
      account: privateKeyToAccount(key),
      chain: bscTestnet,
      transport,
    }),
  });
  return cached;
};

const perVisitor = createLimiter({ limit: 20, windowMs: MINUTE });
const overall = createLimiter({ limit: 200, windowMs: MINUTE });

const faucetPerVisitor = createLimiter({ limit: 5, windowMs: MINUTE });

const visitorOf = (request: Request): string =>
  request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

export const withinLimits = (request: Request): boolean =>
  perVisitor(visitorOf(request)) && overall("all");

export const withinFaucetLimits = (request: Request): boolean =>
  faucetPerVisitor(visitorOf(request)) && overall("all");

export const readJson = async (request: Request): Promise<unknown> => {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return null;
  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) return null;
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
};
