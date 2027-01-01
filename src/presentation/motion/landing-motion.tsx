"use client";

import { useEffect, useRef, type ReactNode } from "react";

export const LandingMotion = ({ children }: { children: ReactNode }) => {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    let stop: (() => void) | undefined;

    void import("@/presentation/motion/scenes").then(({ play }) => {
      if (mounted && root.current) stop = play(root.current);
    });

    return () => {
      mounted = false;
      stop?.();
    };
  }, []);

  return (
    <div ref={root} className="overflow-x-clip">
      {children}
    </div>
  );
};
