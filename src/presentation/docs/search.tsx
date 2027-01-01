"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

export type SearchEntry = {
  href: string;
  title: string;
  trail: string;
  summary: string;
  text: string;
};

const MAX_RESULTS = 8;
const POPULAR = [
  "/docs/your-first-link",
  "/docs/recover-with-your-wallet",
  "/docs/who-sees-what",
  "/docs/claim-without-a-wallet",
  "/docs/troubleshooting",
];

const rank = (entry: SearchEntry, words: string[]): number => {
  const title = entry.title.toLowerCase();
  const text = entry.text.toLowerCase();
  let score = 0;
  for (const word of words) {
    if (title.includes(word)) score += 10;
    else if (entry.summary.toLowerCase().includes(word)) score += 4;
    else if (text.includes(word)) score += 1;
    else return 0;
  }
  return score;
};

const find = (entries: SearchEntry[], query: string): SearchEntry[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return POPULAR.flatMap((href) => entries.find((entry) => entry.href === href) ?? []);
  }
  return entries
    .map((entry) => ({ entry, score: rank(entry, words) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map(({ entry }) => entry);
};

const Lens = () => (
  <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
    <circle cx="9" cy="9" r="5.5" />
    <path d="m13.200 13.200 3.800 3.800" />
  </svg>
);

export const Search = () => {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const loaded = useRef(false);
  const router = useRouter();
  const [entries, setEntries] = useState<SearchEntry[]>([]);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState(0);
  const results = useMemo(() => find(entries, query), [entries, query]);

  const open = async () => {
    dialog.current?.showModal();
    if (loaded.current) return;
    loaded.current = true;
    try {
      setEntries(await (await fetch("/docs/search.json")).json());
    } catch {
      loaded.current = false;
    }
  };

  useEffect(() => {
    const shortcut = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      if (!trigger.current?.checkVisibility()) return;
      event.preventDefault();
      if (dialog.current?.open) dialog.current.close();
      else void open();
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  const go = (href: string) => {
    dialog.current?.close();
    router.push(href);
  };

  const steer = (event: KeyboardEvent) => {
    if (event.key === "Enter" && results[chosen]) {
      event.preventDefault();
      go(results[chosen].href);
    }
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step || results.length === 0) return;
    event.preventDefault();
    setChosen((chosen + step + results.length) % results.length);
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={open}
        className="flex h-9 w-full items-center gap-2.5 rounded-lg border border-white/10 bg-white/3 px-3 text-[13px] text-[#8a91a8] transition-colors hover:border-white/20 hover:text-white"
      >
        <Lens />
        Search docs
        <kbd className="ml-auto rounded border border-white/10 bg-white/6 px-1.5 font-sans text-[11px] leading-5">
          ⌘K
        </kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="Search docs"
        onClose={() => {
          setQuery("");
          setChosen(0);
        }}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
        className="mx-auto mt-[12vh] max-h-[70vh] w-[min(672px,calc(100vw-32px))] overflow-hidden rounded-xl border border-white/12 bg-[#0e1322] p-0 text-[#f4f6ff] shadow-[0_30px_90px_rgb(0_0_0/0.6)] backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="flex max-h-[70vh] flex-col">
          <div className="flex items-center gap-3 border-b border-white/10 px-4 text-[#8a91a8]">
            <Lens />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setChosen(0);
              }}
              onKeyDown={steer}
              placeholder="Search docs..."
              aria-label="Search docs"
              autoComplete="off"
              className="h-13 min-w-0 flex-1 bg-transparent text-[15px] text-[#f4f6ff] outline-none placeholder:text-[#8a91a8]"
            />
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close search"
              className="grid size-8 place-items-center rounded-md hover:bg-white/8 hover:text-white"
            >
              <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                <path d="m3 3 10 10M13 3 3 13" />
              </svg>
            </button>
          </div>
          <div className="overflow-y-auto p-2">
            <p role="status" className="px-3 pt-2 pb-1 text-xs text-[#8a91a8]">
              {query.trim() === ""
                ? "Popular searches"
                : results.length === 0
                  ? "Nothing matches. Try a shorter word."
                  : `${results.length} ${results.length === 1 ? "page" : "pages"}`}
            </p>
            <ul>
              {results.map(({ href, title, trail, summary }, index) => (
                <li key={href}>
                  <button
                    type="button"
                    onClick={() => go(href)}
                    onMouseMove={() => setChosen(index)}
                    data-chosen={index === chosen || undefined}
                    className="block w-full rounded-lg px-3 py-2.5 text-left data-chosen:bg-white/8"
                  >
                    <span className="block text-xs text-[#8a91a8]">{trail}</span>
                    <span className="mt-0.5 block text-sm font-medium">
                      <span aria-hidden className="mr-2 text-[#8fb0ff]">
                        #
                      </span>
                      {title}
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-5 text-[#a2a9bf]">{summary}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </dialog>
    </>
  );
};
