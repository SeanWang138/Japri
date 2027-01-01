"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { ButterflyGlyph } from "@/presentation/ui/brand";
import { Coin } from "@/presentation/ui/coin";

const flap = (bird: HTMLElement) => {
  bird.animate(
    { translate: ["0 0", "0 -14px"] },
    { duration: 650, iterations: 2, direction: "alternate", easing: "cubic-bezier(0.61, 1, 0.88, 1)" },
  );
  bird.querySelectorAll("[data-half]").forEach((wing) =>
    wing.animate(
      { transform: ["scaleX(1)", "scaleX(0.25)"] },
      { duration: 150, iterations: 8, direction: "alternate", easing: "cubic-bezier(0.37, 0, 0.63, 1)" },
    ),
  );
};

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

  useLayoutEffect(() => {
    const path = track.current;
    const target = `${progress}%`;
    if (!path || !flyer.current || path.style.translate === target) return;

    path.getBoundingClientRect();
    path.style.translate = target;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) flap(flyer.current);
  }, [progress]);

  useLayoutEffect(() => {
    const path = track.current;
    return () => path?.style.setProperty("translate", "0%");
  }, []);

  return (
    <div>
      <div aria-hidden className="relative -mt-4 h-16 overflow-x-clip pt-4 [overflow-clip-margin:12px]">
        <div className="absolute inset-x-0 bottom-0 border-b border-dashed border-mist/50" />
        <div className="absolute top-4 right-11 bottom-0 left-0">
          <div
            ref={track}
            style={{ translate: "0%" }}
            className="h-full transition-[translate] duration-[1300ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
          >
            <div ref={flyer} className={`w-11 text-beam ${homebound ? "-scale-x-100" : ""}`}>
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
