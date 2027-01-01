import { useRef } from "react";
import type { Stage } from "@/domain/handoff";
import { flutter, gsap, MOTION_OK, useGSAP } from "@/presentation/motion/gsap";
import { ButterflyGlyph } from "@/presentation/ui/brand";

const positions: Record<Stage, number> = {
  draft: 0,
  funding: 25,
  ready: 50,
  claiming: 75,
  claimed: 100,
  revoking: 25,
  revoked: 0,
};

const captions: Record<Stage, string> = {
  draft: "Waiting for you to create a link",
  funding: "Swapping shielded ZEC into USDT",
  ready: "Link funded and ready to claim",
  claiming: "Claiming",
  claimed: "Claimed",
  revoking: "Flying back to ZEC",
  revoked: "Home again as ZEC",
};

export const FlightPath = ({ stage }: { stage: Stage }) => {
  const track = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const xPercent = positions[stage];
      const facing = stage === "revoking" || stage === "revoked" ? -1 : 1;
      const animate = window.matchMedia(MOTION_OK).matches;
      const moved = gsap.getProperty(track.current, "xPercent") !== xPercent;

      gsap.set(flyer.current, { scaleX: facing });
      if (!animate || !moved) return void gsap.set(track.current, { xPercent });

      gsap.to(track.current, { xPercent, duration: 1.3, ease: "power2.inOut", overwrite: true });
      gsap.fromTo(
        flyer.current,
        { y: 0 },
        { y: -14, duration: 0.65, ease: "sine.out", repeat: 1, yoyo: true, overwrite: "auto" },
      );
      if (flyer.current) flutter(flyer.current, 4);
    },
    { dependencies: [stage] },
  );

  return (
    <div className="px-6 pt-10 pb-4 md:px-10">
      <div aria-hidden className="relative h-12">
        <div className="absolute inset-x-0 bottom-0 border-b border-dashed border-mist/50" />
        <div className="absolute inset-y-0 right-11 left-0">
          <div ref={track} className="h-full">
            <div ref={flyer} className="w-11 text-beam">
              <ButterflyGlyph className="w-11 rotate-60" />
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex justify-between gap-4 text-sm text-mist">
        <span>Shielded ZEC</span>
        <span role="status" className="text-center text-ink">
          {captions[stage]}
        </span>
        <span>Their wallet</span>
      </div>
    </div>
  );
};
