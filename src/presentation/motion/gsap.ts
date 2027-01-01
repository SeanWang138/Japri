import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

export const flutter = (glyph: Element, beats: number) =>
  gsap.fromTo(
    glyph.querySelectorAll("[data-half]"),
    { scaleX: 1, svgOrigin: "32 32" },
    { scaleX: 0.25, duration: 0.15, ease: "sine.inOut", repeat: beats * 2 - 1, yoyo: true },
  );

export { gsap, ScrollTrigger, SplitText, useGSAP };
