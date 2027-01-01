"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/presentation/motion/gsap";

type AppearProps = {
  children: ReactNode;
  className?: string;
};

export const Appear = ({ children, className }: AppearProps) => {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.from(root.current, { y: 18, opacity: 0, duration: 0.6, ease: "power3.out" });
    });
  });

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
};
