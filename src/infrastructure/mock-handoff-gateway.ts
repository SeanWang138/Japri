import type { HandoffGateway } from "@/application/handoff-gateway";
import { unlocks } from "@/domain/handoff";

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

const randomHex = (bytes: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

const randomAddress = () => `0x${randomHex(20)}`;

export const mockHandoffGateway: HandoffGateway = {
  fund: async (request) => {
    await wait(1800);
    return {
      ...request,
      vault: randomAddress(),
      link: `japri.app/claim#${randomHex(10)}`,
    };
  },

  claim: async (handoff, _receiver, answer) => {
    await wait(1400);
    return unlocks(handoff.challenge, answer)
      ? { ok: true, wallet: randomAddress() }
      : { ok: false, reason: "wrong-answer" };
  },

  revoke: () => wait(1600),
};
