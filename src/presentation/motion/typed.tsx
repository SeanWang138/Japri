"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/presentation/motion/gsap";
import { loopSeconds, takeCharacters, typedAt, type Typed } from "@/presentation/motion/typing";

export type TypedPhrase = {
  text: string;
  logo?: StaticImageData;
};

export const TypedLoop = ({ phrases }: { phrases: TypedPhrase[] }) => {
  const root = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const output = root.current?.querySelector<HTMLElement>("[data-typed]");
      if (!output) return;

      const texts = phrases.map(({ text }) => text);
      const total = loopSeconds(texts);
      const clock = { seconds: 0 };
      const show = ({ index, text }: Typed) => {
        if (output.textContent !== text) output.textContent = text;
        root.current?.querySelectorAll<HTMLElement>("[data-logo]").forEach((logo) => {
          logo.hidden = text === "" || logo.dataset.logo !== String(index);
        });
      };

      gsap.to(clock, {
        seconds: total,
        duration: total,
        ease: "none",
        repeat: -1,
        delay: 1,
        onUpdate: () => show(typedAt(texts, clock.seconds)),
        scrollTrigger: {
          trigger: output,
          start: "top bottom",
          end: "bottom top",
          toggleActions: "play pause resume pause",
        },
      });

      return () => show({ index: 0, text: texts[0] });
    });
  });

  return (
    <span ref={root}>
      {phrases.map(
        ({ text, logo }, index) =>
          logo && (
            <span key={text} data-logo={index} hidden={index !== 0} className="typed-logo">
              <Image src={logo} alt="" className="size-[62%]" />
            </span>
          ),
      )}
      <span data-typed>{phrases[0].text}</span>
      <span className="typed-caret" />
    </span>
  );
};

export const TypedOnce = ({ text }: { text: string }) => {
  const output = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const node = output.current;
      if (!node) return;

      const cursor = { count: 0 };
      node.textContent = "";
      gsap.to(cursor, {
        count: Array.from(text).length,
        duration: 1.8,
        ease: "none",
        onUpdate: () => {
          node.textContent = takeCharacters(text, Math.round(cursor.count));
        },
        scrollTrigger: { trigger: node.parentElement, start: "top 72%", once: true },
      });

      return () => {
        node.textContent = text;
      };
    });
  });

  return (
    <span className="grid">
      <span className="invisible col-start-1 row-start-1">{text}</span>
      <span ref={output} aria-hidden className="col-start-1 row-start-1">
        {text}
      </span>
    </span>
  );
};
