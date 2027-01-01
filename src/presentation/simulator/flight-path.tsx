import type { Stage } from "@/domain/handoff";
import { FlightPath } from "@/presentation/ui/flight-path";

const flights: Record<Stage, { progress: number; caption: string }> = {
  draft: { progress: 0, caption: "Waiting for you to create a link" },
  funding: { progress: 25, caption: "Swapping shielded ZEC into USDT" },
  ready: { progress: 50, caption: "Link funded and ready to claim" },
  claiming: { progress: 75, caption: "Claiming" },
  claimed: { progress: 100, caption: "Claimed" },
  revoking: { progress: 25, caption: "Flying back to ZEC" },
  revoked: { progress: 0, caption: "Home again as ZEC" },
};

export const StageFlight = ({ stage }: { stage: Stage }) => (
  <div className="px-6 pt-10 pb-4 md:px-10">
    <FlightPath {...flights[stage]} homebound={stage === "revoking" || stage === "revoked"} />
  </div>
);
