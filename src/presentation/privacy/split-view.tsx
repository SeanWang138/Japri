"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/presentation/motion/gsap";

const START = 50;
const SWEEP_FROM = 90;

const describe = (value: number) =>
  `Public view ${Math.round(value)}%, your view ${100 - Math.round(value)}%`;

const tag =
  "absolute top-1/2 -translate-y-1/2 bg-soft px-1.5 py-1 font-mono text-[11px] leading-none tracking-[-0.02em] whitespace-nowrap uppercase";

export const SplitView = ({ children }: { children: ReactNode }) => {
  const root = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const sweep = useRef<gsap.core.Tween>(null);

  const show = (value: number) => {
    root.current?.style.setProperty("--at", `${value / 100}`);
    slider.current?.setAttribute("aria-valuetext", describe(value));
  };

  const release = () => sweep.current?.kill();

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const position = { value: SWEEP_FROM };
      const follow = () => {
        if (slider.current) slider.current.value = `${position.value}`;
        show(position.value);
      };

      follow();
      sweep.current = gsap.to(position, {
        value: START,
        duration: 1.8,
        ease: "power3.inOut",
        onUpdate: follow,
        scrollTrigger: { trigger: root.current, start: "top 55%", once: true },
      });

      return () => {
        position.value = START;
        follow();
      };
    });
  });

  return (
    <div
      ref={root}
      className="relative isolate [--at:0.5] [--edge:0.38] [--label:7.75rem] [--split:calc(var(--thumb)/2+(100%-var(--thumb))*var(--at))] [--thumb:2rem] md:[--edge:0.14] md:[--label:17rem] md:[--thumb:2.5rem] lg:[--edge:0.08]"
    >
      {children}
      <div className="absolute inset-y-0 right-0 left-(--label) overflow-hidden">
        <input
          ref={slider}
          type="range"
          min={0}
          max={100}
          step="any"
          defaultValue={START}
          autoComplete="off"
          aria-label="Compare the public view with your view"
          aria-valuetext={describe(START)}
          onPointerDown={release}
          onKeyDown={release}
          onInput={({ currentTarget }) => {
            release();
            show(currentTarget.valueAsNumber);
          }}
          className="peer absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none opacity-0 [&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-(--thumb) [&::-moz-range-thumb]:rounded-none [&::-moz-range-thumb]:border-0 [&::-webkit-slider-runnable-track]:h-full [&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-(--thumb) [&::-webkit-slider-thumb]:appearance-none"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-(--split) w-px bg-beam peer-focus-visible:[--ring:2px]"
        >
          <div className="absolute bottom-(--seam) left-1/2 flex size-(--thumb) -translate-x-1/2 translate-y-1/2 items-center justify-center bg-beam shadow-[0_0_0_var(--ring,0px)_white,0_0_0_calc(var(--ring,0px)*2)_var(--color-beam)]">
            <span className="h-2/5 w-1 bg-white" />
            <span className={`${tag} right-full mr-1.5 opacity-[clamp(0,(var(--at)-var(--edge))*1000,1)]`}>&lt; Public</span>
            <span className={`${tag} left-full ml-1.5 text-beam opacity-[clamp(0,(1-var(--at)-var(--edge))*1000,1)]`}>You &gt;</span>
          </div>
        </div>
      </div>
    </div>
  );
};
