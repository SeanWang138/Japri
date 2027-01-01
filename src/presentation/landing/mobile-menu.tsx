"use client";

import { useRef } from "react";
import { navigation } from "@/presentation/landing/navigation";

export const MobileMenu = () => {
  const panel = useRef<HTMLDivElement>(null);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        popoverTarget="mobile-menu"
        aria-label="Menu"
        className="-mr-3 grid size-11 place-items-center"
      >
        <svg viewBox="0 0 20 20" className="size-5" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M2 5h16M6 10h12M2 15h16" />
        </svg>
      </button>
      <div
        ref={panel}
        id="mobile-menu"
        popover="auto"
        className="inset-x-4 top-[76px] bottom-auto m-0 w-auto rounded-2xl bg-paper p-3 text-ink shadow-[0_16px_60px_rgb(10_15_36/0.22)]"
      >
        <nav aria-label="Mobile">
          {navigation.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              onClick={() => panel.current?.hidePopover()}
              className="block px-3 py-3 text-lg"
            >
              {label}
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
};
