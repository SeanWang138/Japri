"use client";

import { useEffect, useRef } from "react";
import { Panel } from "@/presentation/app-shell/boxes";
import { title } from "@/presentation/app-shell/styles";
import { useWallet } from "@/presentation/app-shell/use-wallet";
import { AmountStep } from "@/presentation/create/amount-step";
import { BackupStep } from "@/presentation/create/backup-step";
import { ClaimSide } from "@/presentation/create/claim-side";
import { FundingStep } from "@/presentation/create/funding-step";
import { ReadyStep } from "@/presentation/create/ready-step";
import { useCreate, useSentLink } from "@/presentation/create/use-create";
import { YourLinks } from "@/presentation/create/your-links";
import { FlightPath } from "@/presentation/ui/flight-path";

const steps = {
  amount: AmountStep,
  backup: BackupStep,
  funding: FundingStep,
  ready: ReadyStep,
};

const readyFlights = {
  open: { progress: 50, caption: "Link funded and ready to claim" },
  claimed: { progress: 100, caption: "Claimed" },
  "taken-back": { progress: 0, caption: "Taken back", homebound: true },
};

const fundingFlights = {
  sent: { progress: 25, caption: "Sending the money" },
  routing: { progress: 40, caption: "Routing it to a one-time vault" },
  ready: readyFlights.open,
};

const Flight = () => {
  const step = useCreate((state) => state.step);
  const preparing = useCreate((state) => state.busy === "preparing");
  const fundingStage = useCreate((state) => state.fundingStage);
  const sent = useSentLink();

  const flight = {
    amount:
      preparing
        ? { progress: 10, caption: "Back up, then pay" }
        : { progress: 0, caption: "Waiting for you to create a link" },
    backup: { progress: 10, caption: "Back up, then pay" },
    funding: fundingFlights[fundingStage],
    ready: readyFlights[sent],
  }[step];

  return <FlightPath {...flight} />;
};

export const CreateScreen = () => {
  const step = useCreate((state) => state.step);
  const connected = useWallet((state) => state.wallet !== null);
  const Content = steps[step];
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);

  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    headingRef.current?.focus();
  }, [step]);

  return (
    <div className="mx-auto grid w-full max-w-[1000px] gap-4">
      <Panel>
        <Flight />
        <div className="mt-12 grid gap-14 md:grid-cols-2 md:gap-12 lg:gap-20">
          <div className="min-w-0">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className={`${title} mb-6 flex min-h-11 scroll-mt-6 items-center outline-none!`}
            >
              You send
            </h1>
            <div key={step} className="rise-in">
              <Content />
            </div>
          </div>
          <ClaimSide />
        </div>
      </Panel>
      {connected && <YourLinks />}
    </div>
  );
};
