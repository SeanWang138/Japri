import { isAddress } from "viem";
import { FAUCET_LIMIT_CENTS } from "@/protocol/relay";
import { getRelayer, readJson, withinFaucetLimits } from "@/server/service";

const fail = (reason: string, status: number) => Response.json({ ok: false, reason }, { status });

export async function POST(request: Request) {
  const body = (await readJson(request)) as { recipient?: unknown; cents?: unknown } | null;
  const recipient = body?.recipient;
  const cents = body?.cents;
  if (typeof recipient !== "string" || !isAddress(recipient)) return fail("bad-request", 400);
  if (typeof cents !== "number" || !Number.isInteger(cents)) return fail("bad-request", 400);
  if (cents < 1 || cents > FAUCET_LIMIT_CENTS) return fail("bad-request", 400);
  if (!withinFaucetLimits(request)) return fail("busy", 429);

  const relayer = getRelayer();
  if (!relayer) return fail("unavailable", 503);
  try {
    return Response.json({ ok: true, ...(await relayer.mintTest(recipient, cents)) });
  } catch {
    return fail("unavailable", 503);
  }
}
