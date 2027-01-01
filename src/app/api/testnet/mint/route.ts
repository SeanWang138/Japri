import { isAddress } from "viem";
import { getRelayer, readJson, withinFaucetLimits } from "@/server/service";

const fail = (reason: string, status: number) => Response.json({ ok: false, reason }, { status });

export async function POST(request: Request) {
  const body = (await readJson(request)) as { recipient?: unknown } | null;
  const recipient = body?.recipient;
  if (typeof recipient !== "string" || !isAddress(recipient)) return fail("bad-request", 400);
  if (!withinFaucetLimits(request)) return fail("busy", 429);

  const relayer = getRelayer();
  if (!relayer) return fail("unavailable", 503);
  try {
    return Response.json({ ok: true, ...(await relayer.giveTestZec(recipient)) });
  } catch {
    return fail("unavailable", 503);
  }
}
