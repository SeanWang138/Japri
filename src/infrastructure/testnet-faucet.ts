import type { FaucetGateway, FaucetReceipt } from "@/application/faucet-store";
import { GatewayError } from "@/application/japri-gateway";

type MintResult = ({ ok: true } & FaucetReceipt) | { ok: false; reason: string };

const messages: Record<string, string> = {
  "bad-request": "That address has a typo in it. Copy it again from your wallet.",
  busy: "Too many requests right now. Wait a minute and try again.",
  unavailable: "The testnet relayer did not answer. Try again in a moment.",
};

export const testnetFaucet: FaucetGateway = {
  mint: async (recipient, cents) => {
    const response = await fetch("/api/testnet/mint", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ recipient, cents }),
    });
    const result = (await response.json()) as MintResult;
    if (!result.ok) throw new GatewayError(messages[result.reason] ?? messages.unavailable);
    return result;
  },
};
