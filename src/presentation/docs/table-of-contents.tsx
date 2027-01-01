"use client";

import { useEffect, useState } from "react";

type Heading = { id: string; text: string };

export const TableOfContents = ({ headings }: { headings: Heading[] }) => {
  const [visible, setVisible] = useState<string[]>([]);

  useEffect(() => {
    const marks = headings.flatMap(({ id }) => document.getElementById(id) ?? []);
    const update = () => {
      const passed = marks.filter((mark) => mark.getBoundingClientRect().top < 120).at(-1);
      const shown = marks.filter((mark) => {
        const { top } = mark.getBoundingClientRect();
        return top >= 64 && top < window.innerHeight - 80;
      });
      setVisible([...new Set([passed, ...shown].flatMap((mark) => mark?.id ?? []))]);
    };
    const observer = new IntersectionObserver(update, {
      rootMargin: "-64px 0px -80px",
      threshold: [0, 1],
    });
    marks.forEach((mark) => observer.observe(mark));
    return () => observer.disconnect();
  }, [headings]);

  return (
    <ul className="mt-3 border-l border-white/10 text-[13px] leading-5">
      {headings.map(({ id, text }) => (
        <li key={id} className="-ml-px">
          <a
            href={`#${id}`}
            data-visible={visible.includes(id) || undefined}
            className="block border-l border-transparent py-1.5 pl-3.5 text-[#8a91a8] transition-colors hover:text-white data-visible:border-white data-visible:text-white"
          >
            {text}
          </a>
        </li>
      ))}
    </ul>
  );
};
