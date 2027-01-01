"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/presentation/motion/gsap";
import { gardens, hologram, intro, marquee, navbar, reveals, story } from "@/presentation/motion/scenes";

export const LandingMotion = ({ children }: { children: ReactNode }) => {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      navbar();

      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        intro();
        gardens();
        reveals();
        hologram();
      });
      media.add(MOTION_OK, marquee);
      media.add(`${MOTION_OK} and (width >= 64rem)`, () => story(true));
      media.add(`${MOTION_OK} and (width < 64rem)`, () => story(false));
    },
    { scope: root },
  );

  return (
    <div ref={root} className="overflow-x-clip">
      {children}
    </div>
  );
};
