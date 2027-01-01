import { parseRelayRequest, type RelayFailure, type RelayResult } from "@/protocol/relay";
import { getRelayer, readJson, withinLimits } from "@/server/service";

const statuses: Record<RelayFailure, number> = {
  "bad-request": 400,
  "bad-signature": 400,
  expired: 400,
  "not-funded": 409,
  "not-enough-zec": 409,
  busy: 429,
  unavailable: 503,
};

const respond = (result: RelayResult) =>
  Response.json(result, { status: result.ok ? 200 : statuses[result.reason] });

export async function POST(request: Request) {
  if (!withinLimits(request)) return respond({ ok: false, reason: "busy" });
  const relayRequest = parseRelayRequest(await readJson(request));
  if (!relayRequest) return respond({ ok: false, reason: "bad-request" });
  const relayer = getRelayer();
  if (!relayer) return respond({ ok: false, reason: "unavailable" });
  return respond(await relayer.relay(relayRequest));
}
