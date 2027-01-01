"use client";

import { useRef, type ReactNode } from "react";
import { flutter, gsap, MOTION_OK, useGSAP } from "@/presentation/motion/gsap";
import { ButterflyGlyph } from "@/presentation/ui/brand";
import { Coin } from "@/presentation/ui/coin";

type FlightPathProps = {
  progress: number;
  caption: string;
  homebound?: boolean;
  from?: ReactNode;
  to?: ReactNode;
};

export const FlightPath = ({
  progress,
  caption,
  homebound = false,
  from = (
    <>
      Shielded <Coin symbol="ZEC" />
    </>
  ),
  to = "Their wallet",
}: FlightPathProps) => {
  const track = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const animate = window.matchMedia(MOTION_OK).matches;
      const moved = gsap.getProperty(track.current, "xPercent") !== progress;

      gsap.set(flyer.current, { scaleX: homebound ? -1 : 1 });
      if (!animate || !moved) return void gsap.set(track.current, { xPercent: progress });

      gsap.to(track.current, {
        xPercent: progress,
        duration: 1.3,
        ease: "power2.inOut",
        overwrite: true,
      });
      gsap.fromTo(
        flyer.current,
        { y: 0 },
        { y: -14, duration: 0.65, ease: "sine.out", repeat: 1, yoyo: true, overwrite: "auto" },
      );
      if (flyer.current) flutter(flyer.current, 4);
    },
    { dependencies: [progress, homebound] },
  );

  return (
    <div>
      <div aria-hidden className="relative -mt-4 h-16 overflow-x-clip pt-4 [overflow-clip-margin:12px]">
        <div className="absolute inset-x-0 bottom-0 border-b border-dashed border-mist/50" />
        <div className="absolute top-4 right-11 bottom-0 left-0">
          <div ref={track} className="h-full">
            <div ref={flyer} className="w-11 text-beam">
              <ButterflyGlyph className="w-11 rotate-60" />
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex justify-between gap-4 text-sm text-mist">
        <span>{from}</span>
        <span role="status" className="text-center text-ink">
          {caption}
        </span>
        <span className="text-right">{to}</span>
      </div>
    </div>
  );
};
