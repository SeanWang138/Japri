import { isAddress } from "viem";
import { MAX_NET_CENTS, MIN_NET_CENTS } from "@/domain/handoff";
import { getRelayer, readJson, withinLimits } from "@/server/service";

const fail = (reason: string, status: number) => Response.json({ ok: false, reason }, { status });

export async function POST(request: Request) {
  if (!withinLimits(request)) return fail("busy", 429);
  const body = (await readJson(request)) as { vault?: unknown; netCents?: unknown } | null;
  const vault = body?.vault;
  const netCents = body?.netCents;
  if (typeof vault !== "string" || !isAddress(vault)) return fail("bad-request", 400);
  if (typeof netCents !== "number" || !Number.isInteger(netCents)) return fail("bad-request", 400);
  if (netCents < MIN_NET_CENTS || netCents > MAX_NET_CENTS) return fail("bad-request", 400);

  const relayer = getRelayer();
  if (!relayer) return fail("unavailable", 503);
  try {
    return Response.json({ ok: true, txHash: await relayer.fundTestVault(vault, netCents) });
  } catch {
    return fail("unavailable", 503);
  }
}
