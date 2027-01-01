"use client";

import { StageFlight } from "@/presentation/simulator/flight-path";
import { ReceiverPanel } from "@/presentation/simulator/receiver-panel";
import { SenderPanel } from "@/presentation/simulator/sender-panel";
import { useHandoff } from "@/presentation/simulator/use-handoff";

export const Simulator = () => {
  const stage = useHandoff((state) => state.stage);

  return (
    <div className="overflow-hidden rounded-2xl bg-soft">
      <StageFlight stage={stage} />
      <div className="grid md:grid-cols-2">
        <SenderPanel />
        <ReceiverPanel />
      </div>
    </div>
  );
};
