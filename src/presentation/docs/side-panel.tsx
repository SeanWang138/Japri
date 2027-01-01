"use client";

import { useRef } from "react";
import { Search } from "@/presentation/docs/search";
import { Sidebar, type NavSection } from "@/presentation/docs/sidebar";

export const SmallScreenBar = ({ sections }: { sections: NavSection[] }) => {
  const panel = useRef<HTMLDivElement>(null);

  return (
    <div className="flex gap-2 px-4 pt-5 lg:hidden">
      <button
        type="button"
        popoverTarget="docs-menu"
        aria-label="Docs menu"
        className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/3 text-[#c6cbdb] hover:text-white"
      >
        <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4">
          <rect x="1.700" y="2.200" width="12.600" height="11.600" rx="2" />
          <path d="M6 2.200v11.600" />
        </svg>
      </button>
      <Search />
      <div
        ref={panel}
        id="docs-menu"
        popover="auto"
        className="inset-y-0 right-auto left-0 m-0 h-dvh max-h-none w-[min(300px,85vw)] overflow-y-auto border-r border-white/10 bg-[#080b15] p-3 pt-5 text-white backdrop:bg-black/50"
      >
        <Sidebar sections={sections} onPick={() => panel.current?.hidePopover()} />
      </div>
    </div>
  );
};
